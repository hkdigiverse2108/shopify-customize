import { useState } from 'react';
import { Download, Search, ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';
export const day = (t) => new Date(+new Date(t) + 19800000).toISOString().slice(0, 10);
export const date = (t) =>
  new Date(t).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
export const sum = (a, f) => a.reduce((n, o) => n + f(o), 0);
export const valid = (o) =>
  !['cancelled', 'returned', 'refunded'].includes(o.status) && ['due', 'paid'].includes(o.payment);
export const match = (x, q) => JSON.stringify(x).toLowerCase().includes(q.toLowerCase().trim());
export const label = (s) => s.replace(/([A-Z])/g, ' $1').replace(/^./, (x) => x.toUpperCase());
export function download(name, rows) {
  const data = rows
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v ?? '')
              .replace(/^\s*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(','),
    )
    .join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff', data], { type: 'text/csv' }));
  a.download = name + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function Badge({ children }) {
  return (
    <span className="badge" data-state={children}>
      {children}
    </span>
  );
}
export function Metrics({ items }) {
  return (
    <div className="metrics">
      {items.map(([name, value, detail, Icon]) => (
        <article key={name}>
          <span>
            {name}
            {Icon && <Icon size={18} />}
          </span>
          <strong>{value}</strong>
          <small>{detail}</small>
        </article>
      ))}
    </div>
  );
}
export function Grid({ rows, cols, actions, children, title, initial = '' }) {
  const [query, search] = useState(initial),
    [sort, order] = useState([]),
    [page, go] = useState(0),
    [selected, pick] = useState([]);
  const [idx, dir] = sort,
    filtered = rows.filter((x) => match(x, query));
  if (dir)
    filtered.sort(
      (a, b) =>
        String(cols[idx][1](a)).localeCompare(String(cols[idx][1](b)), undefined, { numeric: true }) * dir,
    );
  const last = Math.max(0, Math.ceil(filtered.length / 15) - 1),
    current = Math.min(page, last),
    visible = filtered.slice(current * 15, current * 15 + 15);
  const key = (x) => x._id || x.number || x.email||'tel:'+x.phone;
  const extras =
    title === 'Orders'
      ? [
          ['Date IST', (r) => date(r.createdAt)],
          ['Channel', (r) => (r.manual ? 'Manual' : 'Website')],
          ['Phone', (r) => r.buyerInfo.phone],
          ['Email', (r) => r.buyerInfo.email],
          ['Address', (r) => r.buyerInfo.address],['Landmark',r=>r.buyerInfo.landmark],['State',r=>r.buyerInfo.state],['Country',r=>r.buyerInfo.country],['Order category',r=>r.orderCategory],['Payment reference',r=>r.paymentReference],['Included GST',r=>(r.gstIncluded||0)/100],
          ['City', (r) => r.buyerInfo.city],
          ['PIN', (r) => r.buyerInfo.pin],
          ['Method', (r) => r.method],
          ['Payment', (r) => r.payment],
          ['Coupon', (r) => r.code],
          ['Discount INR', (r) => (r.discount || 0) / 100],
          ['Shipping INR', (r) => (r.shipping || 0) / 100],
          ['COD INR', (r) => r.charge / 100],
          ['Courier', (r) => r.courier],
          ['AWB', (r) => r.awb],
        ]
      : [];
  const exportCols = [...cols, ...extras];
  const chosen = filtered.filter((x) => selected.includes(key(x)));
  return (
    <>
      <div className="tools">
        <label className="finder">
          <Search size={16} />
          <input
            placeholder={'Search ' + title.toLowerCase() + '…'}
            value={query}
            onChange={(e) => {
              search(e.target.value);
              go(0);
            }}
          />
        </label>
        {children}
        <button
          className="btn"
          onClick={() =>
            download(title, [
              exportCols.map((c) => c[0]),
              ...(chosen.length ? chosen : filtered).map((r) => exportCols.map((c) => c[1](r))),
            ])
          }
        >
          <Download size={15} />
          Export {chosen.length || ''} CSV
        </button>
      </div>
      <article className="tableBox">
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>
                  <input
                    aria-label="Select filtered rows"
                    type="checkbox"
                    checked={!!filtered.length && chosen.length === filtered.length}
                    onChange={(e) => pick(e.target.checked ? filtered.map(key) : [])}
                  />
                </th>
                {cols.map(([n], i) => (
                  <th key={n}>
                    <button onClick={() => order([i, i === idx ? -dir : 1])}>
                      {n}
                      <ArrowUpDown size={12} />
                    </button>
                  </th>
                ))}
                {actions && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={key(r)}>
                  <td>
                    <input
                      aria-label="Select row"
                      type="checkbox"
                      checked={selected.includes(key(r))}
                      onChange={(e) =>
                        pick(e.target.checked ? [...selected, key(r)] : selected.filter((s) => s !== key(r)))
                      }
                    />
                  </td>
                  {cols.map(([n, f, render]) => (
                    <td key={n} data-field={n}>
                      {(render || f)(r)}
                    </td>
                  ))}
                  {actions && (
                    <td data-field="Actions">
                      <div className="row">{actions(r)}</div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && (
          <p className="empty">
            {query ? 'No matches. Try a shorter search.' : 'No ' + title.toLowerCase() + ' to display.'}
          </p>
        )}
        <footer className="row">
          <span>{filtered.length} records</span>
          <button
            className="btn"
            disabled={!current}
            aria-label="Previous page"
            onClick={() => go(current - 1)}
          >
            <ChevronLeft size={14} />
          </button>
          {current + 1} / {last + 1}
          <button
            className="btn"
            aria-label="Next page"
            disabled={current === last}
            onClick={() => go(current + 1)}
          >
            <ChevronRight size={14} />
          </button>
        </footer>
      </article>
    </>
  );
}
