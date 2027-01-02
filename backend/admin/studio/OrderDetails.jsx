import { Truck, ShoppingBag, ReceiptText, Clock, Printer, UserRound, CreditCard } from 'lucide-react';
import { Studio, Action, Card } from './Studio';
import { CarrierActions } from './Delivery';
import { date } from '../common';
import { money } from '../services/products';
export function OrderView({ o, close, ship, change, carrier, refresh }) {
  const b = o.buyerInfo;
  const kind = o.manual ? 'Manual order' : 'Website order';
  const method =
    { cod: 'Cash on delivery', prepaid: 'Paid externally', razorpay: 'Razorpay' }[o.method] || o.method;
  const location = [b.address, b.landmark, b.city, b.state, b.pin, b.country].filter(Boolean).join(', ');
  const lines = (
    <>
      {o.lines.map((l, i) => (
        <div className="pair" key={i}>
          <div>
            <b>
              {l.qty} × {l.name}
            </b>
            <small>
              {l.size} · {l.gift ? 'Free gift' : money(l.unit) + ' each'} {l.hsn && ' · HSN ' + l.hsn}
            </small>
          </div>
          <b>{money(l.unit * l.qty)}</b>
        </div>
      ))}
    </>
  );
  const totals = (
    <>
      {[
        ['Subtotal', o.subtotal],
        ['Discount ' + (o.code || ''), -((o.discount || 0) - (o.prepaidDiscount || 0))],
        ['Prepaid discount', -(o.prepaidDiscount || 0)],
        ['Shipping', o.shipping || 0],
        ['COD charge', o.charge],
        ['GST included', o.gstIncluded],
      ].map(([key, value]) =>
        value || key === 'Shipping' ? (
          <div key={key} className="pair">
            {key}
            <b>{money(value)}</b>
          </div>
        ) : null,
      )}
      <div className="pair total">
        <b>Grand total</b>
        <b>{money(o.total)}</b>
      </div>
    </>
  );
  const progress = o.options.filter((s) => !(s === 'cancelled' && o.carrierMode && o.awb));
  const summary = (
    <>
      <Card title="Fulfilment" icon={Truck} action={<span className="pill">{o.status}</span>}>
        <small>{o.awb ? [o.courier, o.awb].filter(Boolean).join(' · ') : 'No waybill assigned'}</small>
        {o.tracking && (
          <a target="_blank" rel="noopener" href={o.tracking}>
            Track shipment ↗
          </a>
        )}
        <div className="flex">
          <Action onClick={ship}>Shipment</Action>
          {progress.map((s, i) => (
            <Action primary={!i} key={s} onClick={() => change(s)}>
              Mark {s}
            </Action>
          ))}
        </div>
        {carrier?.enabled && <CarrierActions order={o} refresh={refresh} />}
      </Card>
      <Card title="Payment" icon={CreditCard} action={<span className="pill">{o.payment}</span>}>
        <b>{method}</b>
        {o.paymentReference && <small>Reference · {o.paymentReference}</small>}
        {totals}
      </Card>
    </>
  );
  return (
    <Studio
      title={o.number}
      icon={ReceiptText}
      category={kind}
      close={close}
      dismiss="Close"
      summary={summary}
      footer={
        <>
          <b>
            {money(o.total)} · {o.status}
          </b>
          <small>{method}</small>
        </>
      }
      tools={
        <Action aria-label="Print / PDF" onClick={() => window.print()}>
          <Printer size={17} />
          <span className="printLabel">Print / PDF</span>
        </Action>
      }
    >
      <Card title={b.name} icon={UserRound} description={[b.phone, b.email].filter(Boolean).join(' · ')}>
        <p>{location}</p>
        <small>
          {[o.website, o.source, o.orderCategory, date(o.createdAt) + ' IST'].filter(Boolean).join(' · ')}
        </small>
      </Card>
      <Card title="Order items" icon={ShoppingBag}>
        {lines}
      </Card>
      <Card title="Order history" icon={Clock}>
        {o.history
          .slice()
          .reverse()
          .map((h, i) => (
            <div className="pair" key={i}>
              <b>{h.state}</b>
              <small>{date(h.date)} IST</small>
            </div>
          ))}
      </Card>
      <div className="paperOrder receipt ops">
        <h2>{o.website}</h2>
        <b>
          {o.number} · {date(o.createdAt)} IST
        </b>
        <p>
          {b.name} · {b.phone} · {b.email}
        </p>
        <p>{location}</p>
        {lines}
        {totals}
        <p>
          {method} · {o.payment}
        </p>
        <p>
          {o.courier} {o.awb}
        </p>
      </div>
    </Studio>
  );
}
