import { useEffect, useState } from 'react';
import {
  ShoppingBag,
  PackagePlus,
  UserRound,
  MapPin,
  CreditCard,
  Plus,
  Minus,
  Trash2,
  ReceiptText,
  Tags,
  Box,
  Check,
} from 'lucide-react';
import { Studio, Action, Field, Card } from './Studio';
import { photo, money } from '../services/products';
import { request } from '../services/api';
const base = 'admin/commerce/';
const states =
  'Andaman and Nicobar Islands|Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chandigarh|Chhattisgarh|Dadra and Nagar Haveli and Daman and Diu|Delhi|Goa|Gujarat|Haryana|Himachal Pradesh|Jammu and Kashmir|Jharkhand|Karnataka|Kerala|Ladakh|Lakshadweep|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Puducherry|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal'.split(
    '|',
  );
const links = [
  ['customer', 'Customer', UserRound],
  ['address', 'Shipping', MapPin],
  ['products', 'Products', PackagePlus],
  ['payment', 'Payment & category', CreditCard],
];
function Qty({ value, change, max = 99, label }) {
  return (
    <div className="qty">
      <Action aria-label={'Decrease ' + label} disabled={value <= 1} onClick={() => change(value - 1)}>
        <Minus size={14} />
      </Action>
      <input
        aria-label={label}
        type="number"
        min="1"
        max={max}
        value={value}
        onChange={(e) => change(Math.max(1, Math.min(max, +e.target.value)))}
      />
      <Action aria-label={'Increase ' + label} disabled={value >= max} onClick={() => change(value + 1)}>
        <Plus size={14} />
      </Action>
    </div>
  );
}
export function ManualOrder({ data, contacts, close, save, reload }) {
  const products = data.catalog.filter((p) => p.published);
  const [buyer, setBuyer] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    pin: '',
    landmark: '',
    state: '',
    country: 'India',
  });
  const [product, pick] = useState(''),
    [variant, choose] = useState(''),
    [qty, count] = useState(1),
    [lines, set] = useState([]);
  const [method, pay] = useState(data.preferences.cod ? 'cod' : 'prepaid'),
    [reference, ref] = useState(''),
    [code, coupon] = useState(''),
    [orderCategory, group] = useState(''),
    [managing, manage] = useState(false),
    [newName, rename] = useState('');
  const [result, show] = useState(),
    [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [id] = useState(() => crypto.randomUUID()),
    [retry, again] = useState(0);
  const groups = data.records.filter((r) => r.kind === 'orderGroup');
  const p = products.find((x) => x._id === product),
    v = p?.variants.find((x) => x._id === variant);
  const itemFor = (id) => products.find((x) => x.variants.some((y) => y._id === id));
  const payload = JSON.stringify({ lines, method, code: code.trim() });
  const key =
    payload +
    retry +
    data.preferences.revision +
    JSON.stringify([
      data.catalog.map((x) => x.variants),
      data.records.filter((x) => ['coupon', 'rewards'].includes(x.kind)),
    ]);
  const quote = result?.key === key ? result.data : null;
  useEffect(() => {
    if (!lines.length) {
      show(null);
      return;
    }
    let current = true;
    const timer = setTimeout(
      () =>
        request(base + 'manual-quote', JSON.parse(payload))
          .then((data) => current && show({ key, data }))
          .catch((err) => current && show({ key, error: err.message })),
      230,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key]);
  const field = (name, title, opts = {}) => (
    <Field
      required
      name={name}
      title={title}
      value={buyer[name]}
      onChange={(s) => setBuyer({ ...buyer, [name]: s })}
      {...opts}
    />
  );
  function add() {
    if (!v) return;
    const old = lines.find((l) => l.variant === variant);
    if ((old?.qty || 0) + qty > Math.min(v.stock, 99))
      return fail('Quantity exceeds the available stock or order limit.');
    set(
      old ? lines.map((l) => (l === old ? { variant, qty: l.qty + qty } : l)) : [...lines, { variant, qty }],
    );
    count(1);
    fail('');
  }
  async function category(record) {
    if (!record && !newName.trim()) return fail('Enter a category name.');
    wait(true);
    try {
      await request(base + 'records', {
        kind: 'orderGroup',
        value: { name: newName },
        id: record?._id,
        revision: record?.revision,
        remove: !!record,
      });
      await reload();
      if (!record || orderCategory === record.value.name) group(record ? '' : newName.trim());
      rename('');
      fail('');
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  async function confirmOrder() {
    if (!quote || busy) return;
    wait(true);
    fail('');
    try {
      const buyerInfo = {
        ...buyer,
        address: buyer.address.replace(/\s+/g, ' ').trim(),
        phone: buyer.phone.replace(/[\s-]/g, ''),
        email: buyer.email.trim(),
      };
      const r = await request(base + 'manual', {
        ...JSON.parse(payload),
        buyerInfo,
        orderCategory,
        requestId: id,
        quote: quote.quote,
        ...(method === 'prepaid' ? { paymentReference: reference } : {}),
      });
      save(r);
    } catch (e) {
      fail(Object.values(e.fields || {})[0] || e.message);
      again(retry + 1);
      wait(false);
    }
  }
  const total = quote ? money(quote.total) : lines.length ? '—' : money(0);
  const summary = (
    <>
      <Card title={'Order items (' + lines.length + ')'} icon={ShoppingBag}>
        {!lines.length && <div className="blank">Select a product and pack to start the order.</div>}
        {lines.map(({ variant: id, qty: n }) => {
          const prod = itemFor(id),
            pack = prod?.variants.find((x) => x._id === id);
          return (
            <div key={id} className="rowItem">
              {prod?.images[0] ? (
                <img className="thumb" src={photo(prod.images[0])} alt="" />
              ) : (
                <span className="seal">
                  <Box size={18} />
                </span>
              )}
              <div className="grow">
                <b>{prod?.name || 'Unavailable'}</b>
                <small>
                  {pack?.label} · {money(pack?.pricePaise || 0)} each
                </small>
              </div>
              <Action
                className="icon delete"
                aria-label="Remove order item"
                onClick={() => set(lines.filter((l) => l.variant !== id))}
              >
                <Trash2 size={16} />
              </Action>
              <div className="inline lineTotal">
                <Qty
                  label={'Quantity of ' + pack?.label}
                  value={n}
                  max={Math.min(99, pack?.stock || 1)}
                  change={(qty) => set(lines.map((l) => (l.variant === id ? { variant: id, qty } : l)))}
                />
                <b>{money((pack?.pricePaise || 0) * n)}</b>
              </div>
            </div>
          );
        })}
        {quote?.lines
          .filter((l) => l.gift)
          .map((l) => (
            <div key={l.variant} className="pair">
              {l.name} · {l.size}
              <b>Free gift</b>
            </div>
          ))}
      </Card>
      <Card title="Order summary" icon={ReceiptText}>
        <Field
          title="Coupon code"
          value={code}
          onChange={(s) => coupon(s.toUpperCase())}
          maxLength={32}
          placeholder="Optional • applied automatically"
        />
        {quote &&
          [
            ['Subtotal', quote.subtotal],
            ['Discount', -quote.discount + (quote.prepaidDiscount || 0)],
            ...(quote.prepaidDiscount ? [['Prepaid discount', -quote.prepaidDiscount]] : []),
            ['Shipping', quote.shipping],
            ['COD fee', quote.charge],
            ['GST included', quote.gstIncluded],
          ].map(([n, x]) => (
            <div className="pair" key={n}>
              <span>{n}</span>
              <b>{n === 'Shipping' && !x ? 'Free' : money(x)}</b>
            </div>
          ))}
        <div className="pair total">
          <b>Grand total</b>
          <b>{total}</b>
        </div>
      </Card>
    </>
  );
  return (
    <Studio
      category="Orders / New order"
      title="Create manual order"
      icon={ShoppingBag}
      links={links}
      close={close}
      busy={busy}
      error={error || (result?.key === key && result.error)}
      onSubmit={confirmOrder}
      summary={summary}
      footer={
        <>
          <small>
            {lines.length} order {lines.length === 1 ? 'line' : 'lines'} ·{' '}
            {method === 'cod' ? 'Cash on delivery' : 'Recorded prepaid'}
          </small>
          <strong aria-live="polite">{total}</strong>
        </>
      }
      save={lines.length && !result ? 'Calculating…' : 'Confirm order'}
      saveDisabled={!quote}
    >
      <Card
        id="customer"
        title="Customer details"
        icon={UserRound}
        action={
          contacts.length > 0 && (
            <select
              aria-label="Use saved customer"
              value=""
              onChange={(e) => {
                if (e.target.value !== '') {
                  const person = contacts[+e.target.value];
                  setBuyer(
                    Object.fromEntries(
                      Object.keys(buyer).map((k) => [k, person[k] || (k === 'country' ? 'India' : '')]),
                    ),
                  );
                }
              }}
            >
              <option value="">Use saved customer…</option>
              {contacts.map((c, i) => (
                <option key={i} value={i}>
                  {c.name} · {c.phone || c.email}
                </option>
              ))}
            </select>
          )
        }
      >
        <div className="three">
          {field('name', 'Full name', { minLength: 2, maxLength: 80, autoComplete: 'name' })}
          {field('phone', 'Phone number', { type: 'tel', placeholder: '+91 or 10 digits', maxLength: 17 })}
          {field('email', 'Email address', { type: 'email', required: false, placeholder: 'Optional' })}
        </div>
      </Card>
      <Card id="address" title="Shipping address" icon={MapPin}>
        <div className="grid">
          {field('address', 'Street address', {
            placeholder: 'House number, building and street',
            minLength: 5,
            maxLength: 280,
          })}
          {field('landmark', 'Landmark / area', { required: false, maxLength: 150, placeholder: 'Optional' })}
        </div>
        <div className="four">
          {field('pin', 'PIN code', {
            pattern: '[1-9][0-9]{5}',
            inputMode: 'numeric',
            maxLength: 6,
            placeholder: '6 digits',
          })}
          {field('city', 'City', { minLength: 2 })}
          {field('state', 'State / UT', { choices: [['', 'Select state'], ...states] })}
          {field('country', 'Country', { readOnly: true })}
        </div>
      </Card>
      <Card
        id="products"
        title="Select products"
        description="Choose a pack, then add it to the order. Quantities can be adjusted in the summary."
        icon={PackagePlus}
      >
        <div className="grid">
          <Field
            title="Product"
            choices={[['', 'Choose product'], ...products.map((x) => [x._id, x.name])]}
            value={product}
            onChange={(s) => {
              pick(s);
              choose(products.find((x) => x._id === s)?.variants.find((x) => x.stock > 0)?._id || '');
              count(1);
            }}
          />
          <Field
            title="Pack / variant"
            choices={[
              ['', 'Choose pack'],
              ...(p?.variants || []).map((x) => [
                x._id,
                x.label + ' · ' + money(x.pricePaise) + (!x.stock ? ' · Sold out' : ''),
              ]),
            ]}
            value={variant}
            onChange={(s) => {
              choose(s);
              count(1);
            }}
          />
        </div>
        <div className="inline subrow">
          <div className="flex">
            <Qty value={qty} label="Pack quantity" max={Math.min(99, v?.stock || 1)} change={count} />
            <b>{money((v?.pricePaise || 0) * qty)}</b>
            {v && p.stockMode !== 'untracked' && <small>{v.stock} available</small>}
          </div>
          <Action primary disabled={!v?.stock || busy} onClick={add}>
            <Plus size={16} />
            Add to order
          </Action>
        </div>
      </Card>
      <Card id="payment" title="Payment & order category" icon={CreditCard}>
        <div className="grid">
          <Field
            title="Payment option"
            choices={[
              ...(data.preferences.cod ? [['cod', 'Cash on delivery']] : []),
              ['prepaid', 'Already paid • external'],
            ]}
            value={method}
            onChange={pay}
          />
          <Field
            title="Order category"
            choices={[['', 'No category'], ...groups.map((r) => r.value.name)]}
            value={orderCategory}
            onChange={group}
          />
          {method === 'prepaid' && (
            <Field
              title="Payment reference"
              required
              wide
              value={reference}
              onChange={ref}
              maxLength={120}
              tip="Records a payment you already received. This does not charge the customer."
            />
          )}
        </div>
        <div>
          <Action onClick={() => manage(!managing)}>
            <Tags size={15} />
            Manage categories
          </Action>
        </div>
        {managing && (
          <div className="sub">
            <div className="flex">
              <div className="grow">
                <Field title="New category" value={newName} maxLength={80} onChange={rename} />
              </div>
              <Action disabled={busy} onClick={() => category()}>
                <Plus size={15} />
                Add
              </Action>
            </div>
            {groups.map((r) => (
              <div className="pair" key={r._id}>
                {r.value.name}
                <Action disabled={busy} onClick={() => category(r)}>
                  Remove
                </Action>
              </div>
            ))}
          </div>
        )}
      </Card>
    </Studio>
  );
}
