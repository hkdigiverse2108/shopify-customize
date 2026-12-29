import { AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Check, Italic, Link, Strikethrough, Underline, Unlink, X } from 'lucide-react';
import { IconButton } from '../../../components/common/IconButton/IconButton';
import { useEditor } from '../../../context/EditorContext';
import styles from './RichText.module.css';

const commands = [
  ['bold','Bold', Bold], ['italic','Italic',Italic], ['underline','Underline',Underline],
  ['strikeThrough','Strikethrough', Strikethrough], ['createLink','Insert link',Link], ['unlink','Remove link',Unlink],
  ['justifyLeft','Align left',AlignLeft], ['justifyCenter','Center text',AlignCenter],
  ['justifyRight','Align right',AlignRight], ['justifyFull','Justify',AlignJustify]
];

export function RichText() {
  const { canvas, setDialog } = useEditor();
  const format = (command, value) => canvas.dispatch('format', { command, value });
  return <div className={styles.format} onMouseDown={event => {
    if (event.target.closest('button')) event.preventDefault();
  }}>
    <IconButton compact icon={Check} label="Finish editing" onClick={() => canvas.dispatch('finish')} />
    <IconButton compact icon={X} label="Cancel text edits" onClick={() => canvas.dispatch('finish', true)} />
    {commands.map(([key, label, Icon]) =>
      <IconButton key={key} compact icon={Icon} label={label} aria-pressed={canvas.format?.includes(key)}
        onClick={() => key === 'createLink' ? setDialog('link') : format(key)} />)}
    <label title="Text color">A<input type="color" aria-label="Text color" defaultValue="#6948ef" onChange={e => format('foreColor', e.target.value)} /></label>
    <label title="Highlight color">A<input type="color" aria-label="Highlight color" defaultValue="#ffe187" onChange={e => format('hiliteColor', e.target.value)} /></label>
    <select aria-label="Typeface" defaultValue="" onChange={e => format('fontName', e.target.value)}>
      <option value="" disabled>Font</option>
      {['Arial','Georgia','Verdana','Courier New','Inter'].map(name => <option key={name}>{name}</option>)}
    </select>
    <select aria-label="Text size" defaultValue="" onChange={e => format('fontSize', e.target.value)}>
      <option value="" disabled>Size</option>
      {[1,2,3,4,5,6,7].map(size => <option key={size}>{size}</option>)}
    </select>
  </div>;
}
