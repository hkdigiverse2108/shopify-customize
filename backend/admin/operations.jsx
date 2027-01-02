import { OrderView } from './studio/OrderDetails';
import { Delivery, Gateway, ShippingPanel } from './studio/Delivery';
import { Rewards } from './studio/Rewards';
import { ManualOrder } from './studio/ManualOrder';
import { useEffect, useRef, useState } from 'react';
import { Moon, Sun, Search, RefreshCw, Trash2, Plus, Bell } from 'lucide-react';
import { request } from './services/api';
import { money } from './services/products';
import { Modal } from './components/common/Modal/Modal';
import { Grid, Metrics, Badge, label, date, day, valid, sum, match } from './common';
import { Insights } from './insights';
import { Products } from './features/store/Products/Products';
const base = 'admin/commerce';
const fields = {
  customer: 'name! email! phone city address*',
  review: 'product name! rating# message*! status reply*',
  inquiry: 'name! email! phone subject! message*! status',
  subscriber: 'email!',
  faq: 'category! question! answer*!',
  coupon: 'code! mode amount$ minimum$ cap$ limit# products active',
  rewards: 'shipping$ freeAt$ extraAt$ percent# giftAt$ gifts',
  delivery: 'vendor courier service weight# length# width# height# warehouse* returns* phone',
  content: 'heading! body*! active',
  seo: 'path! title! description* keywords canonical shareTitle shareDescription* image twitter twitterDescription*',
  payment: 'cod fee$ razorpay',
  shipment: 'courier awb tracking selloshipId',
  manual: 'name! email! phone! city! pin! address*! code',
};
const names = {
  delivery: 'Delivery defaults',
  payment: 'Payment methods',
  rewards: 'Cart rewards',
  content: 'Storefront content',
  seo: 'Page SEO',
  manual: 'Manual order',
  shipment: 'Shipment details',
};
const captions = {
  vendor: 'Selloship vendor ID (optional)',
  selloshipId: 'Selloship order ID (optional)',
  path: 'Page path ( / or /shop.html )',
  code: 'Coupon code',
  rating: 'Rating (1–5)',
  image: 'Share image URL',
  amount: 'Discount • ₹ or %',
  minimum: 'Minimum subtotal (₹)',
  cap: 'Discount cap (₹)',
  limit: 'Usage limit',
  shipping: 'Shipping fee (₹)',
  freeAt: 'Free shipping from (₹)',
  extraAt: 'Extra discount from (₹)',
  percent: 'Extra discount (%)',
  giftAt: 'Gift from (₹)',
  gifts: 'Free variants',
  products: 'Eligible products',
  prepaid: 'Prepaid discount (%)',
  fee: 'COD fee (₹)',
  cod: 'Cash on delivery',
  razorpay: 'Razorpay online payments',
  weight: 'Weight (g)',
  length: 'Length (cm)',
  width: 'Width (cm)',
  height: 'Height (cm)',
  awb: 'Waybill / AWB',
  tracking: 'HTTPS tracking URL',
  pin: 'PIN code',
};
const kinds = {
  Customers: 'customer',
  Reviews: 'review',
  FAQs: 'faq',
  Coupons: 'coupon',
  'Cart tracking': 'activity',
  'CMS manager': 'content',
  Inquiries: 'inquiry',
  Subscribers: 'subscriber',
  SEO: 'seo',
};
const hints = {
  coupon: 'Zero cap or limit means unlimited. Leave products empty for the full cart.',
  rewards:
    'Zero disables a threshold. Rewards use the subtotal before discounts. Each gift reserves one unit.',
  delivery: 'Defaults for manual dispatch. Add each waybill under Orders.',
  content: 'Published in the content block on your storefront.',
  payment: 'Razorpay credentials are read from the server environment.',
  review: 'Only approved reviews appear on the storefront.',
};
const keys = (k) => fields[k].split(' ').map((s) => s.replace(/[!*$#]/g, ''));
const fmt = (k, v) => (k === 'amount' && v.mode === 'Percent' ? v[k] : v[k] / 100);
function Editor({ item, data, save, close }) {
  const { kind: k, record: r, order } = item;
  const [raw] = useState(() => r?.value || order || (k === 'payment' ? data.preferences : {}));
  const variants = data.catalog
    .filter((p) => p.published)
    .flatMap((p) =>
      p.variants.map((v) => [
        v._id,
        p.name + ' · ' + v.label + ' · ' + money(v.pricePaise) + ' (' + v.stock + ')',
      ]),
    );
  const opts = {
    product: [['', 'Homepage'], ...data.catalog.filter((p) => p.published).map((p) => [p._id, p.name])],
    products: data.catalog.map((p) => [p._id, p.name]),
    gifts: variants,
    mode: ['Flat', 'Percent'],
    service: ['Surface', 'Air'],
    status: k === 'review' ? ['Pending', 'Approved', 'Rejected'] : ['New', 'In progress', 'Resolved'],
  };
  const [v, set] = useState(() =>
    Object.fromEntries(
      keys(k).map((key) => [
        key,
        raw[key] != null
          ? fields[k].includes(key + '$')
            ? fmt(key, raw)
            : raw[key]
          : ['products', 'gifts'].includes(key)
            ? []
            : key === 'product'
              ? ''
              : opts[key]
                ? opts[key][0]
                : key === 'rating'
                  ? 5
                  : key === 'active'
                    ? true
                    : key === 'path'
                      ? '/'
                      : fields[k].includes(key + '#') || fields[k].includes(key + '$')
                        ? 0
                        : '',
      ]),
    ),
  );
  const [busy, wait] = useState(false),
    [error, fail] = useState('');
  const change = (key, value) => {
    set({ ...v, [key]: value });
  };
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    fail('');
    try {
      const value = { ...v };
      for (const key of keys(k)) {
        if (fields[k].includes(key + '$') && !(key === 'amount' && v.mode === 'Percent'))
          value[key] = Math.round(100 * v[key]);
        if (['cod', 'razorpay', 'active'].includes(key)) value[key] = !!v[key];
      }
      if (value.code) value.code = value.code.trim().toUpperCase();
      if (k === 'payment')
        await request(base + '/payments', { ...value, revision: raw.revision }, { method: 'PUT' });
      else if (k === 'shipment')
        await request(
          base + '/orders/' + order.number,
          { ...value, revision: order.revision },
          { method: 'PATCH' },
        );
      else await request(base + '/records', { kind: k, id: r?._id, revision: r?.revision, value });
      save();
    } catch (e) {
      fail(Object.values(e.fields || {})[0] || e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Modal wide title={names[k] || (r ? 'Edit ' : 'Add ') + label(k)} close={() => !busy && close()}>
      <form className="ops form" onSubmit={submit}>
        {hints[k] && <p>{hints[k]}</p>}
        {keys(k).map((key) => {
          const multiple = ['gifts', 'products'].includes(key),
            check = ['active', 'cod', 'razorpay'].includes(key),
            area = fields[k].includes(key + '*'),
            numeric = fields[k].includes(key + '$') || fields[k].includes(key + '#');
          const props = {
            name: key,
            required: fields[k].includes(key + '!') || fields[k].includes(key + '*!') || numeric,
            value: v[key],
            onChange: (e) =>
              change(key, numeric ? (e.target.value === '' ? '' : +e.target.value) : e.target.value),
          };
          return (
            <label key={key} className={area || multiple ? 'full' : ''}>
              {captions[key] || label(key)}
              {multiple ? (
                <div className="choices">
                  {opts[key].map(([id, name]) => (
                    <label key={id}>
                      <input
                        type="checkbox"
                        checked={v[key].includes(id)}
                        onChange={(e) =>
                          change(key, e.target.checked ? [...v[key], id] : v[key].filter((s) => s !== id))
                        }
                      />
                      {name}
                    </label>
                  ))}
                  {!opts[key].length && 'No products available'}
                </div>
              ) : opts[key] ? (
                <select {...props}>
                  {opts[key].map((x) =>
                    Array.isArray(x) ? (
                      <option value={x[0]} key={x[0]}>
                        {x[1]}
                      </option>
                    ) : (
                      <option key={x}>{x}</option>
                    ),
                  )}
                </select>
              ) : check ? (
                <input type="checkbox" checked={!!v[key]} onChange={(e) => change(key, e.target.checked)} />
              ) : area ? (
                <textarea rows={4} {...props} />
              ) : (
                <input
                  {...props}
                  type={numeric ? 'number' : key === 'email' ? 'email' : 'text'}
                  min={key === 'rating' ? 1 : 0}
                  max={key === 'rating' ? 5 : undefined}
                  step={fields[k].includes(key + '$') ? '0.01' : '1'}
                />
              )}
            </label>
          );
        })}
        {error && <p role="alert">{error}</p>}
        <footer className="row">
          <button type="button" className="btn" onClick={close} disabled={busy}>
            Cancel
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
const lineText = (o) => o.lines.map((l) => l.qty + ' × ' + l.name + ' · ' + l.size).join(', ');
function orderCols(open) {
  return [
    [
      'Order',
      (o) => o.number,
      (o) => (
        <button className="link" onClick={() => open(o)}>
          {o.number}
          <small>
            {o.orderCategory} {date(o.createdAt)} · {o.manual ? 'Manual' : 'Website'}
          </small>
        </button>
      ),
    ],
    [
      'Customer',
      (o) => o.buyerInfo.name,
      (o) => (
        <b>
          {o.buyerInfo.name}
          <small>
            {o.buyerInfo.city} · {o.buyerInfo.phone}
          </small>
        </b>
      ),
    ],
    ['Items', lineText],
    [
      'Total INR',
      (o) => o.total / 100,
      (o) => (
        <b>
          {money(o.total)}
          <small>
            {o.method.toUpperCase()} · {o.payment}
          </small>
        </b>
      ),
    ],
    [
      'Status',
      (o) => o.status,
      (o) => (
        <>
          <Badge>{o.status}</Badge>
          <small>
            {o.courier} {o.awb}
          </small>
        </>
      ),
    ],
  ];
}
function directory(data) {
  const contacts = new Map(),
    history = new Map();
  for (const o of data.orders) {
    const email = o.buyerInfo.email || 'tel:' + o.buyerInfo.phone;
    if (!history.has(email)) history.set(email, []);
    history.get(email).push(o);
  }
  for (const o of data.orders)
    if (!contacts.has(o.buyerInfo.email || 'tel:' + o.buyerInfo.phone))
      contacts.set(o.buyerInfo.email || 'tel:' + o.buyerInfo.phone, o.buyerInfo);
  for (const p of data.people)
    contacts.set(p.email, { ...contacts.get(p.email), name: p.name, email: p.email });
  for (const r of data.records.filter((r) => r.kind === 'customer'))
    contacts.set(r.value.email, { ...contacts.get(r.value.email), ...r.value, record: r });
  return [...contacts.values()].map((c) => ({
    ...c,
    orders: history.get(c.email || 'tel:' + c.phone) || [],
  }));
}
const spend = (c) => sum(c.orders.filter(valid), (o) => o.total);
export function useLive(user, expire) {
  const [data, set] = useState(),
    [error, fail] = useState(''),
    [connected, online] = useState(false),
    [updated, time] = useState();
  const seq = useRef(0);
  async function reload() {
    const n = ++seq.current;
    try {
      const d = await request(base);
      if (n === seq.current) {
        set(d);
        time(new Date());
        fail('');
      }
    } catch (e) {
      if (e.status === 401) expire();
      else fail(e.message);
    }
  }
  useEffect(() => {
    if (!user) return;
    reload();
    let timer;
    const stream = new EventSource('/api/admin/commerce/events');
    stream.onopen = () => online(true);
    stream.onerror = () => online(false);
    stream.onmessage = () => {
      if (!timer)
        timer = setTimeout(() => {
          timer = null;
          reload();
        }, 1000);
    };
    const interval = setInterval(() => {
      if (!document.hidden) reload();
    }, 20000);
    window.addEventListener('focus', reload);
    return () => {
      seq.current++;
      stream.close();
      clearInterval(interval);
      clearTimeout(timer);
      window.removeEventListener('focus', reload);
    };
  }, [user]);
  return { data, reload, error, connected, updated };
}
export function Operations({ live, tab, user, expire }) {
  const { data, reload, error, connected, updated } = live;
  const [q, search] = useState(''),
    [item, edit] = useState(),
    [order, view] = useState(),
    [client, inspect] = useState(),
    [msg, tell] = useState(''),
    [alerts, bell] = useState(false);
  const [group, setGroup] = useState('');
  const [status, filter] = useState(''),
    [category, choose] = useState(''),
    [when, period] = useState(''),
    [scope, limit] = useState(''),
    [product, select] = useState('');
  const [dark, mode] = useState(() => localStorage.getItem('bn-admin-theme') === 'dark');
  const [quick, showQuick] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('bn-admin-theme', document.documentElement.dataset.theme);
  }, [dark]);
  const input = useRef();
  useEffect(() => {
    function key(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
      }
      if (e.key === 'Escape') {
        search('');
        bell(false);
        showQuick(false);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  if (!data)
    return (
      <p>
        {error || 'Loading store records…'} <button onClick={reload}>Retry</button>
      </p>
    );
  const { orders, records, catalog, preferences } = data;
  const list = (k) => records.filter((r) => r.kind === k),
    kind = kinds[tab],
    contacts = directory(data),
    open = (o) => view(o.number),
    o = orders.find((x) => x.number === order);
  const changes = () => {
    edit(null);
    tell('Changes saved.');
    reload();
  };
  const editKind = (kind, record) => edit({ kind, record });
  async function run(action, message) {
    try {
      await action();
      tell(message);
      reload();
    } catch (e) {
      tell(e.message);
      reload();
    }
  }
  const pending = orders.filter((o) => o.status === 'pending' && valid(o));
  const results = q
    ? [
        ...orders
          .filter((o) => match([o.number, o.buyerInfo, lineText(o), o.awb], q))
          .slice(0, 5)
          .map((o) => [o.number + ' · ' + o.buyerInfo.name, () => open(o)]),
        ...catalog
          .filter((x) => match(x, q))
          .slice(0, 5)
          .map((p) => [
            'Product · ' + p.name,
            () => {
              select(p.slug);
              location.hash = 'products?' + p.slug;
            },
          ]),
        ...contacts
          .filter((c) => match([c.name, c.phone, c.email, c.city], q))
          .slice(0, 5)
          .map((c) => ['Customer · ' + c.name, () => inspect(c)]),
      ]
    : [];
  const notices = [
    ['Orders to confirm', pending.length, 'orders'],
    ['Reviews to approve', list('review').filter((r) => r.value.status === 'Pending').length, 'reviews'],
    ['New inquiries', list('inquiry').filter((r) => r.value.status === 'New').length, 'inquiries'],
    ['Low stock variants', data.low.length, 'low-stock'],
  ];
  const dateOK = (r) => !when || day(r.createdAt) >= day(Date.now() - (+when - 1) * 86400000);
  const dates = (
    <select aria-label="Date range" value={when} onChange={(e) => period(e.target.value)}>
      <option value="">All dates</option>
      <option value="1">Today</option>
      <option value="7">Last 7 days</option>
      <option value="30">Last 30 days</option>
    </select>
  );
  const options = (values, value, change, name) => (
    <select aria-label={name} value={value} onChange={(e) => change(e.target.value)}>
      <option value="">{name}</option>
      {[...new Set(values.filter(Boolean))].map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
  const plus = (k, text) => (
    <button className="btn primary" onClick={() => editKind(k)}>
      <Plus size={15} />
      {text}
    </button>
  );
  const remove = (r) => (
    <button
      className="btn"
      aria-label="Delete"
      onClick={() =>
        confirm('Delete this entry?') &&
        run(
          () => request(base + '/records', { kind: r.kind, id: r._id, revision: r.revision, remove: true }),
          'Entry removed.',
        )
      }
    >
      <Trash2 size={15} />
    </button>
  );
  const rows = (kind === 'activity' ? data.activity : list(kind)).map((r) => ({ ...r, ...r.value }));
  const columns = {
    activity: ['action', 'name', 'product', 'size', 'qty', 'total'],
    review: ['name', 'product', 'rating', 'message', 'status'],
    coupon: ['code', 'amount', 'minimum', 'limit', 'active'],
    inquiry: ['name', 'email', 'phone', 'subject', 'message', 'status'],
    subscriber: ['email'],
    faq: ['category', 'question', 'answer'],
    content: ['heading', 'body', 'active'],
    seo: ['path', 'title', 'description'],
  };
  const cols = columns[kind]?.map((k) => [
    label(k),
    (r) =>
      k === 'product' && kind === 'review'
        ? catalog.find((p) => p._id === r.product)?.name || (r.product ? 'Archived' : 'Homepage')
        : k === 'active'
          ? r[k]
            ? 'Active'
            : 'Off'
          : k === 'amount' && r.mode === 'Percent'
            ? r.amount + '%'
            : ['total', 'minimum', 'amount'].includes(k)
              ? money(r[k])
              : k === 'limit'
                ? orders.filter((o) => o.couponId === r._id && o.status !== 'cancelled').length +
                  ' / ' +
                  (r.limit || '∞')
                : k === 'rating'
                  ? '★ ' + r.rating
                  : r[k],
    k === 'status' ? (r) => <Badge>{r.status}</Badge> : undefined,
  ]);
  if (['activity', 'subscriber', 'inquiry', 'review'].includes(kind))
    cols.unshift(['Received IST', (r) => r.createdAt, (r) => date(r.createdAt)]);
  const special = tab === 'Cart rewards' ? ['rewards'] : [];
  return (
    <>
      <div className="ops">
        <div className="topbar row">
          <label className="finder">
            <Search size={17} />
            <input
              ref={input}
              value={q}
              onChange={(e) => {
                search(e.target.value);
                bell(false);
                showQuick(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && results[0]) {
                  results[0][1]();
                  search('');
                }
              }}
              placeholder="Search orders, customers, products…"
            />
            <kbd>Ctrl K</kbd>
          </label>
          <small className="signal">
            {error ? 'Sync failed' : connected ? '● Live' : 'Periodic sync'} ·{' '}
            {updated?.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })}
          </small>
          <button
            className="btn primary"
            onClick={() => {
              showQuick(!quick);
              bell(false);
              search('');
            }}
          >
            <Plus size={15} />
            New
          </button>
          {quick && (
            <article className="popup right">
              {['manual', 'customer', 'coupon', 'faq', 'inquiry'].map((k) => (
                <button
                  key={k}
                  className="entry"
                  onClick={() => {
                    showQuick(false);
                    editKind(k);
                  }}
                >
                  {names[k] || label(k)}
                </button>
              ))}
            </article>
          )}
          <button className="btn" aria-label="Toggle dark mode" onClick={() => mode(!dark)}>
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button className="btn" aria-label="Reload store" onClick={reload}>
            <RefreshCw size={16} />
          </button>
          <button
            className="btn"
            aria-label="Notifications"
            onClick={() => {
              bell(!alerts);
              showQuick(false);
              search('');
            }}
          >
            <Bell size={16} />
            {pending.length}
          </button>
          {(alerts || q) && (
            <article className={'popup ' + (alerts ? 'right' : '')}>
              {alerts
                ? notices.map(([n, v, h]) => (
                    <a key={h} className="entry" href={'#' + h} onClick={() => bell(false)}>
                      {n}
                      <b>{v}</b>
                    </a>
                  ))
                : results.length
                  ? results.map(([n, fn], i) => (
                      <button
                        className="entry"
                        key={i}
                        onClick={() => {
                          search('');
                          fn();
                        }}
                      >
                        {n}
                      </button>
                    ))
                  : 'No results'}
            </article>
          )}
        </div>
        {(error || msg) && (
          <p className="notice" role="status">
            {error || msg}{' '}
            <button
              className="link"
              onClick={() => {
                tell('');
                reload();
              }}
            >
              Refresh
            </button>
          </p>
        )}
        {['Overview', 'Reports'].includes(tab) && (
          <Insights data={data} open={open} reports={tab === 'Reports'} />
        )}
        {tab === 'Orders' && (
          <Grid
            title="Orders"
            rows={orders.filter(
              (o) =>
                dateOK(o) &&
                (!status || o.status === status) &&
                (!group || group === o.orderCategory) &&
                (!category || o.lines.some((l) => l.category === category)),
            )}
            cols={orderCols(open)}
            actions={(o) => (
              <button className="btn" onClick={() => open(o)}>
                Manage
              </button>
            )}
          >
            {options(
              orders.map((o) => o.status),
              status,
              filter,
              'All statuses',
            )}
            {options(
              orders.flatMap((o) => o.lines.map((l) => l.category)),
              category,
              choose,
              'All categories',
            )}
            {options(
              orders.map((o) => o.orderCategory),
              group,
              setGroup,
              'Order categories',
            )}
            {dates}
            {list('delivery')[0]?.value.vendor && (
              <button
                className="btn"
                onClick={async () => {
                  try {
                    const r = await request(base + '/sync-links', {});
                    tell(
                      r.updated +
                        ' of ' +
                        r.attempted +
                        ' tracking links added. Unallocated orders or failed lookups remain unchanged.',
                    );
                    reload();
                  } catch (e) {
                    tell(e.message);
                  }
                }}
              >
                Sync tracking links
              </button>
            )}
            {plus('manual', 'Manual order')}
          </Grid>
        )}
        {tab === 'Customers' && (
          <Grid
            title={tab}
            rows={contacts}
            cols={[
              ['Customer', (c) => c.name],
              ['Email', (c) => c.email],
              ['Phone', (c) => c.phone],
              ['City', (c) => c.city],
              ['Orders', (c) => c.orders.length],
              ['Spend INR', (c) => spend(c) / 100, (c) => money(spend(c))],
            ]}
            actions={(c) => (
              <>
                <button className="btn" onClick={() => inspect(c)}>
                  History
                </button>
                <button
                  className="btn"
                  onClick={() =>
                    editKind(
                      'customer',
                      c.record || { value: Object.fromEntries(keys('customer').map((k) => [k, c[k] || ''])) },
                    )
                  }
                >
                  Edit
                </button>
                {c.record && remove(c.record)}
              </>
            )}
          >
            {plus('customer', 'Customer')}
          </Grid>
        )}
        {kind === 'inquiry' && (
          <Metrics
            items={['Total', 'New', 'In progress', 'Resolved'].map((s) => [
              s,
              rows.filter((r) => s === 'Total' || r.status === s).length,
              'Inquiries',
            ])}
          />
        )}
        {kind === 'activity' && (
          <article>
            <h3>Most added · last 1,000 events</h3>
            <div className="row">
              {Object.entries(
                Object.groupBy(
                  rows.filter((r) => r.action === 'Added' && dateOK(r)),
                  (r) => r.product,
                ),
              )
                .map(([n, a]) => [n, sum(a, (r) => r.qty)])
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([n, t]) => (
                  <Badge key={n}>{n + ' · ' + t}</Badge>
                ))}
            </div>
          </article>
        )}
        {cols && (
          <Grid
            title={tab}
            rows={rows.filter(
              (r) =>
                (!status || r.status === status) &&
                (!category || r.category === category) &&
                (!scope || (scope === 'Product') === !!r.product) &&
                dateOK(r),
            )}
            cols={cols}
            actions={(r) => (
              <>
                {kind !== 'activity' && (
                  <button className="btn" onClick={() => editKind(kind, r)}>
                    {kind === 'review' ? 'Moderate' : 'Edit'}
                  </button>
                )}
                {kind === 'inquiry' && (
                  <>
                    <a href={'mailto:' + encodeURIComponent(r.email)}>Reply</a>
                    {r.phone && (
                      <a
                        href={'https://wa.me/' + r.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}
                        target="_blank"
                        rel="noopener"
                      >
                        WhatsApp
                      </a>
                    )}
                  </>
                )}
                {remove(r)}
              </>
            )}
          >
            {kind === 'review' && options(['Product', 'Homepage'], scope, limit, 'All reviews')}
            {['inquiry', 'review'].includes(kind) &&
              options(
                rows.map((r) => r.status),
                status,
                filter,
                'All statuses',
              )}
            {kind === 'faq' &&
              options(
                rows.map((r) => r.category),
                category,
                choose,
                'All categories',
              )}
            {kind === 'activity' ? dates : plus(kind, 'Add ' + (names[kind] || kind))}
          </Grid>
        )}
        {tab === 'Delivery & payments' && (
          <ShippingPanel data={data} edit={editKind} refresh={reload} legacy={list('delivery')[0]?.value} />
        )}
        {!!special.length && (
          <div className="split">
            {special.map((k) => {
              const r = list(k)[0],
                value = k === 'payment' ? preferences : r?.value;
              return (
                <article key={k}>
                  <h3>{names[k]}</h3>
                  <p>{hints[k]}</p>
                  {value &&
                    keys(k).map((key) => (
                      <div className="entry" key={key}>
                        <span>{captions[key] || label(key)}</span>
                        <b>
                          {typeof value[key] === 'boolean'
                            ? value[key]
                              ? 'Enabled'
                              : 'Off'
                            : fields[k].includes(key + '$')
                              ? money(value[key])
                              : key === 'gifts'
                                ? value[key]
                                    .map(
                                      (id) =>
                                        catalog.find((p) => p.variants.some((v) => v._id === id))?.name ||
                                        'Unavailable',
                                    )
                                    .join(', ')
                                : value[key]}
                        </b>
                      </div>
                    ))}
                  <div className="row">
                    <button className="btn primary" onClick={() => editKind(k, r)}>
                      Edit {names[k].toLowerCase()}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      {['Products', 'Low stock'].includes(tab) && (
        <Products
          user={user}
          onExpire={expire}
          lowOnly={tab === 'Low stock'}
          initial={product || location.hash.split('?')[1] || ''}
          live={JSON.stringify(catalog)}
          reviews={list('review')}
        />
      )}
      {item?.kind === 'rewards' && (
        <Rewards data={data} record={item.record} close={() => edit(null)} save={changes} />
      )}
      {item?.kind === 'manual' && (
        <ManualOrder
          data={data}
          contacts={contacts}
          close={() => edit(null)}
          reload={reload}
          save={(r) => {
            changes();
            tell('Order ' + r.number + ' created.');
          }}
        />
      )}
      {item?.kind === 'delivery' && (
        <Delivery
          owner={user.role === 'superadmin'}
          legacy={list('delivery')[0]?.value}
          close={() => edit(null)}
          save={reload}
        />
      )}
      {item?.kind === 'payment' && <Gateway data={data} save={changes} close={() => edit(null)} />}
      {item && !['manual', 'delivery', 'payment', 'rewards'].includes(item.kind) && (
        <Editor item={item} data={data} save={changes} close={() => edit(null)} />
      )}
      {client && (
        <Modal wide title={client.name} close={() => inspect(null)}>
          <div className="ops">
            <p>
              {client.email} · {client.phone} · {client.city}
            </p>
            <Grid
              title="Orders"
              rows={client.orders}
              cols={orderCols((o) => {
                inspect(null);
                open(o);
              })}
            />
          </div>
        </Modal>
      )}
      {o && (
        <OrderView
          o={o}
          refresh={reload}
          carrier={data.carrier}
          close={() => view(null)}
          ship={() => {
            view(null);
            edit({
              kind: 'shipment',
              order: {
                ...o,
                courier: o.courier || data.carrier?.courier || list('delivery')[0]?.value.courier || '',
              },
            });
          }}
          change={(s) => {
            if (confirm('Mark ' + o.number + ' as ' + s + '?')) {
              view(null);
              run(
                () =>
                  request(
                    base + '/orders/' + o.number,
                    { revision: o.revision, status: s },
                    { method: 'PATCH' },
                  ),
                'Order updated.',
              );
            }
          }}
        />
      )}
    </>
  );
}
