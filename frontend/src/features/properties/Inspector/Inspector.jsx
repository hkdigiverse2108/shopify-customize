// Modified for BlockNest Local Studio on 29 December 2026.
import { Bindings } from '../../studio/Bindings/Bindings';
import { useMemo, useState } from 'react';
import { ArrowUp, Box, Heading, MousePointerClick, Play, ExternalLink } from 'lucide-react';
import { Accordion } from '../../../components/common/Accordion/Accordion';
import { IconButton } from '../../../components/common/IconButton/IconButton';
import { Button } from '../../../components/common/Button/Button';
import { Modal } from '../../../components/common/Modal/Modal';
import { Tabs } from '../../../components/common/Tabs/Tabs';
import { useEditor } from '../../../context/EditorContext';
import { CollectionEditor } from '../CollectionEditor/CollectionEditor';
import { PropertyField } from '../PropertyField/PropertyField';
import { StyleTools, ThemeVariables, CssRules } from '../StyleTools/StyleTools';
import { EmbedLookup } from '../EmbedLookup/EmbedLookup';
import styles from './Inspector.module.css';

const tabs = ['Style', 'Content', 'Advanced'].map(name => ({ name }));
const defaults = {scope:'element',state:'normal',width:0};
const wide = ['Text','Textarea','Font','RadioButton','Image','Video','Link','Range','Tags','HtmlListSelect'];
const order = ['Typography','Appearance','Layout','Size','Margin','Padding','Border','Border radius','Background Image'];
const titles = {'Size':'Dimensions','Background Image':'Background image','Html Page':'Page details'};

export function Inspector() {
  const { canvas, openMedia, propertyTab, setPropertyTab, inspect } = useEditor();
  const node = canvas.inspection;
  const [chosen,setChosen] = useState({});
  const [view,setView] = useState('Design');
  const [remote,setRemote] = useState(false);
  const attr = node?.attrs.find(([name]) => name === 'class')?.[1];
  const context = chosen.id === node?.id && (!chosen.scope?.startsWith('.') || attr?.split(' ').includes(chosen.scope.slice(1))) ? chosen : defaults;
  const setContext = next => setChosen({...next,id:node.id});
  const model = useMemo(() => node && canvas.dispatch('properties',{id:node.id,context,variables:view === 'Theme'}),
    [canvas.dispatch,node,context,view,canvas.history]);
  const send = (type,data) => canvas.dispatch(type,{...data,id:node.id,context});
  if (!node || !model || model.error) return <div className={styles.empty}><MousePointerClick />{model?.error || 'Select an element on the page.'}</div>;
  const parent = node.path.at(-2);
  const Icon = /^h[1-6]$/.test(node.tag) ? Heading : Box;
  const style = propertyTab === 'Style';
  const content = propertyTab === 'Content';
  const fields = model.fields.filter(field => field.tab === propertyTab.toLowerCase());
  const groups = [...new Set(fields.map(f => f.group))];
  if (style) groups.sort((a,b) => order.indexOf(a) - order.indexOf(b));
  const external = model.provider || ['widgets/twitter','widgets/googlemaps','widgets/openstreetmap','widgets/embed-video','html/iframe'].includes(model.component);
  return <div className={styles.inspector}>
    <div className={styles.sticky}>
      <div className={styles.tag}>
        <div><Icon size={18} /></div>
        <strong>{model.provider ? model.provider + ' embed' : node.name}</strong><code>{node.tag}</code>
        {parent && <IconButton compact label="Inspect parent" icon={ArrowUp} onClick={() => inspect(parent.id)} />}
      </div>
      <div className={styles.tabs}>
        <Tabs items={tabs} label="Inspector tabs" selected={propertyTab} onChange={setPropertyTab} />
      </div>
    </div>
    <div role="tabpanel" aria-label={propertyTab} key={node.id+propertyTab}>
      {node.attrs.some(([k])=>['data-store','data-custom'].includes(k))&&<Bindings node={node} key={node.id}/>}
      {!node.visible && <p className={styles.note}>Hidden at this width. Use View options to reveal hidden elements.</p>}
      {style && <StyleTools {...{view,setView,context,model,setContext}} />}
      {style && view === 'Rules' && <CssRules key={model.css + JSON.stringify(context)} css={model.css} send={send} />}
      {style && view === 'Theme' && <ThemeVariables {...{model,send}} />}
      {(!style || view === 'Design') && groups.map((group,i) => {
        const items = fields.filter(f => f.group === group);
        if (style && group === 'Typography') items.sort((a,b) => Number(b.key === 'font-family') - Number(a.key === 'font-family'));
        return <Accordion key={group} label={titles[group] || group}
          initial={style ? ['Typography','Appearance','Layout'].includes(group) : i < 3}>
          <div className={styles.fields}>
            {items.map(f => <PropertyField key={f.id} field={f} classes={model.classes} component={model.component}
              wide={wide.includes(f.kind) || items.length === 1 || f.kind === 'Color' || f.label.length > 19}
              onChange={(value,credit) => send('property',{field:f.id,value,credit})} />)}
            {group === 'Animate on scroll' && <Button variant="secondary" onClick={() => {
              const result = send('animate');
              if (result !== true) canvas.dispatch('notice',result);
            }}><Play size={14}/>Replay animation</Button>}
          </div>
        </Accordion>;
      })}
      {content && model.component==='elements/gallery' && <Button variant="secondary" onClick={()=>openMedia(urls=>send('gallery',{urls}),true)}>Add from media</Button>}
      {content && model.list && <CollectionEditor list={model.list} send={send} />}
      {content && external && <div className={styles.note}>
        {model.resource && (model.provider||model.component==='widgets/twitter') &&
          <EmbedLookup key={model.resource} provider={model.provider||'twitter'} url={model.resource}/>}
        {model.previewUrl ? <Button variant="secondary" onClick={() => setRemote(true)}><ExternalLink size={14}/>Load external preview</Button> :
          <span>External content is inactive on the canvas. Configure the source above.</span>}
        {remote && model.previewUrl && <Modal title="External preview" close={() => setRemote(false)}>
          <iframe title="Provider preview" className={styles.embed} src={model.previewUrl}
            sandbox="allow-scripts allow-presentation" referrerPolicy="no-referrer" />
          <p>If the provider blocks playback or is offline, the stored source stays unchanged.</p>
        </Modal>}
      </div>}
      {content && node.text && <Accordion label="Text preview" initial={false}><p className={styles.note}>{node.text}</p></Accordion>}
      {!content && !style && <Accordion label="Attributes" initial={false}><dl className={styles.attributes}>
        {node.attrs.map(([name,value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      </dl></Accordion>}
    </div>
  </div>;
}
