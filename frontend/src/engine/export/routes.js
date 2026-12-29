// React projects have one flat website root. Never include other account folders.
export const pagePath=row=>[row.folder,row.filename||row.id+'.html'].filter(Boolean).join('/');
export function projectRows(current,pages,all,react){
  const selected=[current,...(all?pages.filter(p=>p._id && p.id!==current.id &&
    (!react || (p.folder||'')===(current.folder||''))):[])];
  if(selected.length>60)throw Error('Export up to 60 pages at once.');
  const paths=new Map(),used=new Set();
  const home=selected.find(p=>p.filename==='index.html')||current;
  const rows=selected.map(row=>{
    const source=pagePath(row);
    const file=react?(home===row?'index.html':row.filename):source;
    if(!file||!/^([a-z0-9][a-z0-9_-]{0,79})\.html$/i.test(file.split('/').at(-1))||
      file.split('/').some(p=>/^(con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(p)||/[\\\0]/.test(p)||p==='.'||p==='..'||!p))
      throw Error('Rename '+source+' for a portable archive.');
    if(used.has(file.toLowerCase()))throw Error('Duplicate path '+file+'. Rename one page before exporting.');
    used.add(file.toLowerCase());
    paths.set(source.toLowerCase(),file);
    return {row,file,source};
  });
  if(react)for(const item of rows){
    paths.set(item.source.split('/').at(-1).toLowerCase(),item.file);
    paths.set(item.file.toLowerCase(),item.file);
  }
  return {rows,paths};
}
