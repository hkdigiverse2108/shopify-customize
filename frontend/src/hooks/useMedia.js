import { useEffect, useState } from 'react';
import { validFolder } from '../utils/folders';

function currentPath() {
  const path=new URLSearchParams(location.hash.split('?')[1]).get('media');
  return path!==null && validFolder(path)?path:null;
}
export function useMedia(pageId,preview) {
  const [media,setMedia]=useState(()=>currentPath()!==null && !preview ? {folder:currentPath()}:null);
  useEffect(()=>{
    const path=currentPath();
    setMedia(path!==null && !preview?{folder:path}:null);
  },[pageId,preview]);
  function change(value) {
    const hash=location.hash.split('?')[0];
    history.replaceState({},'',hash+(value?'?media='+encodeURIComponent(value.folder):''));
    setMedia(value);
  }
  return {media,openMedia:(pick,multiple=false)=>change({pick,multiple,folder:''}),
    browseMedia:folder=>change({...media,folder}),closeMedia:()=>change(null)};
}
