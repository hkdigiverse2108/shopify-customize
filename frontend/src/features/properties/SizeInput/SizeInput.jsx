import { ValueInput } from '../../../components/common/ValueInput/ValueInput';
import styles from './SizeInput.module.css';

const units = ['px','em','rem','%','vh','vw','vmin','vmax','ch','ex','pt','cm','mm','in'];
export function SizeInput({label, value, onChange, unitless = false}) {
  const parts = String(value).match(/^(-?[\d.]+)([a-z%]+)?$/);
  const unit = parts?.[2] || (unitless ? '' : 'px');
  return <div className={styles.size}>
    <ValueInput label={label} value={parts?.[1] || value} maxLength={40} placeholder="Auto"
      onChange={v => onChange(/^-?[\d.]+$/.test(v) ? v + unit : v)} />
    <select aria-label={label + ' unit'} value={unit} onChange={e => {
      const next = e.target.value;
      onChange(['auto','normal'].includes(next) ? next : (parts?.[1] || '0') + next);
    }}>
      {unitless && <option value="">×</option>}
      {[...units,'auto',...(unitless ? ['normal'] : [])].map(v => <option value={v} key={v}>{v}</option>)}
    </select>
  </div>;
}
