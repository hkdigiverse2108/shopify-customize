import { Globe2 } from 'lucide-react';
import { Input } from '../../../components/common/Input/Input';
import styles from './PublishSettings.module.css';

export function PublishSettings({value,onChange,busy}){
  const update=key=>event=>onChange({...value,[key]:event.target.value});
  return <fieldset className={styles.panel} disabled={busy}>
    <legend><Globe2 size={16}/> Publishing settings</legend>
    <div className={styles.fields}>
      <Input name="site" type="url" label="Website URL (optional)" placeholder="https://example.com"
        maxLength={255} value={value.site} onChange={update('site')}
        hint="Adds a sitemap, canonical URLs and structured data. Use your live domain."/>
      <Input name="pixel" label="Meta Pixel ID (optional)" placeholder="Off by default"
        inputMode="numeric" maxLength={25} autoComplete="off" value={value.pixel} onChange={update('pixel')}
        hint="PageView runs only after a visitor allows marketing cookies. Use your own numeric ID."/>
    </div>
    <details>
      <summary>Customize this page’s search preview</summary>
      <Input name="searchTitle" label="Page title" maxLength={160} value={value.title} onChange={update('title')}
        placeholder="Use saved title or main heading"/>
      <Input name="searchDescription" label="Meta description" maxLength={400} value={value.description}
        onChange={update('description')} placeholder="Use saved description or a page excerpt"/>
    </details>
    <p>These options apply only to this download. Save permanent titles and descriptions in Page settings → Content.</p>
  </fieldset>;
}
