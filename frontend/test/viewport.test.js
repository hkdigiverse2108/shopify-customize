import { test } from 'node:test';
import assert from 'node:assert/strict';
import { devices, viewportSize } from '../src/features/canvas/devices.js';

test('preserves all source widths in fit mode and never scales a device up', () => {
  assert.deepEqual(devices.map(item => item.width), [1399.98, 1199.98, 991.98, 767.98, 575.98]);
  for (const item of devices) {
    for (const available of [320, 840, 1920]) {
      const frame = viewportSize({ width: available, height: 700 }, item, 0);
      assert.equal(frame.width, item.width);
      assert.ok(frame.scale <= 1);
      assert.ok(frame.width * frame.scale <= available + 0.01);
    }
  }
});

test('manual zoom allows horizontal overflow and fluid fills the entire area', () => {
  const box = { width: 680, height: 450 };
  assert.equal(viewportSize(box, null, 0).width, 680);
  for (let step = 1; step <= 10; step++) {
    const shape = viewportSize(box, devices[0], step);
    assert.equal(shape.percent, 10 * step);
    assert.equal(shape.width, 1399.98);
    assert.ok(Math.abs(shape.height * shape.scale - box.height) < 1);
  }
});
