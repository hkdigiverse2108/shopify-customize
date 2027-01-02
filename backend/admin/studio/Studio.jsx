import { useLayoutEffect, useState, useRef, useId } from 'react';
import { X, AlertCircle, ArrowUpRight } from 'lucide-react';
import './studio.css';
export function Action({ children, primary = false, className = '', type = 'button', ...rest }) {
  return (
    <button type={type} className={'act ' + (primary ? 'main ' : '') + className} {...rest}>
      {children}
    </button>
  );
}
export function Field({ title, value, onChange, choices, area, wide, tip, children, ...rest }) {
  const props = {
    'aria-label': title,
    value: value ?? '',
    onChange: (e) => onChange?.(e.target.value),
    ...rest,
  };
  return (
    <label className={'field ' + (wide ? 'span' : '')}>
      <span>
        {title}
        {rest.required && <i> *</i>}
      </span>
      {children ||
        (choices ? (
          <select {...props}>
            {choices.map((x) => {
              const [k, v] = Array.isArray(x) ? x : [x, x];
              return (
                <option key={k} value={k}>
                  {v}
                </option>
              );
            })}
          </select>
        ) : area ? (
          <textarea rows={area} {...props} />
        ) : (
          <input {...props} />
        ))}
      {tip && <small>{tip}</small>}
    </label>
  );
}
export function Switch({ title, checked, onChange, tip, disabled = false }) {
  return (
    <label className="toggle">
      <input
        disabled={disabled}
        type="checkbox"
        checked={!!checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        {title}
        {tip && <small>{tip}</small>}
      </span>
    </label>
  );
}
export function Card({ id, title, icon: Icon, description, action, children, tone = '' }) {
  return (
    <section data-anchor={id} className={'block ' + tone}>
      <div className="cardhead">
        {Icon && (
          <span className="seal">
            <Icon size={19} />
          </span>
        )}
        <div>
          <h3>{title}</h3>
          {description && <small>{description}</small>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Studio({
  title,
  category,
  icon: Icon,
  close,
  busy,
  error,
  onSubmit,
  summary,
  children,
  links = [],
  footer,
  save,
  tools,
  saveDisabled = false,
  dismiss = 'Cancel',
}) {
  const ref = useRef(),
    area = useRef(),
    id = useId(),
    [active, set] = useState(links[0]?.[0]);
  useLayoutEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  useLayoutEffect(() => {
    const node = area.current;
    const resize = new ResizeObserver(track);
    resize.observe(node);
    return () => resize.disconnect();
  }, []);
  function jump(k) {
    const el = area.current.querySelector('[data-anchor="' + k + '"]');
    if (el) {
      area.current.scrollTop +=
        el.getBoundingClientRect().top - area.current.getBoundingClientRect().top - 16;
      set(k);
    }
  }
  function track() {
    const node = area.current,
      edge = node.getBoundingClientRect().top + 60;
    const all = [...node.querySelectorAll('[data-anchor]')];
    const current =
      node.scrollTop > 0 && node.scrollTop + node.clientHeight >= node.scrollHeight - 2
        ? all.at(-1)
        : all.filter((el) => el.getBoundingClientRect().top < edge).at(-1);
    if (current && links.some((l) => l[0] === current.dataset.anchor)) set(current.dataset.anchor);
  }
  return (
    <dialog
      className="studio"
      aria-labelledby={id}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) onSubmit?.(e);
        }}
        onInvalid={(e) => e.target.scrollIntoView({ block: 'center' })}
      >
        <header>
          <span className="seal">
            <Icon size={23} />
          </span>
          <div>
            <small>{category}</small>
            <h2 id={id}>{title}</h2>
          </div>
          {tools}
          <Action aria-label="Close editor" disabled={busy} onClick={close}>
            <X size={18} />
          </Action>
        </header>
        {!!links.length && (
          <label className="mobileJump">
            Jump to section
            <select aria-label="Jump to section" value={active} onChange={(e) => jump(e.target.value)}>
              {links.map(([key, name], i) => (
                <option key={key} value={key}>
                  {i + 1} · {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!!links.length && (
          <div className="jump">
            {links.map(([key, name, I]) => (
              <Action
                key={key}
                aria-current={active === key ? 'location' : undefined}
                onClick={() => jump(key)}
              >
                {I && <I size={15} />}
                {name}
              </Action>
            ))}
          </div>
        )}
        <div className="stage" ref={area} onScroll={track}>
          <div className="spread">
            <div className="column">{children}</div>
            {summary && <div className="rail">{summary}</div>}
          </div>
        </div>
        {error && (
          <div className="warning" role="alert">
            <AlertCircle size={17} />
            {error}
          </div>
        )}
        <footer>
          <div>{footer}</div>
          <Action onClick={close} disabled={busy}>
            {dismiss}
          </Action>
          {save && (
            <Action primary type="submit" disabled={busy || saveDisabled}>
              {busy ? 'Please wait…' : save}
              <ArrowUpRight size={16} />
            </Action>
          )}
        </footer>
      </form>
    </dialog>
  );
}
