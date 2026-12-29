import { useEffect, useState } from 'react';

const query = '(max-width: 1030px)';

export function useLayout() {
  const [small, setSmall] = useState(() => matchMedia(query).matches);
  const [left, setLeft] = useState(true);
  const [right, setRight] = useState(true);
  const [tab, setTab] = useState('Pages');
  const [drawer, setDrawer] = useState('');
  const [floating, setFloating] = useState(false);
  const [leftWidth, setLeftWidth] = useState(254);
  const [rightWidth, setRightWidth] = useState(308);
  useEffect(() => {
    const media = matchMedia(query);
    const resize = () => {
      setDrawer('');
      setSmall(media.matches);
      if (media.matches) setFloating(false);
    };
    media.addEventListener('change', resize);
    return () => media.removeEventListener('change', resize);
  }, []);
  function chooseTab(value) {
    if (value === 'Layers') setFloating(false);
    setTab(value);
    if (small) setDrawer('left');
    else setLeft(true);
  }
  function toggle(side) {
    if (small) return setDrawer(previous => previous === side ? '' : side);
    if (side === 'left') setLeft(value => !value);
    else {
      if (right && left) setTab('Inspect');
      if (!right && tab === 'Inspect') setTab('Pages');
      setRight(!right);
    }
  }
  function navigator() {
    if (small) {
      if (drawer === 'left' && tab === 'Layers') setDrawer('');
      else chooseTab('Layers');
    } else {
      if (tab === 'Layers' && left) setTab('Pages');
      setFloating(value => !value);
    }
  }
  return {
    small, left, right, drawer, setDrawer, tab, chooseTab, toggle, floating,
    setFloating, navigator, leftWidth, setLeftWidth, rightWidth, setRightWidth
  };
}
