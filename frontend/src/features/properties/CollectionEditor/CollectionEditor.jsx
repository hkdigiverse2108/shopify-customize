import { useState } from 'react';
import { ArrowUp, ArrowDown, Trash2, Plus, Check } from 'lucide-react';
import { Select } from '../../../components/common/Select/Select';
import { IconButton } from '../../../components/common/IconButton/IconButton';
import { Accordion } from '../../../components/common/Accordion/Accordion';
import { Modal } from '../../../components/common/Modal/Modal';
import { Button } from '../../../components/common/Button/Button';
import { ValueInput } from '../../../components/common/ValueInput/ValueInput';
import styles from './CollectionEditor.module.css';

const widths = [['','Inherit'],['equal','Equal'],['auto','Auto'],...Array.from({length:12},(_,i) => [String(i+1),String(i+1)])];
const labels = {text:'Text',value:'Value',href:'URL',src:'Image URL'};

export function CollectionEditor({list,send}) {
  const [remove,setRemove] = useState(null);
  const [error,setError] = useState('');
  const {name,items,single} = list;
  function edit(index,action,value,field) {
    const response = send('collection',{index,action,value,field});
    setError(response === true ? '' : response);
    setRemove(null);
  }
  return <Accordion label={single ? 'Grid widths' : name + 's'} count={items.length}>
    <div className={styles.items}>
      {items.map((item,i) => <details key={i} open={i === 0} className={styles.item}>
        <summary>{name} {i+1} {item.active && ' · Active'} {item.title && ' · ' + item.title.slice(0,17)}</summary>
        <div className={styles.body}>
          {Object.keys(labels).filter(field => field in item).map(field =>
            <label key={field}>{labels[field]}<ValueInput label={name+' '+(i+1)+' '+labels[field]} value={item[field]}
              onChange={value => edit(i,field,value)} /></label>)}
          {item.grid && <div className={styles.grid}>
            {Object.entries(item.grid).map(([key,value]) => <label key={key}>{key.toUpperCase()}
              <Select label={'Column '+(i+1)+' '+key} value={value} options={widths} onChange={v => edit(i,'grid',v,key)} /></label>)}
          </div>}
          {!single && <div className={styles.row}>
            {['Option','Tab','Panel','Slide'].includes(name) && <IconButton compact label={'Activate '+name+' '+(i+1)}
              icon={Check} aria-pressed={item.active || item.selected} onClick={() => edit(i,'activate')} />}
            <IconButton compact label={'Move '+name+' '+(i+1)+' up'} icon={ArrowUp} disabled={!i} onClick={() => edit(i,'up')} />
            <IconButton compact label={'Move '+name+' '+(i+1)+' down'} icon={ArrowDown} disabled={i === items.length-1} onClick={() => edit(i,'down')} />
            <IconButton compact label={'Remove '+name+' '+(i+1)} icon={Trash2} onClick={() => setRemove(i)} />
          </div>}
        </div>
      </details>)}
      {error && <p role="alert">{error}</p>}
      {!single && <Button variant="secondary" onClick={() => edit(0,'add')}><Plus size={14}/>Add {name.toLowerCase()}</Button>}
    </div>
    {remove !== null && <Modal title={'Remove '+name.toLowerCase()+'?'} close={() => setRemove(null)}>
      <p>Remove {name.toLowerCase()} {remove+1} and its contents?</p>
      <div className={styles.confirm}>
        <Button variant="secondary" onClick={() => setRemove(null)}>Cancel</Button>
        <Button onClick={() => edit(remove,'remove')}>Remove</Button>
      </div>
    </Modal>}
  </Accordion>;
}
