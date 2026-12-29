import { useState } from 'react';
import { useEditor } from '../../../context/EditorContext';
import { Modal } from '../../../components/common/Modal/Modal';
import { Button } from '../../../components/common/Button/Button';
import { Tabs } from '../../../components/common/Tabs/Tabs';
import { Input } from '../../../components/common/Input/Input';
import { Library } from '../../components/Library/Library';
import { validLink } from '../../../utils/validLink';
import styles from './EditDialogs.module.css';

const titles = {
  discard: 'Discard unsaved changes?', insert: 'Insert element', section: 'Add a section', delete: 'Delete element?',
  markup: 'Edit inner HTML', translate: 'Translate text', link: 'Add a link', more: 'Element actions'
};
export function EditDialogs() {
  const { canvas, dialog, setDialog, insert, discard, documents, designer, setDesigner } = useEditor();
  const [position, setPosition] = useState(dialog === 'section' ? 'End' : 'After');
  const [text, setText] = useState(() => ['markup','translate'].includes(dialog) ? canvas.dispatch('html') : '');
  const [error, setError] = useState('');
  const close = () => setDialog(null);
  const node = canvas.inspection;
  function apply() {
    if (dialog === 'delete') canvas.dispatch('delete');
    else if (dialog === 'link') {
      if (!validLink(text)) return setError('Enter a safe URL, email link or page anchor.');
      canvas.dispatch('format', { command: 'createLink', value: text.trim() });
    } else {
      const status = canvas.dispatch('markup', text);
      if (status !== true) return setError(status || 'Select a text element.');
    }
    close();
  }
  function pick(item) {
    if (!insert(item, position.toLowerCase())) setError('That item does not fit here. Try After or End.');
  }
  return <Modal title={titles[dialog]} close={close}>
    {dialog === 'discard' ? <>
      <p>Leaving or reloading this page will discard your unsaved edits.</p>
      <div className={styles.actions}>
        <Button variant="secondary" onClick={close}>Keep editing</Button>
        <div data-danger="true"><Button onClick={discard}>Discard changes</Button></div>
      </div>
    </> : dialog === 'more' ? <div className={styles.choices}>
      {node?.movable && <Button variant="secondary" onClick={()=>setDialog('code')}>Edit element code</Button>}
      <Button variant="secondary" onClick={()=>setDialog('ai')}>AI assistant</Button>
      {node?.editable && <Button variant="secondary" onClick={() => setDialog('markup')}>Edit inner HTML</Button>}
      {node?.editable && <Button variant="secondary" onClick={() => setDialog('translate')}>Translate text</Button>}
      <Button variant="secondary" onClick={() => { setDesigner(!designer); close(); }}>
        {designer ? 'Turn off designer mode' : 'Turn on designer mode'}</Button>
      <Button variant="secondary" onClick={() => {close(); documents.manage('reuse');}}>Save as reusable</Button>
      <Button variant="secondary" onClick={() => setDialog('section')}>Add section at end</Button>
    </div> : dialog === 'insert' || dialog === 'section' ? <>
      {dialog === 'insert' && <Tabs label="Insert position" items={['Before','Inside','After','End'].map(name => ({ name }))}
        selected={position} onChange={name => { setError(''); setPosition(name); }} />}
      {dialog === 'section' && <Button variant="secondary" onClick={() => pick({ type: 'blank' })}>Blank section</Button>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.picker}>
        <Library picker initial={dialog === 'section' ? 'Sections' : 'Components'} onPick={pick} />
      </div>
    </> : <>
      {dialog === 'delete' ? <p>Remove <strong>{node?.name}</strong> and everything inside it? You can undo this change.</p>
        : dialog === 'link' ?
          <Input label="Link URL" name="address" placeholder="https://example.com" value={text}
            onChange={e => setText(e.target.value)} maxLength={2048} />
          : <>
            <p>{dialog === 'translate' ? 'Replace the text with your translation. ' : ''}Use basic HTML formatting and safe links.</p>
            <textarea className={styles.text} value={text} maxLength={32000} aria-label="Inner HTML"
              onChange={e => setText(e.target.value)} />
          </>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.actions}>
        <Button variant="secondary" onClick={close}>Cancel</Button>
        <div data-danger={dialog === 'delete'}><Button onClick={apply}>{dialog === 'delete' ? 'Delete' : 'Apply'}</Button></div>
      </div>
    </>}
  </Modal>;
}
