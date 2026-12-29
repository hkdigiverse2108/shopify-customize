import { useEffect, useRef, useState } from 'react';
import { Search, WrapText, ListOrdered, WandSparkles } from 'lucide-react';
import CodeMirror from 'codemirror';
import 'codemirror/lib/codemirror.css';
import 'codemirror/mode/xml/xml';
import 'codemirror/mode/javascript/javascript';
import 'codemirror/mode/css/css';
import 'codemirror/mode/htmlmixed/htmlmixed';
import 'codemirror/addon/search/searchcursor';
import 'codemirror/addon/search/search';
import 'codemirror/addon/dialog/dialog';
import 'codemirror/addon/dialog/dialog.css';
import 'codemirror/theme/material-darker.css';
import { IconButton } from '../../../components/common/IconButton/IconButton';
import styles from './CodeEditor.module.css';

export default function CodeEditor({language,initial,focusText,onChange,apply,busy}) {
  const mount=useRef(null),instance=useRef(null),callbacks=useRef({});
  const [wrap,setWrap]=useState(true),[lines,setLines]=useState(true);
  const [message,setMessage]=useState('');
  callbacks.current={apply,onChange};
  useEffect(()=>{
    const editor=CodeMirror(mount.current,{
      value:initial,mode:language==='CSS'?'css':'htmlmixed',theme:'material-darker',
      lineNumbers:true,lineWrapping:true,indentUnit:2,tabSize:2,screenReaderLabel:language+' editor',
      extraKeys:{'Ctrl-S':()=>callbacks.current.apply(),'Cmd-S':()=>callbacks.current.apply(),
        'Ctrl-F':'findPersistent','Cmd-F':'findPersistent','Tab':'insertSoftTab','Shift-Tab':'indentLess'}
    });
    instance.current=editor;
    editor.on('change',()=>callbacks.current.onChange(editor.getValue()));
    const observer=new ResizeObserver(()=>editor.refresh());
    observer.observe(mount.current);
    return ()=>{observer.disconnect();instance.current=null;editor.getWrapperElement().remove();};
  },[]);
  useEffect(()=>{
    const cm=instance.current;
    if(!focusText || cm.getValue()!==initial)return;
    const pos=cm.getValue().indexOf(focusText);
    if(pos<0)return;
    const start=cm.posFromIndex(pos);
    const mark=cm.markText(start,cm.posFromIndex(pos+focusText.length),{className:styles.mark});
    cm.setCursor(start);cm.scrollIntoView(start,45);
    return ()=>mark.clear();
  },[focusText,initial]);
  useEffect(()=>{
    const cm=instance.current;
    cm.setOption('lineNumbers',lines);
    cm.setOption('lineWrapping',wrap);
    cm.setOption('readOnly',busy);
  },[lines,wrap,busy]);
  async function format(){
    try {
      setMessage('');
      const {default:beautify}=await import('js-beautify/js/lib/beautifier.js');
      const cm=instance.current;
      if (!cm) return;
      const text=beautify[language==='CSS'?'css':'html'](cm.getValue(),{indent_size:2,wrap_line_length:100});
      cm.replaceRange(text,{line:0,ch:0},{line:cm.lastLine(),ch:cm.getLine(cm.lastLine()).length});
    } catch {setMessage('Could not format this source.');}
  }
  return <div className={styles.code} onKeyDown={event=>event.stopPropagation()}>
    <div className={styles.tools}>
      <IconButton compact label="Find in source (Ctrl+F)" icon={Search} onClick={()=>instance.current.execCommand('findPersistent')}/>
      <IconButton compact label="Wrap lines" icon={WrapText} aria-pressed={wrap} onClick={()=>setWrap(!wrap)}/>
      <IconButton compact label="Line numbers" icon={ListOrdered} aria-pressed={lines} onClick={()=>setLines(!lines)}/>
      <IconButton compact label="Format source" icon={WandSparkles} disabled={busy} onClick={format}/>
      <span>{message||'Ctrl+S to apply'}</span>
    </div>
    <div className={styles.mount} ref={mount}/>
  </div>;
}
