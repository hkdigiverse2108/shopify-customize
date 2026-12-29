export function folderTree(paths) {
  const root={children:new Map(),path:''};
  for (const path of paths.filter(Boolean)) {
    let parent=root;
    for (const name of path.split('/')) {
      if (!parent.children.has(name)) parent.children.set(name,{children:new Map(),path:[parent.path,name].filter(Boolean).join('/')});
      parent=parent.children.get(name);
    }
  }
  return root;
}

export function validFolder(folder) {
  return !folder || (folder.length<=200 && folder.split('/').length<=6 && folder.split('/').every(
    s=>/^[\p{L}\p{N}_-][\p{L}\p{N} _-]{0,47}$/u.test(s) && s.trim()===s));
}
export function validName(value) {
  return value.trim() && value.trim().length<=100 && !/[<>\\/\x00-\x1f]/.test(value);
}
