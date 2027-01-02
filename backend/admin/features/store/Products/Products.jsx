import { download } from '../../../common';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ExternalLink, Package, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import { Modal } from '../../../components/common/Modal/Modal';
import { Loader } from '../../../components/common/Loader/Loader';
import { ProductForm } from '../ProductForm/ProductForm';
import { productApi, photo, money } from '../../../services/products';
import styles from './Products.module.css';

export function Products({ user, onExpire, initial, lowOnly, live, reviews }) {
  const api = useMemo(() => productApi(user.id, onExpire), [user.id, onExpire]);
  const [items, setItems] = useState(null),
    [editing, edit] = useState(null),
    [deleting, confirm] = useState(null);
  const [query, search] = useState(initial),
    [filter, select] = useState(lowOnly ? 'low' : 'all'),
    [grid, layout] = useState(false);
  const [message, notify] = useState(''),
    [error, fail] = useState(''),
    [busy, wait] = useState(false);
  const reload = useCallback(async () => {
    fail('');
    try {
      setItems((await api.list()).items);
    } catch (e) {
      fail(e.message);
    }
  }, [api]);
  useEffect(() => {
    reload();
  }, [reload, live]);
  useEffect(() => search(initial), [initial]);
  const low = (p) => (p.stockMode === 'shared' ? p.pieces <= 5 : p.variants.some((v) => v.stock <= 5));
  const match = (p) =>
    filter === 'all' || (filter === 'low' ? low(p) : filter === 'live' ? p.published : !p.published);
  const shown = items?.filter(
    (p) =>
      match(p) &&
      (
        p.name +
        ' ' +
        (p.badge || '') +
        ' ' +
        (p.category || '') +
        ' ' +
        p.slug +
        ' ' +
        p.variants.map((v) => v.label).join(' ')
      )
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function saved(item) {
    setItems((old) => [item, ...old.filter((p) => p._id !== item._id)]);
    edit(null);
    select('all');
    search('');
    notify(item.name + ' saved.');
    fail('');
  }
  async function remove() {
    wait(true);
    try {
      await api.remove(deleting);
      setItems((old) => old.filter((i) => i._id !== deleting._id));
      notify(deleting.name + ' removed.');
      fail('');
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
      confirm(null);
    }
  }
  return (
    <main className={styles.page}>
      <div className={styles.title}>
        <div className="ops row">
          <button className="btn" onClick={reload}>
            Sync catalog
          </button>
          <button className="btn" onClick={() => layout(!grid)}>
            {grid ? 'List' : 'Grid'}
          </button>
          <button
            className="btn"
            onClick={() =>
              download('Products', [
                ['Product', 'Category', 'Variant', 'Price INR', 'Stock', 'Published'],
                ...(shown || []).flatMap((p) =>
                  p.variants.map((v) => [
                    p.name,
                    p.category,
                    v.label,
                    v.pricePaise / 100,
                    v.stock,
                    p.published,
                  ]),
                ),
              ])
            }
          >
            Export CSV
          </button>
        </div>
        <Button onClick={() => edit({})} disabled={!items}>
          <Plus size={18} />
          Add product
        </Button>
      </div>
      {error && (
        <p role="alert">
          {error} <button onClick={reload}>Reload catalog</button>
        </p>
      )}
      {message && <p role="status">{message}</p>}
      {!items && !error && <Loader label="Loading products…" />}
      {items && (
        <>
          <div className={styles.metrics}>
            <article>
              Products<strong>{items.length}</strong>
            </article>
            <article>
              Published<strong>{items.filter((p) => p.published).length}</strong>
            </article>
            <article>
              Tracked pieces
              <strong>
                {items.reduce(
                  (n, p) =>
                    n +
                    (p.stockMode === 'untracked'
                      ? 0
                      : p.stockMode === 'shared'
                        ? p.pieces
                        : p.variants.reduce((a, v) => a + v.stock * (v.units || 1), 0)),
                  0,
                )}
              </strong>
            </article>
            <article>
              Low stock products
              <strong>{items.filter(low).length}</strong>
            </article>
          </div>
          <div className={styles.list + (grid ? ' tiles' : '')}>
            <div className={styles.controls}>
              <Input
                name="search"
                aria-label="Search products"
                icon={Search}
                placeholder="Find a name, size or slug"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select aria-label="Filter products" value={filter} onChange={(e) => select(e.target.value)}>
                <option value="all">All products</option>
                <option value="live">Published</option>
                <option value="draft">Drafts</option>
                <option value="low">Low stock</option>
              </select>
            </div>
            {!shown.length && (
              <p className={styles.empty}>
                {items.length ? 'No matching products.' : 'Add your first product to start your catalog.'}
              </p>
            )}
            {shown.map((p) => (
              <article className={styles.row} key={p._id}>
                <div className={styles.photo}>
                  {p.images.length ? <img src={photo(p.images[0])} alt="" /> : <Package size={24} />}
                </div>
                <div>
                  <strong>{p.name}</strong>
                  <small>
                    {' '}
                    {p.category} {p.badge} {p.mrp ? ' · MRP ₹' + p.mrp : ''}{' '}
                    {(() => {
                      const a = reviews.filter(
                        (r) => r.value.product === p._id && r.value.status === 'Approved',
                      );
                      return a.length
                        ? '★ ' +
                            (a.reduce((n, r) => n + r.value.rating, 0) / a.length).toFixed(1) +
                            ' (' +
                            a.length +
                            ')'
                        : '';
                    })()}
                  </small>
                  <p>
                    {p.published ? (
                      <a href={'/?product=' + encodeURIComponent(p.slug)} target="_blank" rel="noopener">
                        Published ↗
                      </a>
                    ) : (
                      'Draft'
                    )}
                  </p>
                </div>
                <div>
                  {p.variants.map((v) => (
                    <div key={v._id} className={styles.variant}>
                      <span>{v.label}</span>
                      <b>{money(v.pricePaise)}</b>
                      <small data-low={v.stock <= 5}>
                        {p.stockMode === 'untracked' ? 'Untracked' : v.stock ? v.stock + ' left' : 'Sold out'}
                      </small>
                    </div>
                  ))}
                </div>
                <div className={styles.buttons}>
                  <Button variant="secondary" onClick={() => edit(p)}>
                    Edit
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      edit({
                        ...p,
                        _id: undefined,
                        revision: undefined,
                        slug: null,
                        name: p.name + ' copy',
                        published: false,
                        variants: p.variants.map((v) => ({ ...v, _id: undefined })),
                      })
                    }
                  >
                    Copy
                  </Button>
                  <Button variant="secondary" aria-label={'Delete ' + p.name} onClick={() => confirm(p)}>
                    <Trash2 size={16} />
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      {editing && (
        <ProductForm catalog={items} item={editing} api={api} saved={saved} close={() => edit(null)} />
      )}
      {deleting && (
        <Modal title="Delete product?" close={() => !busy && confirm(null)}>
          <p>Remove {deleting.name} from the store and catalog? Its images will remain in Media.</p>
          <Button disabled={busy} onClick={remove}>
            Delete product
          </Button>
          <Button disabled={busy} variant="secondary" onClick={() => confirm(null)}>
            Cancel
          </Button>
        </Modal>
      )}
    </main>
  );
}
