import { Suspense, lazy } from 'react';
import { SessionDialog } from '../../auth/SessionDialog/SessionDialog';
import { MediaGallery } from '../../media/MediaGallery/MediaGallery';
import { DocumentDialog } from '../../pages/DocumentDialog/DocumentDialog';
import { EditDialogs } from '../EditDialogs/EditDialogs';
import { EditorContext } from '../../../context/EditorContext';
import { useEditorState } from '../../../hooks/useEditor';
import { TopBar } from '../../../components/layout/TopBar/TopBar';
import { LeftPanel } from '../../../components/layout/LeftPanel/LeftPanel';
import { RightPanel } from '../../../components/layout/RightPanel/RightPanel';
import { SidePanel } from '../../../components/layout/SidePanel/SidePanel';
import { BottomPanel } from '../../../components/layout/BottomPanel/BottomPanel';
import { Toast } from '../../../components/common/Toast/Toast';
import { SourceTray } from '../../code-editor/SourceTray/SourceTray';
import { Navigator } from '../Navigator/Navigator';
import { Canvas } from '../Canvas/Canvas';
import styles from './Editor.module.css';

const Assistant=lazy(()=>import('../../ai-assistant/Assistant/Assistant'));
const ElementCode=lazy(()=>import('../../code-editor/ElementCode/ElementCode'));
const ExportDialog=lazy(()=>import('../../code-editor/ExportDialog/ExportDialog'));
const tools={ai:Assistant,code:ElementCode,export:ExportDialog};

export default function Editor({ pageId, preview, routeGuard, user }) {
  const state = useEditorState(pageId, preview, routeGuard,user.id);
  const Tool=tools[state.dialog];
  return <EditorContext.Provider value={state}>
    <div className={styles.editor}>
      <TopBar />
      <div className={styles.body}>
        {!preview && <SidePanel side="left"><LeftPanel /></SidePanel>}
        <Canvas />
        {!preview && <SidePanel side="right"><RightPanel /></SidePanel>}
      </div>
      {!preview && state.tray && <SourceTray key={pageId} />}
      <BottomPanel />
      {!preview && state.layout.floating && <Navigator floating />}
      {Tool?<Suspense fallback={<span role="status">Opening tool…</span>}><Tool close={()=>state.setDialog(null)}/></Suspense>:
        state.dialog && <EditDialogs key={state.dialog} />}
      {state.documents.task && <DocumentDialog key={state.documents.task.action}/>}
      {state.media && <MediaGallery/>}
      {state.expired && <SessionDialog user={user} close={()=>state.setExpired(false)}/>}
      <Toast toast={state.toast} onChange={state.setToast} />
    </div>
  </EditorContext.Provider>;
}
