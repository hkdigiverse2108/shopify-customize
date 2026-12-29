import { useEffect, useState } from 'react';

// The unapplied source buffer has a separate lifetime from canvas history.
export function useDraft(pageId,preview) {
  const [tray,show]=useState(false);
  const [draft,setDraft]=useState(false);
  function setTray(value){
    if(!value && draft && !confirm('Discard unapplied source changes?'))return;
    if(!value)setDraft(false);
    show(value);
  }
  useEffect(()=>{show(false);setDraft(false);},[pageId,preview]);
  useEffect(()=>{
    if(!draft)return;
    const warn=event=>{event.preventDefault();event.returnValue=true;};
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[draft]);
  return {tray,setTray,draft,setDraft};
}
