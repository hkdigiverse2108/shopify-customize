import { useState } from 'react';
import { IndianRupee, ShoppingBag, Clock, TrendingUp, Download } from 'lucide-react';
import { day, date, sum, valid, Metrics, Badge, download } from './common';
import { money, photo } from './services/products';
const ratio = (n, d) => (d ? ((100 * n) / d).toFixed(1) + '%' : '—');
const avg = (a) => (a.length ? (sum(a, (x) => x) / a.length).toFixed(1) + ' days' : '—');
const days = 86400000;
export function Insights({ data, open, reports }) {
  const [range, set] = useState('30'),
    [from, start] = useState(day(Date.now() - 29 * days)),
    [to, end] = useState(day(Date.now())),
    [cat, select] = useState('');
  const count = Math.max(1, Math.min(366, 1 + (Date.parse(to) - Date.parse(from)) / days || 1));
  const first = day(Date.parse(to) - (count - 1) * days),
    prev = day(Date.parse(first) - count * days);
  const all = data.orders.filter((o) => !cat || o.lines.some((l) => l.category === cat)),
    orders = all.filter((o) => day(o.createdAt) >= first && day(o.createdAt) <= to);
  const sales = orders.filter(valid),
    prior = all.filter((o) => valid(o) && day(o.createdAt) >= prev && day(o.createdAt) < first);
  const gross = sum(sales, (o) => o.total),
    old = sum(prior, (o) => o.total);
  const dispatch = orders.filter((o) => o.history.some((h) => h.state === 'shipped')),
    rto = (a) => ratio(a.filter((o) => o.status === 'returned').length, a.length);
  const times = (a) =>
    a.flatMap((o) => {
      const t = o.history.find((h) => h.state === 'delivered');
      return t ? [(Date.parse(t.date) - Date.parse(o.createdAt)) / days] : [];
    });
  const products = new Map();
  for (const o of sales)
    for (const l of o.lines) {
      const k = JSON.stringify([l.product, l.hsn, l.gst]),
        p = products.get(k) || { ...l, qty: 0, value: 0, tax: 0 };
      const value = l.unit * l.qty * (1 - (o.discount || 0) / o.subtotal);
      p.qty += l.qty;
      p.value += value;
      p.tax += (value * (l.gst || 0)) / (100 + (l.gst || 0));
      products.set(k, p);
    }
  const top = [...products.values()].sort((a, b) => b.qty - a.qty);
  const status = Object.entries(Object.groupBy(orders, (o) => o.status)).sort(
    (a, b) => b[1].length - a[1].length,
  );
  const series = Array.from({ length: count }, (_, i) => {
    const d = day(Date.parse(first) + i * days);
    return [
      d,
      ...[sales, prior].map((rows, j) =>
        sum(
          rows.filter((o) => day(o.createdAt) === day(Date.parse(d) - j * count * days)),
          (o) => o.total,
        ),
      ),
    ];
  });
  const max = Math.max(1, ...series.flatMap((a) => a.slice(1)));
  const path = (j) =>
    series
      .map((r, i) => (i ? 'L' : 'M') + ((i + 0.5) * 720) / count + ' ' + (180 - (r[j] * 160) / max))
      .join(' ');
  return (
    <>
      <div className="row period">
        <span>{cat ? 'Whole orders containing ' + cat : 'All orders'} · IST</span>
        <select value={cat} onChange={(e) => select(e.target.value)}>
          <option value="">All categories</option>
          {[...new Set(data.orders.flatMap((o) => o.lines.map((l) => l.category)).filter(Boolean))].map(
            (x) => (
              <option key={x}>{x}</option>
            ),
          )}
        </select>
        {['1', '7', '30', 'Custom'].map((n) => (
          <button
            key={n}
            className={'btn ' + (range === n ? 'primary' : '')}
            onClick={() => {
              set(n);
              if (+n) {
                start(day(Date.now() - (n - 1) * days));
                end(day(Date.now()));
              }
            }}
          >
            {n === '1' ? 'Today' : +n ? n + 'd' : n}
          </button>
        ))}
        {range === 'Custom' && (
          <>
            <input
              aria-label="From"
              type="date"
              min={day(Date.parse(to) - 365 * days)}
              max={to}
              value={from}
              onChange={(e) => e.target.value && e.target.validity.valid && start(e.target.value)}
            />
            <input
              aria-label="To"
              type="date"
              min={from}
              max={day(Date.parse(from) + 365 * days)}
              value={to}
              onChange={(e) => e.target.value && e.target.validity.valid && end(e.target.value)}
            />
          </>
        )}
        {reports && (
          <button
            className="btn primary"
            onClick={() =>
              download('Sales ledger', [
                [
                  'Order',
                  'Created',
                  'Customer',
                  'City',
                  'Payment',
                  'Status',
                  'Subtotal INR',
                  'Discount',
                  'Shipping',
                  'COD',
                  'Total',
                  'Courier',
                  'AWB',
                ],
                ...orders.map((o) => [
                  o.number,
                  o.createdAt,
                  o.buyerInfo.name,
                  o.buyerInfo.city,
                  o.payment,
                  o.status,
                  o.subtotal / 100,
                  (o.discount || 0) / 100,
                  (o.shipping || 0) / 100,
                  o.charge / 100,
                  o.total / 100,
                  o.courier,
                  o.awb,
                ]),
              ])
            }
          >
            <Download size={15} />
            Sales ledger
          </button>
        )}
      </div>
      <Metrics
        items={
          reports
            ? [
                ['Order value', money(gross), sales.length + ' active orders'],
                ['Included GST', money(sum(top, (p) => p.tax)), 'Estimate • merchandise only'],
                ['Time to delivery', avg(times(dispatch)), times(dispatch).length + ' delivered'],
                ['Return rate', rto(dispatch), dispatch.length + ' dispatched'],
              ]
            : [
                ['Order value', money(gross), 'Previous period ' + money(old), IndianRupee],
                ['Total orders', orders.length, sales.length + ' active', ShoppingBag],
                [
                  'Average order',
                  sales.length ? money(gross / sales.length) : '—',
                  'Active orders only',
                  TrendingUp,
                ],
                [
                  'To fulfil',
                  sales.filter((o) => ['pending', 'paid', 'packed'].includes(o.status)).length,
                  'Awaiting dispatch',
                  Clock,
                ],
              ]
        }
      />
      <div className="split">
        {reports ? (
          <article>
            <h3>Courier performance</h3>
            {Object.entries(Object.groupBy(dispatch, (o) => o.courier || 'Unassigned')).map(([k, a]) => (
              <div className="entry" key={k}>
                <b>
                  {k}
                  <small>{a.length} dispatched</small>
                </b>
                {avg(times(a))} · {rto(a)} returned
              </div>
            ))}
            {!dispatch.length && <p>No dispatches in this period.</p>}
          </article>
        ) : (
          <article>
            <h3>Order value by day</h3>
            <small>Current period · dashed line shows the previous {count} days</small>
            <svg className="trend" viewBox="0 0 720 206" role="img" aria-label="Daily order value in INR">
              {[20, 60, 100, 140, 180].map((y) => (
                <path key={y} d={'M0 ' + y + 'H720'} stroke="var(--line)" strokeDasharray="4 5" />
              ))}
              {[2, 1].map((j) => (
                <path
                  key={j}
                  d={path(j)}
                  stroke={j === 1 ? 'var(--action)' : '#c59a42'}
                  strokeDasharray={j === 2 ? '6 5' : ''}
                  strokeWidth="3"
                  fill="none"
                />
              ))}
              {series.map(([d, v, b], i) => (
                <g key={d}>
                  <circle
                    cx={((i + 0.5) * 720) / count}
                    cy={180 - (v * 160) / max}
                    r={count < 45 ? 4 : 1}
                    fill="var(--action)"
                  />
                  <rect x={(i * 720) / count} width={720 / count} height="190" fill="transparent">
                    <title>{d + ' • ' + money(v) + ' • previous ' + money(b)}</title>
                  </rect>
                </g>
              ))}
            </svg>
            <div className="entry">
              <small>{first}</small>
              <small>{to}</small>
            </div>
            <div className="entry amounts">
              <b>
                <small>Collected</small>
                {money(
                  sum(
                    sales.filter((o) => o.payment === 'paid'),
                    (o) => o.total,
                  ),
                )}
              </b>
              <b>
                <small>COD due</small>
                {money(
                  sum(
                    sales.filter((o) => o.payment === 'due'),
                    (o) => o.total,
                  ),
                )}
              </b>
              <b>
                <small>Cancelled / returned</small>
                {ratio(
                  orders.filter((o) => ['cancelled', 'returned'].includes(o.status)).length,
                  orders.length,
                )}
              </b>
            </div>
          </article>
        )}
        {!reports && (
          <article className="statusCard">
            <h3>Orders by status</h3>
            {status.map(([k, a]) => (
              <div className="meter" key={k}>
                <div className="row">
                  <span>{k}</span>
                  {a.length} · {ratio(a.length, orders.length)}
                </div>
                <progress max={orders.length} value={a.length} />
              </div>
            ))}
            {!orders.length && <p>No orders in this period.</p>}
            <div className="attention">
              <h3>Needs attention</h3>
              <a className="entry" href="#reviews">
                Reviews awaiting approval{' '}
                <b>
                  {data.records.filter((r) => r.kind === 'review' && r.value.status === 'Pending').length}
                </b>
              </a>
              <a className="entry" href="#low-stock">
                Low stock variants <b>{data.low.length}</b>
              </a>
              <a className="entry" href="#inquiries">
                Unread inquiries{' '}
                <b>{data.records.filter((r) => r.kind === 'inquiry' && r.value.status === 'New').length}</b>
              </a>
            </div>
          </article>
        )}
        {!reports && (
          <article>
            <h3>
              Recent orders <a href="#orders">View all ↗</a>
            </h3>
            {orders.slice(0, 6).map((o) => (
              <button className="entry" key={o.number} onClick={() => open(o)}>
                <b>
                  {o.buyerInfo.name}
                  <small>
                    {o.number} · {date(o.createdAt)}
                  </small>
                </b>
                {money(o.total)}
                <Badge>{o.status}</Badge>
              </button>
            ))}
            {!orders.length && <p>Website and manual orders will appear here.</p>}
          </article>
        )}
        <article>
          <h3>{reports ? 'Product GST & HSN' : 'Top products'}</h3>
          {top.slice(0, reports ? undefined : 6).map((p, i) => {
            const img = data.catalog.find((x) => x._id === p.product)?.images[0];
            return (
              <div className="entry" key={i}>
                {img && <img src={photo(img)} alt="" />}
                <b>
                  {p.name}
                  <small>
                    {p.qty} units · {money(p.value)}
                  </small>
                </b>
                {reports && (
                  <span>
                    {p.hsn || 'No HSN'} · {p.gst ?? '—'}%<small>{money(p.tax)}</small>
                  </span>
                )}
              </div>
            );
          })}
          {!top.length && <p>No products sold yet.</p>}
        </article>
      </div>
      <p className="hint">
        Order value includes fees and COD due. Excludes unpaid online, cancelled, returned and refunded
        orders. GST uses the rate saved at checkout. Missing rates contribute zero.
      </p>
    </>
  );
}
