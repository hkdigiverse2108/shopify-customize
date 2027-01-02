import { useState } from 'react';
import {
  Box,
  Package,
  Image as Photo,
  Upload,
  Plus,
  Trash2,
  Tags,
  ShieldCheck,
  SquareSplitHorizontal,
  Sparkles,
  ListOrdered,
  ShieldAlert,
  ClipboardList,
  ShoppingBag,
  Eye,
  Check,
  Layers,
  ChevronUp,
  ChevronDown,
  Truck,
  RotateCcw,
  CreditCard,
  Droplet,
  Leaf,
  Star,
  Clock,
} from 'lucide-react';
import { Studio, Action, Card, Field, Switch } from '../../../studio/Studio';
import { request } from '../../../services/api';
import { photo, money } from '../../../services/products';
const links = [
  ['details', 'Basics', Box],
  ['media', 'Media', Photo],
  ['price', 'Pricing & packs', Tags],
  ['trust', 'Badges', ShieldCheck],
  ['proof', 'Comparison', SquareSplitHorizontal],
  ['usage', 'How to use', ListOrdered],
  ['safety', 'Safety', ShieldAlert],
  ['spec', 'Specs', ClipboardList],
  ['links', 'Cross-sell', ShoppingBag],
];
const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 90)
    .replace(/^-|-$/g, '');
const blank = () => ({ label: '', units: 1, price: '', mrp: '', stock: 0, best: false });
const icons = {
  Truck,
  Rotate: RotateCcw,
  Shield: ShieldCheck,
  Card: CreditCard,
  Droplet,
  Sparkles,
  Leaf,
  Star,
  Check,
  Clock,
};
const defaultInfo = {
  viewers: false,
  sold: false,
  trust: [],
  features: [],
  proof: null,
  heading: '',
  steps: [],
  tip: '',
  surfaces: [],
  cautions: [],
  specs: [],
  eco: '',
  together: [],
  related: [],
};
const amount = (v) => Math.round(100 * Number(v || 0));
function FileButton({
  title,
  accept = 'image/jpeg,image/png,image/webp,image/gif',
  multiple = false,
  load,
  disabled,
}) {
  return (
    <label className="file">
      <Upload size={15} />
      {title}
      <input
        aria-label={title}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          const files = [...e.target.files];
          e.target.value = '';
          if (files.length) load(files);
        }}
      />
    </label>
  );
}
function Move({ index, rows, change, title }) {
  const swap = (j) => {
    const next = [...rows];
    [next[index], next[j]] = [next[j], next[index]];
    change(next);
  };
  return (
    <div className="flex">
      {rows.length > 1 && (
        <>
          <Action
            className="icon"
            aria-label={'Move ' + title + ' up'}
            disabled={!index}
            onClick={() => swap(index - 1)}
          >
            <ChevronUp size={14} />
          </Action>
          <Action
            className="icon"
            aria-label={'Move ' + title + ' down'}
            disabled={index === rows.length - 1}
            onClick={() => swap(index + 1)}
          >
            <ChevronDown size={14} />
          </Action>
        </>
      )}
      <Action
        className="icon delete"
        aria-label={'Remove ' + title}
        onClick={() => change(rows.filter((_, j) => index !== j))}
      >
        <Trash2 size={16} />
      </Action>
    </div>
  );
}
function Blocks({ kind, title, rows, change, max = 16, tone = '', labels = ['Title', 'Description'] }) {
  const badge = kind === 'trust' || kind === 'features',
    single = kind === 'cautions';
  return (
    <div className={'sub ' + tone}>
      <div className="inline">
        <b>
          {title} · {rows.length} / {max}
        </b>
        <Action
          disabled={rows.length >= max}
          onClick={() =>
            change([
              ...rows,
              single
                ? ''
                : {
                    title: '',
                    ...(kind === 'trust' ? {} : { detail: '' }),
                    ...(badge ? { icon: kind === 'trust' ? 'Truck' : 'Sparkles' } : {}),
                  },
            ])
          }
        >
          <Plus size={15} />
          Add{' '}
          {kind === 'trust'
            ? 'badge'
            : kind === 'features'
              ? 'highlight'
              : kind === 'steps'
                ? 'step'
                : kind === 'surfaces'
                  ? 'surface'
                  : kind === 'specs'
                    ? 'specification'
                    : 'caution'}
        </Action>
      </div>
      <div className={badge || kind === 'specs' ? 'grid' : 'column'}>
        {rows.map((r, i) => {
          const put = (k, v) =>
            change(rows.map((row, j) => (i === j ? (single ? v : { ...row, [k]: v }) : row)));
          const Icon = icons[r.icon];
          return (
            <div key={i} className="column">
              <div className="inline">
                <b className="pill">
                  {Icon && <Icon size={16} />}#{i + 1}
                </b>
                <Move title={title + ' ' + (i + 1)} index={i} rows={rows} change={change} />
              </div>
              {badge && (
                <Field
                  title="Icon"
                  value={r.icon}
                  choices={Object.keys(icons)}
                  onChange={(v) => put('icon', v)}
                />
              )}
              <Field
                title={labels[0]}
                value={single ? r : r.title}
                onChange={(v) => put('title', v)}
                maxLength={single ? 300 : 120}
                required
              />
              {!single && kind !== 'trust' && (
                <Field
                  title={labels[1]}
                  value={r.detail}
                  area={kind === 'steps' ? 2 : 0}
                  maxLength={800}
                  onChange={(v) => put('detail', v)}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
export function ProductForm({ item, api, saved, close, catalog = [] }) {
  const [fields, set] = useState(
    Object.fromEntries(
      ['name', 'category', 'tagline', 'badge', 'quality', 'gst', 'hsn', 'description', 'video', 'pieces'].map(
        (k) => [k, item[k] ?? ''],
      ),
    ),
  );
  const [slug, path] = useState(item.slug ?? null),
    [published, publish] = useState(item.published ?? true),
    [mode, stockMode] = useState(item.stockMode || 'variant');
  const [images, photos] = useState(item.images || []),
    [library, media] = useState(),
    [info, update] = useState({ ...defaultInfo, ...item.display });
  const [rows, change] = useState(
    item.variants?.map((v, i) => ({
      _id: v._id,
      label: v.label,
      units: v.units || 1,
      best: !!v.best,
      stock: v.stock,
      price: v.pricePaise / 100,
      mrp: v.mrp || (!i && item.mrp) || '',
    })) || [blank()],
  );
  const [busy, wait] = useState(false),
    [error, fail] = useState('');
  const put = (k, v) => set((old) => ({ ...old, [k]: v })),
    detail = (k, v) => update((old) => ({ ...old, [k]: v }));
  const proof = (k, v) => update((old) => ({ ...old, proof: { ...old.proof, [k]: v } }));
  const field = (k, title, opts = {}) => (
    <Field
      title={title}
      name={k === 'name' ? 'product-name' : k}
      value={fields[k]}
      onChange={(v) => put(k, v)}
      maxLength={150}
      {...opts}
    />
  );
  const meta = (k, title, opts = {}) => (
    <Field title={title} value={info[k]} onChange={(v) => detail(k, v)} {...opts} />
  );
  const block = (k, title, opts = {}) => (
    <Blocks kind={k} title={title} rows={info[k]} change={(v) => detail(k, v)} {...opts} />
  );
  async function task(fn) {
    if (busy) return;
    wait(true);
    fail('');
    try {
      await fn();
    } catch (e) {
      fail(Object.values(e.fields || {})[0] || e.message);
    } finally {
      wait(false);
    }
  }
  function submit() {
    task(async () => {
      const variants = rows.map(({ _id, label, units, price, mrp, stock, best }) => ({
        _id,
        label: label.trim(),
        units: +units,
        best,
        pricePaise: amount(price),
        mrp: +mrp,
        stock: mode === 'variant' ? +stock : 0,
      }));
      if (new Set(variants.map((x) => x.label.toLowerCase())).size < rows.length)
        throw Error('Give each pack a unique name.');
      if (info.proof && (!info.proof.before || !info.proof.after))
        throw Error('Add both comparison photos or turn off Before & after.');
      if (mode === 'shared' && fields.pieces === '')
        throw Error('Enter the shared piece count or choose untracked stock.');
      const body = {
        ...fields,
        slug: slug ?? slugify(fields.name),
        images,
        published,
        variants,
        stockMode: mode,
        pieces: +fields.pieces,
        mrp: variants[0].mrp,
        gst: +fields.gst,
        display: info,
        revision: item.revision,
      };
      saved(await api.save(item._id, body));
    });
  }
  function upload(files) {
    task(async () => {
      if (files.length + images.length > 8) throw Error('Select up to 8 gallery images in total.');
      for (const file of files) {
        const asset = await api.upload(file);
        photos((old) => [...old, asset._id]);
      }
    });
  }
  const linkPicker = (k, title) => (
    <div className="sub">
      <b>
        {title} · {info[k].length} / 10
      </b>
      <div className="catalogPick">
        {catalog
          .filter((p) => p._id !== item._id)
          .map((p) => (
            <label key={p._id}>
              <input
                type="checkbox"
                checked={info[k].includes(p._id)}
                disabled={info[k].length >= 10 && !info[k].includes(p._id)}
                onChange={(e) =>
                  detail(k, e.target.checked ? [...info[k], p._id] : info[k].filter((id) => id !== p._id))
                }
              />
              {p.images[0] && <img className="thumb" src={photo(p.images[0])} alt="" />}
              {p.name}
              {!p.published && ' • Draft'}
            </label>
          ))}
        {catalog.filter((p) => p._id !== item._id).length === 0 && (
          <small>Save another product to link it here.</small>
        )}
        {info[k]
          .filter((id) => !catalog.some((p) => p._id === id))
          .map((id) => (
            <Action
              key={id}
              onClick={() =>
                detail(
                  k,
                  info[k].filter((x) => x !== id),
                )
              }
            >
              Remove archived product
            </Action>
          ))}
      </div>
    </div>
  );
  const summary = (
    <>
      <Card title="Storefront preview" icon={Eye}>
        {images.length ? (
          <img className="preview" src={photo(images[0])} alt="Product cover" />
        ) : (
          <div className="blank">
            <Photo size={25} />
            Your cover photo will appear here.
          </div>
        )}
        <div>
          {fields.badge && <span className="pill">{fields.badge}</span>}
          <h2>{fields.name || 'Product name'}</h2>
          <small>{fields.tagline}</small>
        </div>
        <div className="flex">
          <span className="money">{money(amount(rows[0].price))}</span>
          {+rows[0].mrp > +rows[0].price && <del>{money(amount(rows[0].mrp))}</del>}
        </div>
        {rows.map((v, i) => (
          <div className="pair" key={i}>
            <span>
              {v.label || 'Option ' + (i + 1)} {v.best && <span className="pill">Best value</span>}
              <small>
                {v.units || 1} pcs · {money(amount(v.price) / (v.units || 1))} per piece
              </small>
            </span>
            <b>{money(amount(v.price))}</b>
          </div>
        ))}
      </Card>
      <Card title="Visibility" icon={Layers}>
        <Switch
          checked={published}
          onChange={publish}
          title="Publish to store"
          tip={
            published
              ? 'Customers can buy this product after saving.'
              : 'Save as a draft, hidden from customers.'
          }
        />
      </Card>
    </>
  );
  return (
    <Studio
      title={item._id ? 'Edit product' : 'Add new product'}
      category="Products / Catalog"
      icon={Package}
      links={links}
      close={close}
      error={error}
      busy={busy}
      onSubmit={submit}
      summary={summary}
      footer={
        <>
          <strong>
            {rows.length} {rows.length === 1 ? 'option' : 'options'}
          </strong>
          <small>
            {images.length} photos · {published ? 'Storefront visible' : 'Draft'}
          </small>
        </>
      }
      save={published ? 'Save & publish product' : 'Save draft'}
    >
      <Card
        id="details"
        title="Basic product information"
        icon={Box}
        description="Name, category and labels customers see on the product page."
      >
        <div className="grid">
          {field('name', 'Product title', {
            required: true,
            maxLength: 120,
            placeholder: 'e.g. Sandalwood soap',
          })}
          <Field
            title="URL slug"
            name="slug"
            value={slug ?? slugify(fields.name)}
            onChange={path}
            required
            maxLength={90}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            placeholder="sandalwood-soap"
          />
          {field('category', 'Category', { placeholder: 'e.g. Bath care' })}
          {field('tagline', 'Subtitle / tagline')}
          {field('badge', 'Product badge', { list: 'labels', placeholder: 'Select or type a label' })}
          <datalist id="labels">
            {['New Launch', 'Bestseller', 'Limited Edition', 'Popular'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </datalist>
          {field('quality', 'Quality badge')}
          {field('description', 'Description', { wide: true, area: 3, maxLength: 5000 })}
        </div>
        <div className="grid">
          <Switch
            title="People viewing now"
            tip="Show active store sessions in the past 65 seconds."
            checked={info.viewers}
            onChange={(v) => detail('viewers', v)}
          />
          <Switch
            title="Sold in the last 24 hours"
            tip="Show actual pack sales, excluding gifts and returns."
            checked={info.sold}
            onChange={(v) => detail('sold', v)}
          />
        </div>
      </Card>
      <Card
        id="media"
        title={'Gallery & demo video · ' + images.length + '/8'}
        icon={Photo}
        description="Select a photo to make it the cover. Up to 5 MB per photo."
      >
        <div className="flex">
          <FileButton title="Upload photos" multiple load={upload} disabled={busy} />
          <Action
            disabled={busy}
            onClick={() => task(async () => media(library ? null : (await api.images()).items))}
          >
            {library ? 'Hide media' : 'Choose from media'}
          </Action>
        </div>
        {library && (
          <div className="sub">
            <b>Media library</b>
            <div className="gallery">
              {!library.length && <small>No uploaded photos.</small>}
              {library.map((m) => (
                <button
                  key={m._id}
                  type="button"
                  disabled={images.length >= 8 || images.includes(m._id)}
                  onClick={() => photos([...images, m._id])}
                >
                  <img src={photo(m._id)} alt={m.name} />
                </button>
              ))}
            </div>
          </div>
        )}
        {!!images.length && (
          <div className="gallery">
            {images.map((id, i) => (
              <div key={id}>
                <button
                  type="button"
                  aria-pressed={!i}
                  onClick={() => photos([id, ...images.filter((x) => x !== id)])}
                >
                  <img src={photo(id)} alt={'Use photo ' + (i + 1) + ' as cover'} />
                </button>
                <div className="pair">
                  <small>{i ? 'Photo ' + (i + 1) : '★ Cover'}</small>
                  <Action
                    className="icon delete"
                    aria-label={'Remove image ' + (i + 1)}
                    onClick={() => photos(images.filter((x) => x !== id))}
                  >
                    <Trash2 size={15} />
                  </Action>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="sub">
          <div className="inline">
            <b>Product demonstration</b>
            <FileButton
              title="Upload MP4"
              accept="video/mp4"
              disabled={busy}
              load={(files) =>
                task(async () => {
                  if (files[0].size > 40 * 1024 * 1024) throw Error('Video exceeds 40 MB.');
                  const body = new FormData();
                  body.append('file', files[0]);
                  put('video', (await request('admin/commerce/video', body)).video);
                })
              }
            />
          </div>
          {fields.video.startsWith('video:') ? (
            <>
              <video controls preload="metadata" src={'/api/admin/commerce/video/' + fields.video.slice(6)} />
              <Action onClick={() => put('video', '')}>Remove video</Action>
            </>
          ) : (
            field('video', 'YouTube, Vimeo or MP4 URL', {
              type: 'url',
              maxLength: 500,
              placeholder: 'https://…',
              tip: 'Use a public HTTPS link or upload an MP4 up to 40 MB.',
            })
          )}
        </div>
      </Card>
      <Card
        id="price"
        title="Pricing & inventory"
        icon={Tags}
        description="Set the base selling price and choose how inventory is deducted."
      >
        <div className="grid">
          {field('hsn', 'HSN code')}
          {field('gst', 'GST included (%)', { type: 'number', min: 0, max: 100, step: '0.01' })}
          <Field
            title="Stock tracking"
            value={mode}
            choices={[
              ['variant', 'Separate stock per option'],
              ['shared', 'Shared stock in pieces'],
              ['untracked', 'Do not track stock'],
            ]}
            onChange={stockMode}
          />
          {mode === 'shared' &&
            field('pieces', 'Total pieces in stock', {
              type: 'number',
              required: true,
              min: 0,
              max: 1000000,
              tip: 'A pack of 3 deducts three pieces.',
            })}
        </div>
        {rows.map((r, i) => {
          const edit = (k, v) =>
            change(
              rows.map((row, j) =>
                j === i ? { ...row, [k]: v } : k === 'best' && v ? { ...row, best: false } : row,
              ),
            );
          const input = (k, title, opts = {}) => (
            <Field
              title={title}
              name={k + i}
              value={r[k]}
              onChange={(v) => edit(k, v)}
              type="number"
              min={0}
              {...opts}
            />
          );
          return (
            <div className="sub" key={i}>
              <div className="inline">
                <b>{i ? 'Pack ' + (i + 1) : 'Base option'}</b>
                <Switch title="Best value" checked={r.best} onChange={(s) => edit('best', s)} />
                {i > 0 && (
                  <Action
                    className="icon delete"
                    aria-label={'Remove pack ' + (i + 1)}
                    onClick={() => change(rows.filter((_, j) => j !== i))}
                  >
                    <Trash2 size={16} />
                  </Action>
                )}
              </div>
              <div className="three">
                {input('label', 'Pack / variant', {
                  type: 'text',
                  name: 'size' + i,
                  required: true,
                  placeholder: 'e.g. Pack of 3',
                  maxLength: 50,
                })}
                {input('units', 'Pieces per pack', { min: 1, max: 100000, required: true })}
                {mode === 'variant' ? (
                  input('stock', 'Packs in stock', { max: 1000000, required: true })
                ) : (
                  <span className="pill">
                    {mode === 'shared'
                      ? Math.floor(+fields.pieces / (r.units || 1)) + ' packs available'
                      : 'Untracked'}
                  </span>
                )}
                {input('price', 'Selling price (₹)', {
                  min: 0.01,
                  max: 1000000,
                  step: '.01',
                  required: true,
                })}
                {input('mrp', 'MRP (₹)', { max: 10000000, step: '.01' })}
                <div>
                  <small>Price per piece</small>
                  <b>{money(amount(r.price) / (r.units || 1))}</b>
                </div>
              </div>
            </div>
          );
        })}
        <Action disabled={rows.length >= 40} onClick={() => change([...rows, blank()])}>
          <Plus size={16} />
          Add pack option
        </Action>
      </Card>
      <Card
        id="trust"
        title="Trust & feature badges"
        icon={ShieldCheck}
        description="Only the badges you add will appear on the storefront."
      >
        {block('trust', 'Trust & delivery', { max: 4, labels: ['Badge text'] })}
        {block('features', 'Feature highlights', { max: 3, labels: ['Title', 'Subtitle'] })}
      </Card>
      <Card
        id="proof"
        title="Before & after"
        icon={SquareSplitHorizontal}
        action={
          <Switch
            title="Show comparison"
            checked={!!info.proof}
            onChange={(v) => detail('proof', v ? { title: '', detail: '', before: '', after: '' } : null)}
          />
        }
      >
        {info.proof && (
          <>
            <Field
              title="Surface / result name"
              value={info.proof.title}
              onChange={(v) => proof('title', v)}
              required
              maxLength={120}
            />
            <Field
              title="Description"
              area={2}
              value={info.proof.detail}
              onChange={(v) => proof('detail', v)}
              maxLength={650}
            />
            <div className="grid">
              {['before', 'after'].map((k) => (
                <div key={k} className={'sub proof ' + (k === 'before' ? 'bad' : 'good')}>
                  <b>{k === 'before' ? 'Before' : 'After'}</b>
                  {info.proof[k] && <img src={photo(info.proof[k])} alt={k} />}
                  <FileButton
                    title={'Upload ' + k}
                    disabled={busy}
                    load={(files) => task(async () => proof(k, (await api.upload(files[0]))._id))}
                  />
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
      <Card id="usage" title="How to use" icon={ListOrdered}>
        {meta('heading', 'Accordion heading', { maxLength: 150, placeholder: 'How to use' })}
        {block('steps', 'Instructions', { labels: ['Step title', 'Step description'] })}
        {meta('tip', 'Pro tip', { maxLength: 500, area: 2 })}
      </Card>
      <Card id="safety" title="Where to use & cautions" icon={ShieldAlert}>
        {block('surfaces', 'Recommended surfaces', {
          tone: 'good',
          labels: ['Surface or area', 'Recommended use'],
        })}
        {block('cautions', 'Avoid using on', { tone: 'bad', labels: ['Caution'] })}
      </Card>
      <Card id="spec" title="Specifications & eco-safety" icon={ClipboardList}>
        {block('specs', 'Specifications', { labels: ['Property', 'Value'] })}
        {meta('eco', 'Eco-friendly & safety note', { area: 2, maxLength: 600 })}
      </Card>
      <Card
        id="links"
        title="Product recommendations"
        description="Only published, available products appear. Leave empty to hide a section."
        icon={ShoppingBag}
      >
        <div className="grid">
          {linkPicker('together', 'Frequently bought together')}
          {linkPicker('related', 'You may also like')}
        </div>
      </Card>
    </Studio>
  );
}
