import { useState } from 'react';
import { Code2, SlidersHorizontal, Palette } from 'lucide-react';
import { Select } from '../../../components/common/Select/Select';
import { Tabs } from '../../../components/common/Tabs/Tabs';
import { Button } from '../../../components/common/Button/Button';
import { PropertyField } from '../PropertyField/PropertyField';
import styles from './StyleTools.module.css';

const states = [['normal','Default'],['hover',':hover'],['active',':active'],['even','Even items']];
const widths = [[0,'All widths'],[1399.98,'Below 1400'],[1199.98,'Below 1200'],[991.98,'Below 992'],[767.98,'Below 768'],[575.98,'Below 576']];
const tabs = [{name:'Design',icon:SlidersHorizontal},{name:'Rules',icon:Code2},{name:'Theme',icon:Palette}];

export function StyleTools({model,context,setContext,view,setView}) {
  const inline = context.scope === 'inline';
  const count = model.scopes.length;
  return <div className={styles.tools}>
    <Tabs items={tabs} label="Style editor" selected={view} onChange={setView} />
    {view !== 'Theme' && <>
      <Select label="Style target" value={context.scope} options={[
        ['element','This element'],['inline','Inline style'],...model.scopes.map(c => [c,'Shared · '+c])]}
        onChange={scope => setContext(scope === 'inline' ? {scope,state:'normal',width:0} : {...context,scope})} />
      {!inline && <div className={styles.pair}>
        <Select label="Style state" options={states} value={context.state} onChange={state => setContext({...context,state})} />
        <Select label="Style breakpoint" options={widths} value={context.width} onChange={width => setContext({...context,width:+width})} />
      </div>}
      {!!count && context.scope.startsWith('.') && <p>Applies to every element using {context.scope}.</p>}
    </>}
  </div>;
}

export function CssRules({css,send}) {
  const [draft,set] = useState(css);
  const [error,show] = useState('');
  return <div className={styles.tools}>
    <p>CSS declarations for this target and state. Remove a line to reset that property.</p>
    <textarea aria-label="CSS declarations" maxLength={4000} spellCheck="false" value={draft}
      placeholder={'color: #6948ef;\nfont-size: 40px;'} onChange={event => set(event.target.value)} />
    {error && <p role="alert">{error}</p>}
    <Button onClick={() => {
      const ok = send('declarations',{value:draft});
      show(ok === true ? '' : ok);
    }}>Apply CSS</Button>
  </div>;
}

export function ThemeVariables({model,send}) {
  const [query,set] = useState('');
  const [kind,pick] = useState('Color');
  const visible = model.variables.filter(f => f.kind === kind && (f.label+' '+f.key).includes(query.trim().toLowerCase()));
  return <div className={styles.tools}>
    <p>Bootstrap variables apply across this page.</p>
    <Select label="Variable type" value={kind} options={[['Color','Colors'],['Font','Fonts'],['CssUnit','Sizes']]} onChange={pick} />
    <input type="search" value={query} onChange={e => set(e.target.value)} maxLength={80} placeholder="Filter variables" aria-label="Filter variables" />
    {visible.map(f => <PropertyField key={f.key} field={f} onChange={value => send('variable',{key:f.key,value})} />)}
    {!visible.length && <p>No matching variables.</p>}
  </div>;
}
