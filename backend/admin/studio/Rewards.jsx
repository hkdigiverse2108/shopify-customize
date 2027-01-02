import { useState } from 'react';
import { Truck, Gift, Percent, Wallet, Eye, ShoppingBag, Trash2 } from 'lucide-react';
import { Studio, Action, Card, Field, Switch } from './Studio';
import { request } from '../services/api';
import { money } from '../services/products';

const sections = [
  ['freeAt', 'Free shipping', Truck],
  ['extraAt', 'Extra cart discount', Percent],
  ['giftAt', 'Free gifts', Gift],
  ['shipping', 'Shipping fee', Wallet],
];
export function Rewards({ data, record, close, save }) {
  const old = record?.value || {};
  const [values, set] = useState(() =>
    Object.fromEntries(sections.map(([key]) => [key, (old[key] || 0) / 100])),
  );
  const [enabled, toggle] = useState(() => Object.fromEntries(sections.map(([key]) => [key, !!old[key]])));
  const [gifts, select] = useState(old.gifts || []),
    [percent, discount] = useState(old.percent || 0),
    [sample, preview] = useState(500);
  const [busy, wait] = useState(false),
    [error, fail] = useState('');
  const options = data.catalog
    .filter((p) => p.published)
    .flatMap((p) =>
      p.variants.map((v) => [
        v._id,
        p.name + ' · ' + v.label + ' · ' + money(v.pricePaise) + (v.stock ? '' : ' · Sold out'),
      ]),
    );
  const get = (k) => (enabled[k] ? Math.round(+values[k] * 100) : 0);
  const value = Math.round(+sample * 100),
    unlocked = (k) => !!get(k) && value >= get(k);
  const savings = unlocked('extraAt') ? Math.round((value * percent) / 100) : 0,
    shipping = unlocked('freeAt') ? 0 : get('shipping');
  const display = sections
    .slice(0, 3)
    .filter(([key]) => enabled[key])
    .sort(([a], [b]) => get(a) - get(b));
  async function submit() {
    if (enabled.giftAt && !gifts.length) return fail('Select a gift or turn off Free gifts.');
    wait(true);
    try {
      const changes = {
        ...Object.fromEntries(sections.map(([k]) => [k, get(k)])),
        gifts: enabled.giftAt ? gifts : [],
        percent: +percent,
        prepaid: old.prepaid || 0,
      };
      await request('admin/commerce/records', {
        kind: 'rewards',
        id: record?._id,
        revision: record?.revision,
        value: changes,
      });
      save();
    } catch (e) {
      fail(e.message);
      wait(false);
    }
  }
  const summary = (
    <Card title="Cart preview" description="Before coupons and payment adjustments" icon={Eye}>
      <Field
        title="Sample cart amount (₹)"
        type="number"
        step=".01"
        min="0"
        value={sample}
        onChange={preview}
      />
      {!display.length && <small>Turn on a reward to show progress in the cart.</small>}
      {display.map(([key, title]) => (
        <div className="sub" key={key}>
          <b>{title}</b>
          <progress
            style={{ width: '100%', accentColor: 'var(--action)' }}
            max={get(key) || 1}
            value={Math.min(value, get(key))}
          />
          <small>
            {unlocked(key) ? 'Unlocked' : get(key) ? money(get(key) - value) + ' to go' : 'Set an amount'}
          </small>
        </div>
      ))}
      <div className="pair">
        Shipping<b>{money(shipping)}</b>
      </div>
      <div className="pair">
        Cart discount<b>{money(savings)}</b>
      </div>
      {unlocked('giftAt') && (
        <div className="pair">
          Free gifts<b>{gifts.length}</b>
        </div>
      )}
      <div className="pair total">
        Preview total<b>{money(value + shipping - savings)}</b>
      </div>
    </Card>
  );
  return (
    <Studio
      title="Cart rewards"
      category="Checkout"
      close={close}
      save="Save changes"
      busy={busy}
      error={error}
      onSubmit={submit}
      icon={ShoppingBag}
      links={sections}
      summary={summary}
      footer={<b>{display.length} rewards enabled</b>}
    >
      {sections.map(([key, title, Icon], i) => (
        <Card
          id={key}
          key={key}
          icon={Icon}
          title={title}
          description={
            [
              'Waive the delivery fee at this subtotal.',
              'Apply after coupon discounts.',
              'Include one of each selected pack at no cost.',
              'Charge below the free shipping threshold or on every cart if free shipping is off.',
            ][i]
          }
          action={
            <Switch
              title={enabled[key] ? 'On' : 'Off'}
              checked={enabled[key]}
              onChange={(v) => {
                toggle({ ...enabled, [key]: v });
                fail('');
              }}
            />
          }
        >
          <div className="grid">
            <Field
              title={i === 3 ? 'Shipping fee (₹)' : 'Minimum cart (₹)'}
              name={key}
              type="number"
              min={enabled[key] ? 0.01 : 0}
              step=".01"
              required={!!enabled[key]}
              value={values[key]}
              onChange={(n) => {
                set({ ...values, [key]: n });
                toggle({ ...enabled, [key]: n > 0 });
              }}
            />
            {i === 1 && (
              <Field
                title="Discount (%)"
                value={percent}
                disabled={!enabled[key]}
                onChange={discount}
                type="number"
                min=".01"
                max="100"
                step=".01"
                required
              />
            )}
          </div>
          {i === 2 && enabled[key] && (
            <>
              {gifts.map((id) => (
                <div className="pair" key={id}>
                  {options.find(([k]) => k === id)?.[1] || 'Unavailable product'}
                  <Action aria-label="Remove gift" onClick={() => select(gifts.filter((g) => g !== id))}>
                    <Trash2 size={16} />
                  </Action>
                </div>
              ))}
              <Field
                title="Add gift product"
                choices={[['', 'Select a pack'], ...options.filter(([id]) => !gifts.includes(id))]}
                value=""
                onChange={(id) => {
                  if (id) {
                    select([...gifts, id]);
                    fail('');
                  }
                }}
                disabled={gifts.length >= 6}
                tip="Choose up to six packs. Keep gift stock available for checkout."
              />
            </>
          )}
        </Card>
      ))}
    </Studio>
  );
}
