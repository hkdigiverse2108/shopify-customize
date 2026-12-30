// Modified for BlockNest GitHub Studio on 30 December 2026.
import { canEdit } from './matching';
import { contents } from './undo';
import { validLink } from '../utils/validLink';

const toggles = ['bold', 'italic', 'underline', 'strikeThrough'];
const align = ['justifyLeft', 'justifyCenter', 'justifyRight', 'justifyFull'];
const fonts = ['Arial','Georgia','Verdana','Courier New','Inter'];
const colors = ['foreColor','hiliteColor'];

export function inlineEditor({ doc, signal, emit, commit, update }) {
  let active, savedRange, undo, initial;
  const selection = () => doc.getSelection();
  function remember() {
    const sel = selection();
    if (!active || !sel.rangeCount || !active.contains(sel.anchorNode) || !active.contains(sel.focusNode)) return;
    savedRange = sel.getRangeAt(0).cloneRange();
    emit('format', toggles.filter(key => doc.queryCommandState(key)));
  }
  function start(node) {
    if (!canEdit(node) || active === node) return false;
    finish();
    active = node;
    initial = node.outerHTML;
    undo = contents(node);
    // Keep prior child identities for older operations in the undo stack.
    node.replaceChildren(...Array.from(node.childNodes, child => child.cloneNode(true)));
    node.contentEditable = 'true';
    node.focus({ preventScroll: true });
    selection().selectAllChildren(node);
    remember();
    emit('editing', true);
    return true;
  }
  function finish(cancel = false) {
    if (!active) return;
    const node = active;
    node.removeAttribute('contenteditable');
    active = null;
    savedRange = null;
    selection()?.removeAllRanges();
    emit('inlineSource', '');
    emit('editing', false);
    if (cancel || initial === node.outerHTML) {
      undo();
      update(node);
    } else {
      commit('Edit text', node, node, undo, contents(node));
    }
  }
  function format({ command, value }) {
    if (!active || !savedRange) return;
    if (command === 'createLink' && (!validLink(value) || savedRange.collapsed)) {
      emit('notice', 'Select text and enter a valid link, such as https://example.com.');
      return;
    }
    if (!(toggles.includes(command) || align.includes(command) ||
        (command === 'fontName' && fonts.includes(value)) ||
        (command === 'fontSize' && /^[1-7]$/.test(value)) ||
        (colors.includes(command) && /^#[a-f0-9]{6}$/i.test(value)) ||
        command === 'createLink' || command === 'unlink')) return;
    const range = savedRange.cloneRange();
    active.focus({ preventScroll: true });
    selection().removeAllRanges();
    selection().addRange(range);
    doc.execCommand('styleWithCSS', false, true);
    doc.execCommand(command, false, value || null);
    remember();
  }
  doc.addEventListener('selectionchange', remember, { signal });
  doc.addEventListener('paste', event => {
    event.preventDefault();
    if (!active || !active.contains(event.target)) return;
    const text = event.clipboardData?.getData('text/plain') || '';
    if (text.length + active.textContent.length > 32000) return emit('notice', 'Paste a shorter passage.');
    doc.execCommand('insertText', false, text);
  }, { signal });
  doc.addEventListener('input', () => {
    if (active) emit('inlineSource', active.outerHTML);
  }, { signal });
  doc.addEventListener('beforeinput', event => {
    if (!active || !active.contains(event.target) || event.inputType === 'insertFromDrop') event.preventDefault();
    else if (event.data && active.textContent.length + event.data.length > 32000) event.preventDefault();
  }, { signal });
  function key(event) {
    if (!active || event.isComposing) return false;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      finish();
      return false;
    }
    if (event.key === 'Escape') { event.preventDefault(); finish(true); }
    else if (event.key === 'Enter') {
      event.preventDefault();
      doc.execCommand('insertLineBreak', false);
    }
    // Native typing undo/redo stays scoped to the active text editor.
    return true;
  }
  return { start, finish, key, format, get active() { return active; } };
}
