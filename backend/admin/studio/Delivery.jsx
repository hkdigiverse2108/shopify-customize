import { useState, useEffect } from 'react';
import {
  Truck,
  Package,
  MapPin,
  Calculator,
  Activity,
  ShieldCheck,
  RefreshCw,
  Copy,
  Eye,
  EyeOff,
  Warehouse,
  RotateCcw,
  CreditCard,
  Wallet,
  Plug,
  Check,
  Webhook,
} from 'lucide-react';
import { Studio, Action, Card, Switch, Field } from './Studio';
import { date } from '../common';
import { money } from '../services/products';
import { request } from '../services/api';
const base = 'admin/commerce/shipping';
const empty = { name: '', phone: '', email: '', line1: '', line2: '', city: '', state: '', pin: '', id: '' };
const links = [
  ['connect', 'Connection', Plug],
  ['package', 'Package', Package],
  ['address', 'Warehouse', Warehouse],
  ['rates', 'Check rates', Calculator],
  ['webhook', 'Webhook', Webhook],
  ['logs', 'Activity', Activity],
];
function ActivityLog({ entries, refresh }) {
  const [q, search] = useState(''),
    [status, filter] = useState(''),
    [count, more] = useState(20),
    [expanded, expand] = useState('');
  const rows = entries.filter(
    (l) =>
      (!status || l.ok === (status === 'Success')) &&
      [l.number, l.awb, l.message, l.action].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <Card
      id="logs"
      title="Selloship API logs"
      description={'Last 15 days · ' + rows.length + ' results · India time'}
      icon={Activity}
      action={
        <Action onClick={refresh}>
          <RefreshCw size={14} />
          Refresh
        </Action>
      }
    >
      <div className="grid">
        <Field
          title="Search orders, waybills or actions"
          value={q}
          onChange={search}
          placeholder="Order number or AWB"
        />
        <Field
          title="Status"
          choices={[['', 'All statuses'], 'Success', 'Failed']}
          value={status}
          onChange={filter}
        />
      </div>
      {!rows.length ? (
        <div className="blank">No matching shipping activity.</div>
      ) : (
        <div className="overflow">
          <table>
            <thead>
              <tr>
                {['Time (IST)', 'Order / AWB', 'Action', 'Status', 'Details'].map((n) => (
                  <th key={n}>{n}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, count).map((l) => (
                <tr key={l._id}>
                  <td>
                    {date(l.at)}
                    <small>{l.ms} ms</small>
                  </td>
                  <td>
                    {l.number || '—'}
                    <small>{l.awb}</small>
                  </td>
                  <td>
                    {l.action}
                    <small>{l.mode}</small>
                  </td>
                  <td>
                    <b className={l.ok ? 'pill good' : 'pill bad'}>
                      {l.ok ? 'Success' : 'Failed'} · {l.code}
                    </b>
                  </td>
                  <td>
                    <Action onClick={() => expand(expanded === l._id ? '' : l._id)}>
                      {expanded === l._id ? 'Hide' : 'View'}
                    </Action>
                    {expanded === l._id && <p>{l.message}</p>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > count && <Action onClick={() => more(count + 25)}>Show more</Action>}
    </Card>
  );
}
export function Delivery({ legacy, close, save, owner }) {
  const [profile, setProfile] = useState(null),
    [s, set] = useState(),
    [pass, password] = useState(''),
    [hook, secret] = useState(''),
    [show, reveal] = useState(false);
  const [logs, list] = useState([]),
    [msg, tell] = useState(''),
    [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [dirty, mark] = useState(false);
  const [rate, fill] = useState({ from: '', to: '', method: 'cod', kg: 0.5, amount: 500 }),
    [charge, price] = useState(null);
  function refresh() {
    request(base + '/logs')
      .then(list)
      .catch((e) => fail(e.message));
  }
  useEffect(() => {
    request(base)
      .then((p) => {
        setProfile(p);
        const current = p.settings || {
          mode: 'sandbox',
          enabled: false,
          auto: false,
          service: legacy?.service || 'Surface',
          username: '',
          vendor: legacy?.vendor || '',
          courier: legacy?.courier || '',
          courierId: '',
          weight: legacy?.weight || 500,
          length: legacy?.length || 15,
          width: legacy?.width || 10,
          height: legacy?.height || 5,
          pickup: { ...empty, line1: legacy?.warehouse || '', phone: legacy?.phone || '' },
          returns: { ...empty, line1: legacy?.returns || '' },
          same: !legacy?.returns,
        };
        set(current);
        fill((r) => ({ ...r, from: current.pickup.pin, kg: current.weight / 1000 }));
      })
      .catch((e) => fail(e.message));
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => clearInterval(timer);
  }, []);
  const change = (k, v) => {
    set((old) => ({ ...old, [k]: v }));
    mark(true);
    tell('');
    fail('');
  };
  const field = (k, title, props = {}) => (
    <Field
      title={title}
      value={s[k]}
      onChange={(v) => change(k, props.type === 'number' ? +v : v)}
      {...props}
    />
  );
  const flag = (k, title, tip) => (
    <Switch
      title={title}
      tip={tip}
      checked={s[k]}
      disabled={!owner || (k === 'auto' && !s.enabled)}
      onChange={(v) => {
        change(k, v);
        if (k === 'enabled' && !v) change('auto', false);
      }}
    />
  );
  async function run(action) {
    if (busy) return;
    wait(true);
    fail('');
    tell('');
    try {
      if (action === 'save') {
        const p = await request(
          base,
          { settings: s, password: pass, webhook: hook, revision: profile.revision },
          { method: 'PUT' },
        );
        setProfile(p);
        password('');
        secret('');
        mark(false);
        save();
        tell('Delivery settings saved.');
      } else {
        if (dirty) throw Error('Save your changes before testing this connection or checking a rate.');
        const r = await request(base + '/' + action, action === 'rate' ? rate : {});
        if (action === 'test') setProfile(await request(base));
        else price(r.amount);
        tell(r.message);
      }
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
      refresh();
    }
  }
  const url = location.origin + '/api/webhooks/selloship/order-status';
  function address(k, title) {
    const f = (key, label, props = {}) => (
      <Field
        title={label}
        value={s[k][key]}
        onChange={(v) => {
          change(k, { ...s[k], [key]: v });
          if (k === 'pickup' && key === 'pin') fill({ ...rate, from: v });
        }}
        {...props}
      />
    );
    return (
      <div className="sub">
        <b>{title}</b>
        <div className="three">
          {f('name', 'Contact / warehouse name')}
          {f('phone', 'Phone', { type: 'tel' })}
          {f('email', 'Email', { type: 'email' })}
        </div>
        <div className="grid">
          {f('line1', 'Address line 1')}
          {f('line2', 'Address line 2')}
        </div>
        <div className="four">
          {f('pin', 'PIN code', { inputMode: 'numeric', maxLength: 6 })}
          {f('city', 'City')}
          {f('state', 'State')}
          {f('id', 'Address ID (optional)')}
        </div>
      </div>
    );
  }
  const cost = (k, title, props = {}) => (
    <Field
      title={title}
      value={rate[k]}
      onChange={(v) => {
        price(null);
        fill({ ...rate, [k]: props.type === 'number' ? +v : v });
      }}
      {...props}
    />
  );
  const test = (
    <Action disabled={busy || dirty || !profile?.revision} onClick={() => run('test')}>
      <Plug size={15} />
      Test connection
    </Action>
  );
  return (
    <Studio
      title="Delivery partner"
      category="Delivery & payments / Selloship"
      icon={Truck}
      links={links}
      close={close}
      error={error}
      busy={busy}
      onSubmit={() => run('save')}
      save={owner && s ? 'Save settings' : null}
      footer={
        <>
          <b>{msg || (dirty ? 'Unsaved changes' : s?.enabled ? 'Shipping enabled' : 'Shipping off')}</b>
          <small>{s?.mode === 'live' ? 'Live environment' : 'Sandbox environment'}</small>
        </>
      }
      summary={
        s && (
          <>
            <Card title="Connection status" icon={ShieldCheck}>
              <div className="pair">
                Environment <b className="pill">{s.mode === 'live' ? 'Live' : 'Sandbox'}</b>
              </div>
              <div className="pair">
                Last verified <b>{profile.verified ? date(profile.verified) : 'Not tested'}</b>
              </div>
              <div className="pair">
                Auto-booking <b>{s.auto ? 'On' : 'Off'}</b>
              </div>
              <small>
                Save credentials with shipping off. Test the connection, then enable shipping and save again.
                Use sandbox credentials for testing.
              </small>
              {test}
              {!profile.canSaveSecret && (
                <div className="sub bad">Credential storage needs SHIP_SECRET_KEY on the server.</div>
              )}
              {!profile.urls[s.mode] && (
                <div className="sub bad">Configure the {s.mode} endpoint on the server.</div>
              )}
            </Card>
            <Card title="Latest activity" icon={Activity}>
              {logs.length === 0 && <small>Tests, rates and shipments appear here.</small>}
              {logs.slice(0, 3).map((l) => (
                <div key={l._id} className="pair">
                  <b>
                    {l.action}
                    <small>{date(l.at)}</small>
                  </b>
                  <span className={'pill ' + (l.ok ? 'good' : 'bad')}>{l.ok ? 'Success' : 'Failed'}</span>
                </div>
              ))}
            </Card>
          </>
        )
      }
    >
      {!s ? (
        <p>Loading carrier settings…</p>
      ) : (
        <>
          <Card
            id="connect"
            title="Selloship 2.0"
            icon={Truck}
            description={
              owner
                ? 'Use the endpoint and account issued for this environment.'
                : 'Only the store owner can save connection settings.'
            }
          >
            <div className="grid">
              {flag('enabled', 'Enable shipping', 'Allow waybill and tracking requests.')}
              {flag('auto', 'Auto-book new orders', 'After COD placement or confirmed payment.')}
            </div>
            <div className="grid">
              {field('mode', 'Environment', {
                choices: [
                  ['sandbox', 'Sandbox'],
                  ['live', 'Live'],
                ],
              })}
              {field('service', 'Default service', { choices: ['Air', 'Surface'] })}
              <Field
                title="API base URL • managed on server"
                readOnly
                wide
                value={profile.urls[s.mode]}
                placeholder="Not configured"
              />
              {field('username', 'Selloship username', { autoComplete: 'off' })}
              <div className="flex">
                <div className="grow">
                  <Field
                    title="Password / API token"
                    type={show ? 'text' : 'password'}
                    autoComplete="new-password"
                    disabled={!owner}
                    placeholder={profile.hasPassword ? 'Saved • leave blank to retain' : 'Enter credentials'}
                    value={pass}
                    onChange={(v) => {
                      password(v);
                      mark(true);
                    }}
                  />
                </div>
                <Action aria-label="Show typed password" onClick={() => reveal(!show)}>
                  {show ? <EyeOff size={15} /> : <Eye size={15} />}
                </Action>
              </div>
              {field('vendor', 'Vendor ID (optional)')}
            </div>
          </Card>
          <Card id="package" title="Default shipment package" icon={Package}>
            <div className="four">
              {['weight', 'length', 'width', 'height'].map((k, i) => (
                <div key={k}>
                  {field(k, ['Weight (g)', 'Length (cm)', 'Width (cm)', 'Height (cm)'][i], {
                    type: 'number',
                    min: 0.01,
                    step: 0.01,
                    required: true,
                  })}
                </div>
              ))}
            </div>
            <div className="grid">
              {field('courier', 'Preferred courier name')}
              {field('courierId', 'Preferred courier ID')}
            </div>
          </Card>
          <Card
            id="address"
            title="Warehouse & returns"
            icon={Warehouse}
            action={flag('same', 'Return to pickup address')}
          >
            {address('pickup', 'Pickup address')}
            {!s.same && address('returns', 'Return address')}
          </Card>
          <Card
            id="rates"
            title="Shipping rate checker"
            description="Requests a carrier quote. Checkout fees remain unchanged."
            icon={Calculator}
          >
            <div className="three">
              {cost('from', 'From PIN', { maxLength: 6 })}
              {cost('to', 'To PIN', { maxLength: 6 })}
              {cost('kg', 'Weight (kg)', { type: 'number', step: 'any' })}
              {cost('method', 'Payment type', {
                choices: [
                  ['cod', 'COD'],
                  ['prepaid', 'Prepaid'],
                ],
              })}
              {cost('amount', 'Order value (₹)', { type: 'number', step: 'any' })}
            </div>
            <div className="inline">
              <Action disabled={busy || dirty} primary onClick={() => run('rate')}>
                Check charges
              </Action>
              {charge != null && <b className="money">{money(charge * 100)}</b>}
            </div>
          </Card>
          <Card
            id="webhook"
            title="Order status webhook"
            icon={Webhook}
            description="Use the public HTTPS store origin. Accepts signed order and AWB updates."
          >
            <div className="flex">
              <div className="grow">
                <Field title="Callback URL" readOnly value={url} />
              </div>
              <Action
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    tell('URL copied.');
                  } catch {
                    fail('Select and copy the callback URL.');
                  }
                }}
              >
                <Copy size={14} />
                Copy
              </Action>
            </div>
            <Field
              title="Webhook signing secret"
              type="password"
              autoComplete="new-password"
              disabled={!owner}
              placeholder={profile.hasWebhook ? 'Saved • leave blank to retain' : 'At least 16 characters'}
              value={hook}
              onChange={(v) => {
                secret(v);
                mark(true);
              }}
              tip="HMAC-SHA256 of the raw request body in X-Selloship-Signature. Use a verified relay for other formats."
            />
          </Card>
          <ActivityLog entries={logs} refresh={refresh} />
        </>
      )}
    </Studio>
  );
}
export function Gateway({ data, save, close }) {
  const [s, set] = useState(data.preferences),
    [fee, cost] = useState(s.fee / 100),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [msg, tell] = useState('');
  const [prepaid, discount] = useState(
    (s.prepaidValue ??
      Math.round((data.records.find((r) => r.kind === 'rewards')?.value.prepaid || 0) * 100)) / 100,
  );
  const display = (mode, n) => (mode === 'percent' ? n + '%' : money(Math.round(+n * 100)));
  function rule(key, title, value, setValue) {
    const mode = s[key] || 'flat';
    return (
      <div className="grid">
        <Field
          title={title + ' type'}
          value={mode}
          choices={[
            ['flat', 'Flat amount (₹)'],
            ['percent', 'Percentage (%)'],
          ]}
          onChange={(v) => {
            set({ ...s, [key]: v });
            setValue(0);
          }}
        />
        <Field
          title={title + (mode === 'percent' ? ' (%)' : ' (₹)')}
          type="number"
          min="0"
          step=".01"
          max={mode === 'percent' ? 100 : 100000}
          required
          value={value}
          onChange={setValue}
          tip="Enter 0 to switch off."
        />
      </div>
    );
  }
  async function run(test) {
    wait(true);
    fail('');
    try {
      if (test) {
        await request('admin/commerce/test-payment', {});
        tell('Razorpay responded successfully.');
      } else {
        await request(
          'admin/commerce/payments',
          {
            cod: s.cod,
            razorpay: s.razorpay,
            fee: Math.round(+fee * 100),
            feeType: s.feeType,
            prepaidType: s.prepaidType,
            prepaidValue: Math.round(prepaid * 100),
            revision: s.revision,
          },
          { method: 'PUT' },
        );
        save();
        close();
      }
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Studio
      category="Delivery & payments"
      title="Payment gateway"
      icon={CreditCard}
      close={close}
      error={error}
      onSubmit={() => run(false)}
      busy={busy}
      save="Save payment options"
      footer={<b>{msg || 'Store checkout'}</b>}
      summary={
        <Card title="Checkout summary" icon={Wallet}>
          <div className="pair">
            COD<b>{s.cod ? display(s.feeType, fee) + ' extra' : 'Off'}</b>
          </div>
          <div className="pair">
            Razorpay<b>{s.razorpay ? 'Enabled' : 'Off'}</b>
          </div>
          <div className="pair">
            Prepaid discount<b>{display(s.prepaidType, prepaid)}</b>
          </div>
          <small>
            Percentages apply after product and cart discounts, before shipping. The prepaid discount includes
            externally paid manual orders. Turning off both methods disables storefront checkout.
          </small>
        </Card>
      }
    >
      <Card
        title="Cash on delivery"
        icon={Wallet}
        action={<Switch title="Enable COD" checked={s.cod} onChange={(cod) => set({ ...s, cod })} />}
      >
        {rule('feeType', 'COD extra charge', fee, cost)}
      </Card>
      <Card
        title="Razorpay online payments"
        icon={CreditCard}
        action={
          <Switch
            disabled={!data.ready}
            title="Enable Razorpay"
            checked={s.razorpay}
            onChange={(razorpay) => set({ ...s, razorpay })}
          />
        }
      >
        {rule('prepaidType', 'Prepaid discount', prepaid, discount)}
        <div className="pair">
          Server environment<b className="pill">{s.live ? 'Live' : 'Test'}</b>
        </div>
        <small>
          {data.ready
            ? 'Server credentials configured. Verify the API connection before enabling payments.'
            : 'Set the Razorpay key ID, key secret and webhook secret on the server first.'}
        </small>
        <div>
          <Action disabled={!data.ready || busy} onClick={() => run(true)}>
            Test connection
          </Action>
        </div>
      </Card>
    </Studio>
  );
}
export function ShippingPanel({ data, edit, refresh, legacy }) {
  const [profile, set] = useState(),
    [message, tell] = useState(''),
    [busy, wait] = useState(false);
  useEffect(() => {
    request(base)
      .then(set)
      .catch((e) => tell(e.message));
  }, [data]);
  async function sync() {
    wait(true);
    try {
      const orders = data.orders
        .filter(
          (o) => o.awb && ['pending', 'paid', 'packed', 'shipped', 'out for delivery'].includes(o.status),
        )
        .map((o) => o.number);
      if (!orders.length) return tell('No active waybills to sync.');
      let notes = [];
      for (let i = 0; i < orders.length; i += 10)
        notes.push((await request(base + '/bulk', { orders: orders.slice(i, i + 10) })).message);
      tell(notes.join(' '));
      refresh();
    } catch (e) {
      tell(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="split">
      <article>
        <h3>
          <Truck size={19} />
          Delivery partner <span className="badge">{profile?.settings?.enabled ? 'Enabled' : 'Off'}</span>
        </h3>
        <p>
          Selloship · {profile?.settings?.mode || 'sandbox'} ·{' '}
          {profile?.settings?.service || legacy?.service || 'Surface'} delivery
        </p>
        {['Warehouse', 'Default parcel', 'Last verified'].map((n, i) => (
          <div className="entry" key={n}>
            <b>{n}</b>
            {
              [
                profile?.settings?.pickup.name || legacy?.warehouse || 'Not set',
                profile?.settings ? profile.settings.weight + ' g' : 'Not set',
                profile?.verified ? date(profile.verified) : 'Not tested',
              ][i]
            }
          </div>
        ))}
        <div className="row">
          <button className="btn primary" onClick={() => edit('delivery')}>
            Delivery settings & logs
          </button>
          <button className="btn" disabled={!profile?.settings?.enabled || busy} onClick={sync}>
            Sync all tracking
          </button>
        </div>
        {message && <p role="status">{message}</p>}
      </article>
      <article>
        <h3>
          <CreditCard size={19} />
          Payment gateway
        </h3>
        <p>Choose which payment options appear at checkout.</p>
        <div className="entry">
          Cash on delivery <b>{data.preferences.cod ? 'On' : 'Off'}</b>
        </div>
        <div className="entry">
          Razorpay <b>{data.preferences.razorpay ? 'On' : 'Off'}</b>
        </div>
        <button className="btn primary" onClick={() => edit('payment')}>
          Payment settings
        </button>
      </article>
    </div>
  );
}
export function CarrierActions({ order: o, refresh }) {
  const [busy, wait] = useState(false),
    [message, tell] = useState(''),
    [url, link] = useState('');
  async function run(k, title) {
    if (
      !['sync', 'manifest'].includes(k) &&
      !confirm(title + ' for ' + o.number + '? This sends a request to the configured carrier.')
    )
      return;
    wait(true);
    tell('');
    link('');
    try {
      const result = await request(base + '/' + k, { number: o.number });
      tell(result.message);
      link(result.url || '');
      refresh();
    } catch (e) {
      tell(e.message);
    } finally {
      wait(false);
    }
  }
  const choices = o.awb
    ? [
        ['sync', 'Sync status'],
        ['manifest', 'Manifest'],
        ...(o.status === 'delivered' && !o.returnAwb ? [['reverse', 'Reverse pickup']] : []),
        ...(['packed', 'pending', 'paid'].includes(o.status) ? [['cancel', 'Cancel waybill']] : []),
      ]
    : ['pending', 'packed', 'paid'].includes(o.status) && o.payment !== 'pending'
      ? [['book', 'Book waybill']]
      : [];
  return (
    <section className="sub">
      <h3>Selloship {o.carrierMode && '· ' + o.carrierMode}</h3>
      {o.autoState && <p>Auto-booking · {o.autoState}</p>}
      {o.returnAwb && <p>Return waybill · {o.returnAwb}</p>}
      <div className="flex">
        {choices.map(([k, n]) => (
          <Action key={k} disabled={busy} onClick={() => run(k, n)}>
            {n}
          </Action>
        ))}
      </div>
      {message && <p role="status">{message}</p>}
      {url && (
        <a href={url} target="_blank" rel="noopener">
          Open manifest ↗
        </a>
      )}
    </section>
  );
}
