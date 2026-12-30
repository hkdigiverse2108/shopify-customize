// Modified for BlockNest Local Studio on 29 December 2026.
import { useCallback, useMemo, useEffect, useRef, useState } from 'react';
import templates from '../features/pages/pages.json';
import { fromStarter, validateSize } from '../services/content';

export function useDocuments(api,canvas,editing,pageId,openPage,notify) {
  const [data,setData]=useState({pages:[],blocks:[],folders:[],loading:true});
  const [task,setTask]=useState(null);
  const [saving,setSaving]=useState(false);
  const pending=useRef(false);
  const sequence=useRef(0);
  const activePage=useRef(pageId);
  activePage.current=pageId;
  const refresh=useCallback(async()=>{
    const key=++sequence.current;
    try {
      const result=await api('library');
      if (key===sequence.current) setData(result);
    } catch (error) {
      if (key===sequence.current) setData(prev=>({...prev,error:error.message,loading:false}));
    }
  },[api]);
  useEffect(()=>{refresh();return ()=>{sequence.current++;};},[refresh]);
  useEffect(()=>{setTask(null);},[pageId]);
  const pages=useMemo(()=>[...data.pages.map(row=>({...row,id:row._id,title:row.name})),...templates],[data.pages]);
  const page=pages.find(item=>item.id===pageId);
  const record=canvas.record;
  const manage=(action,item)=>setTask({action,item});
  const close=()=>{if(!pending.current)setTask(null);};
  async function perform(fn) {
    if (pending.current) return;
    pending.current=true;
    setSaving(true);
    try {
      await fn();
      if (activePage.current===pageId) setTask(null);
      await refresh();
    } catch (error) {
      const message=Object.values(error.fields||{})[0]||error.message;
      if (activePage.current===pageId) {
        if (task) setTask(t=>t && {...t,error:message});
        else notify(message,true);
      }
    } finally {pending.current=false;setSaving(false);}
  }
  function save(copy) {
    if (!copy && !record) return manage('saveAs');
    return perform(async()=>{
      const snap=canvas.dispatch('capture');
      validateSize(snap?.html);
      const {revision,design}=snap;
      const body={design};
      const row=copy ? await api('pages','POST',{...body,...copy,template:'custom'}) :
        await api('pages/'+record._id,'PUT',{...body,revision:record.revision});
      if (activePage.current!==pageId) return;
      canvas.dispatch('checkpoint',revision);
      canvas.adopt(row);
      if (copy) editing.allowPage(row._id);
      notify('Saved '+row.filename+'.');
    });
  }
  function saveMessage() {
    if (canvas.phase!=='ready' || saving) return;
    if (!editing.dirty) return notify(record?'All changes are saved.':'This template has no changes to save.');
    return save();
  }
  function submit(values) {
    const {action,item}=task;
    if (action==='saveAs') return save(values);
    return perform(async()=>{
      let next, target;
      if (action==='new') {
        const {template,...meta}=values;
        const body=await fromStarter(api,template,meta.name);
        validateSize(body.html);
        next=await api('pages','POST',{...meta,...body});
        target=next._id;
      } else if (action==='folder') {
        await api('folders','POST',{area:'pages',...values});
      } else if (action==='reuse') {
        const snap=canvas.dispatch('captureBlock');
        validateSize(snap?.html,true);
        await api('blocks','POST',{...snap,...values});
      } else {
        const endpoint=(item.kind?'blocks/':'pages/')+item._id;
        const body={...values,revision:item.revision};
        if (action==='delete') {
          await api(endpoint,'DELETE',body);
          if (pageId===item._id && activePage.current===pageId) editing.allowPage('index');
        } else if (action==='duplicate') {
          next=await api(endpoint+'/duplicate','POST',body);
          target=next._id;
        } else {
          next=await api(endpoint,'PATCH',body);
          if (!item.kind && next._id===pageId && activePage.current===pageId && record?.revision===item.revision) canvas.adopt(next);
        }
      }
      if (activePage.current!==pageId) return;
      if (target) openPage(target,false);
      notify(({new:'Page created.',rename:'Changes saved.',delete:'Item deleted.',duplicate:'Copy created.',folder:'Folder created.',reuse:'Saved to Reusable.'})[action]);
    });
  }
  return {api,refresh,...data,pages,page,task,manage,close,submit,saving,save,saveMessage};
}
