// Modified for BlockNest Store — Stage 1, owner and customer access.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import request from 'supertest';
import { createApp } from '../src/index.js';
import { settings } from '../src/common/settings.js';
import { connectStorage } from '../src/database/connection/index.js';
import { User, Session, Page, ReusableBlock, Media } from '../src/database/index.js';

let db, config, app, dir;
const password = randomBytes(16).toString('hex');
const person = id => ({ name: 'Test Person', email: id + '@example.com', password });
const post = (action, data = {}, cookies = '', target = app) => request(target)
  .post('/api/auth/' + action).set('X-BlockNest', '1').set('Cookie', cookies).send(data);
const tokens = response => response.headers['set-cookie'].map(c => c.split(';')[0]).join('; ');
const get = (path, cookies = '') => request(app).get('/api/' + path).set('Cookie', cookies);

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'blocknest-'));
  db = await MongoMemoryServer.create({
    binary: { version: '7.0.26' },
    instance: { args: process.platform === 'win32' ? [] : ['--nounixsocket'] }
  });
  config = settings({ MONGODB_URI: db.getUri('accounts'), UPLOAD_DIR: dir });
  await connectStorage(config);
  app = createApp(config);
});

after(async () => {
  await mongoose.disconnect();
  await db?.stop();
  if (dir) await rm(dir, { recursive: true, force: true });
});

test('readiness and configuration fail closed', async () => {
  await get('health').expect(200, { status: 'ok' });
  await request(createApp({ ...config, uploadDir: join(dir, 'absent') })).get('/api/health').expect(503);
  assert.throws(() => settings({ ACCESS_TTL_SECONDS: '0' }));
  assert.throws(() => settings({ SECURE_COOKIES: 'yes' }));
});

test('session discovery distinguishes guests and expired access without returning tokens', async () => {
  await get('auth/session').expect(200, { user: null, canRefresh: false });
  const response = await post('register', person('session')).expect(201);
  const cookies = tokens(response);
  await get('auth/session', cookies).expect(200, { ...response.body, canRefresh: true });
  await Session.updateOne({ user: response.body.user.id }, { accessUntil: new Date(0) });
  await get('auth/session', cookies).expect(200, { user: null, canRefresh: true });
  await post('logout', {}, cookies).expect(204);
  await post('refresh', {}, cookies).expect(401);
});

test('normalizes the profile and stores only hashes', async () => {
  const data = person('Alice');
  const response = await post('register', { ...data, name: '  Alice  ' }).expect(201);
  const profile = response.body.user;
  assert.deepEqual(profile, { id: profile.id, name: 'Alice', email: 'alice@example.com', role:'customer' });
  const account = await User.findById(profile.id).select('+passwordHash');
  assert.match(account.passwordHash, /^scrypt-v1\$/);
  assert.ok(!account.passwordHash.includes(password));
  const session = await Session.findOne({ user: profile.id });
  for (const cookie of response.headers['set-cookie']) {
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
    assert.ok(!JSON.stringify(session).includes(cookie.split(';')[0].split('=')[1]));
  }
  await get('auth/me', tokens(response)).expect(200, response.body);
  await post('register', person('alice')).expect(409);
});

test('invalid credentials share an error, logout revokes both credentials', async () => {
  const account = person('logout');
  await post('register', account).expect(201);
  const { email } = account;
  const bad = await post('login', { email, password: 'incorrect' }).expect(401);
  await post('login', { email: 'missing@example.com', password }).expect(401, bad.body);
  const login = await post('login', { email, password }).expect(200);
  const cookies = tokens(login);
  const logout = await post('logout', {}, cookies).expect(204);
  assert.equal(logout.headers['set-cookie'].length, 2);
  await get('auth/me', cookies).expect(401);
  await post('refresh', {}, cookies).expect(401);
  await post('logout', {}, cookies).expect(204);
});

test('access expires, refresh rotates exactly once under contention, absolute expiry is enforced', async () => {
  const response = await post('register', person('refresh')).expect(201);
  const user = response.body.user.id;
  const cookies = tokens(response);
  const original = await Session.findOneAndUpdate({ user }, { accessUntil: new Date(0) });
  await get('auth/me', cookies).expect(401);
  const results = await Promise.all([post('refresh', {}, cookies), post('refresh', {}, cookies)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 401]);
  const updated = tokens(results.find(r => r.status === 200));
  assert.notEqual(updated, cookies);
  assert.deepEqual((await Session.findOne({ user })).expiresAt, original.expiresAt);
  await get('auth/me', updated).expect(200);
  await post('refresh', {}, cookies).expect(401);
  await Session.updateOne({ user }, { expiresAt: new Date(0) });
  await get('auth/me', updated).expect(401);
  await post('refresh', {}, updated).expect(401);
});

test('only designated owner sees private metadata even after reconnecting', async () => {
  const people = [];
  for (const id of ['first', 'second']) {
    const response = await post('register', person(id)).expect(201);
    const owner = response.body.user.id;
    people.push({ owner, id, cookies: tokens(response) });
    const base = { owner, name: id };
    await Page.create({ ...base, html: '<b>private page</b>' });
    await ReusableBlock.create({ ...base, kind: 'section', html: '<p>private section</p>' });
    await Media.create({ ...base, storageKey: randomBytes(16).toString('hex'), mime: 'image/png', bytes: 15 });
  }
  await User.updateOne({_id:people[0].owner},{role:'owner'});
  await mongoose.disconnect();
  await get('health').expect(503);
  await connectStorage(config);
  app = createApp(config);
  for (const path of ['pages', 'media', 'blocks']) {
    await get(path).expect(401);
    for (const { owner, id, cookies } of people) {
      if(id==='second'){await get(path,cookies).expect(403); continue;}
      const { body } = await get(path, cookies).expect(200);
      assert.equal(body.total, 1);
      assert.equal(body.ownerId, owner);
      assert.deepEqual(body.items.map(item => item.name), [id]);
      assert.ok(!('html' in body.items[0] || 'storageKey' in body.items[0]));
      await get(path + '?owner=' + owner, cookies).expect(400);
    }
  }
});

test('validates JSON, size, unexpected keys and unsafe names', async () => {
  const user = person('validation');
  await post('register', { ...user, name: '<test>' }).expect(422);
  await post('register', { ...user, email: { value: 'a@example.com' } }).expect(422);
  await post('register', { ...user, password: 'short' }).expect(422);
  await post('register', { ...user, role: 'admin' }).expect(422);
  await post('login', { email: 'a'.repeat(9000), password }).expect(413);
  await request(app).post('/api/auth/login').set('X-BlockNest', '1').type('json').send('{').expect(400);
  await post('login', 'text').expect(415);
});

test('rejects cross-site writes and sets secure cookies in HTTPS mode', async () => {
  await request(app).post('/api/auth/logout').send({}).expect(403);
  await post('logout').set('Origin', 'https://other.example').expect(403);
  await post('logout').set('Sec-Fetch-Site', 'cross-site').expect(403);
  const secure = createApp({ ...config, secure: true });
  const response = await post('register', person('secure'), '', secure)
    .set('Origin', 'https://builder.example').set('Host', 'builder.example').expect(201);
  for (const cookie of response.headers['set-cookie']) assert.match(cookie, /; Secure/);
});

test('credential rate limits return a retry interval', async () => {
  const target = createApp(config);
  for (let i = 0; i < 20; i++) await post('login', {}, '', target).expect(422);
  const result = await post('login', {}, '', target).expect(429);
  assert.ok(Number(result.headers['retry-after']) > 0);
});
