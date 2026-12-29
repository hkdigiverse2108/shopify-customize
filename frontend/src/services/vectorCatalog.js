import initial from '../features/properties/data/vectors.json';

// The small built-in set stays usable if the larger catalog cannot load.
let paths = Object.fromEntries(Object.entries(initial.entries).map(([name,shapes]) => [name,shapes.map(d => [d])]));
let pending;
export const vectorPaths = name => paths[name];
export const vectorNames = () => Object.keys(paths);

export function loadVectors() {
  if (!pending) pending = fetch('/catalog/vectors.json',{credentials:'omit',redirect:'error'})
    .then(response => {
      if (!response.ok) throw new Error('Could not load icons');
      return response.json();
    }).then(({entries}) => {
      if (!entries || !Array.isArray(entries.bell)) throw new Error('Invalid icon data');
      paths = {...paths,...entries};
      return vectorNames();
    }).catch(error => { pending = null; throw error; });
  return pending;
}
