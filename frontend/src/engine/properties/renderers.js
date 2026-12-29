import { animationData } from '../../services/animations';

// Load each renderer on demand in the host. The sandbox never receives executable scripts.
export function renderers(doc, signal, emit) {
  const active = new Map();
  function stop(node) {
    active.get(node)?.instance?.destroy();
    active.delete(node);
  }
  async function draw(node, state) {
    const current = () => !signal.aborted && active.get(node) === state && node.isConnected;
    try {
      const canvas = node.querySelector('canvas');
      if (!canvas) return;
      if (node.dataset.chart) {
        const { default:Chart, BasicPlatform } = await import('chart.js/auto');
        if (!current()) return;
        const config = JSON.parse(node.dataset.chart);
        config.data.datasets.forEach((set,i) => {
          const color = i ? '#00a889' : '#6948ef';
          set.borderColor = color;
          set.backgroundColor = ['pie','doughnut','polarArea'].includes(config.type) ?
            ['#6948ef','#16ac96','#ee9957','#478bea','#e06a87','#815ebd'] : color + '80';
          set.label ||= 'Series ' + (i+1);
          if (['scatter','bubble'].includes(config.type)) {
            set.data = set.data.map((y,x) => ({x,y,r:5}));
          }
        });
        state.instance = new Chart(canvas.getContext('2d'),{...config, platform:BasicPlatform,
          options:{ responsive:false, animation:false, events:[] }});
      } else {
        const [lib,data] = await Promise.all([import('lottie-web/build/player/lottie_light_canvas.min.js'),
          animationData(node.dataset.path,signal)]);
        if (!current()) return;
        state.instance = lib.default.loadAnimation({animationData:data, renderer:'canvas',
          rendererSettings:{context:canvas.getContext('2d'),clearCanvas:true},
          loop:node.dataset.loop === 'true', autoplay:node.dataset.autoplay === 'true'});
        if (node.dataset.autoplay !== 'true') state.instance.goToAndStop(0,true);
      }
    } catch {
      if (current()) emit('notice','Widget preview unavailable. Check the local asset and settings.');
    }
  }
  signal.addEventListener('abort',() => { for (const node of active.keys()) stop(node); },{once:true});
  return () => {
    for (const node of active.keys()) if (!node.isConnected) stop(node);
    for (const node of doc.querySelectorAll('[data-component-chartjs],[data-component-lottie]')) {
      const key = JSON.stringify(node.dataset);
      if (active.get(node)?.key === key) continue;
      stop(node);
      const state = {key};
      active.set(node,state);
      draw(node,state);
    }
  };
}
