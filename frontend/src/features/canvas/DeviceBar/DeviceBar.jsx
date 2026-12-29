import { Monitor, Laptop, Tablet, Smartphone, GalleryHorizontal, Expand } from 'lucide-react';
import { IconButton } from '../../../components/common/IconButton/IconButton';
import { Popover } from '../../../components/common/Popover/Popover';
import { useEditor } from '../../../context/EditorContext';
import { devices } from '../devices';
import styles from './DeviceBar.module.css';

const icons = [Monitor, Laptop, GalleryHorizontal, Tablet, Smartphone];
const title = item => item.name + ' · ' + item.width + ' px';

export function DeviceBar() {
  const { device, chooseDevice } = useEditor();
  return <>
    <div className={styles.devices} role="group" aria-label="Canvas size">
      {devices.map((item, i) => <IconButton key={item.size} compact label={title(item)}
        icon={icons[i]} aria-pressed={device === item} onClick={() => chooseDevice(item)} />)}
    </div>
    <div className={styles.mobile}>
      <Popover trigger={props =>
        <IconButton compact icon={icons[devices.indexOf(device)] || Expand} label="Choose viewport" {...props} />}>
        {devices.map((item, i) => {
          const Icon = icons[i];
          return <button key={item.size} aria-pressed={device === item} onClick={() => chooseDevice(item)}>
            <Icon size={16} />{item.name}<small>{item.width} px</small>
          </button>;
        })}
        <button onClick={() => chooseDevice(null)}><Expand size={16} />Fluid width</button>
      </Popover>
    </div>
  </>;
}
