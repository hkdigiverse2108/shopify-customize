import { Files, Layers, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import { Tabs } from '../../common/Tabs/Tabs';
import { useEditor } from '../../../context/EditorContext';
import { PageList } from '../../../features/pages/PageList/PageList';
import { Library } from '../../../features/components/Library/Library';
import { Inspector } from '../../../features/properties/Inspector/Inspector';
import { Navigator } from '../../../features/canvas/Navigator/Navigator';
import styles from './LeftPanel.module.css';

export function LeftPanel() {
  const { layout } = useEditor();
  const tabs = [{ name: 'Pages', icon: Files }, { name: 'Layers', icon: Layers }, { name: 'Library', icon: LayoutGrid }];
  if (!layout.right) tabs.push({ name: 'Inspect', icon: SlidersHorizontal });
  return <>
    <Tabs selected={layout.tab} items={tabs} onChange={layout.chooseTab} label="Sidebar" stacked />
    <div className={styles.content} role="tabpanel" aria-label={layout.tab}>
      {layout.tab === 'Pages' && <PageList />}
      {layout.tab === 'Layers' && <Navigator />}
      {layout.tab === 'Library' && <Library />}
      {layout.tab === 'Inspect' && <Inspector />}
    </div>
  </>;
}
