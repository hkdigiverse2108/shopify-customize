// BlockNest standalone page runtime. Only the bundled local libraries are used.
(() => {
  'use strict';
  const widths={sm:576,md:768,lg:992,xl:1200,xxl:1400};
  function options(node) {
  const d = node.dataset;
  const config = {
    slidesPerView:+d.slidesPerView || 1, spaceBetween:+d.spaceBetween || 0,
    initialSlide:Math.max(0,(+d.activeSlide || 1)-1), speed:d.speed ? +d.speed : 300,
    direction:d.direction || 'horizontal', effect:d.effect || 'slide',
    breakpoints:{}, breakpointsBase:'container',
    creativeEffect:{prev:{translate:['-100%',0,0]}, next:{translate:['100%',0,0]}},
    navigation:{prevEl:node.querySelector('.swiper-button-prev'), nextEl:node.querySelector('.swiper-button-next')}
  };
  for (const key of ['autoHeight','centeredSlides','centerInsufficientSlides','loop','mousewheel','rewind','simulateTouch']) {
    if (d[key] !== undefined) config[key] = d[key] === 'true';
  }
  if (d.autoplay === 'true' && !node.ownerDocument.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    config.autoplay = {delay:Math.max(100,+d.delay || 3000),disableOnInteraction:false};
  }
  if (d.pagination !== 'false') config.pagination = {el:node.querySelector('.swiper-pagination'),clickable:true};
  if (d.scrollbar === 'true') {
    const bar = node.ownerDocument.createElement('div');
    bar.className = 'swiper-scrollbar';
    node.append(bar);
    config.scrollbar = {el:bar,draggable:true};
  }
  for (const [name,size] of Object.entries(widths)) {
    const count = d[name + 'View'], space = d[name + 'Space'];
    if (count || space) config.breakpoints[size] = {
      slidesPerView:+count || config.slidesPerView, spaceBetween:space ? +space : config.spaceBetween
    };
  }
  return config;
}


  const orbit={"v":"5.10.0","w":180,"h":180,"fr":30,"ip":0,"op":90,"assets":[],"layers":[{"ty":4,"ind":1,"nm":"Orbit","ip":0,"op":90,"st":0,"sr":1,"ks":{"o":{"a":0,"k":100},"s":{"a":0,"k":[100,100,100]},"p":{"a":0,"k":[90,90,0]},"a":{"a":0,"k":[0,0,0]},"r":{"a":1,"k":[{"t":0,"s":[0],"e":[360],"i":{"x":[0.67],"y":[0.67]},"o":{"x":[0.33],"y":[0.33]}},{"t":90,"s":[360]}]}},"shapes":[{"ty":"el","p":{"a":0,"k":[0,-52]},"s":{"a":0,"k":[34,34]},"d":1},{"ty":"el","p":{"a":0,"k":[0,0]},"s":{"a":0,"k":[54,54]},"d":1},{"ty":"fl","c":{"a":0,"k":[0.4,0.27,0.93,1]},"o":{"a":0,"k":100},"r":1}]}]};
  if (window.Swiper) for(const el of document.querySelectorAll('.swiper[data-slides-per-view]')){
    new window.Swiper(el,options(el));
  }
  if(window.Chart) for (const node of document.querySelectorAll('[data-component-chartjs][data-chart]')){
    try {
      const config=JSON.parse(node.dataset.chart);
      config.data.datasets.forEach((set,i)=>{
        const color=i?'#00a889':'#6948ef';
        set.borderColor=color;
        set.backgroundColor=['pie','doughnut','polarArea'].includes(config.type)?
          ['#6948ef','#16ac96','#ee9957','#478bea','#e06a87','#815ebd']:color+'80';
        set.label||='Series '+(i+1);
        if(['scatter','bubble'].includes(config.type)) set.data=set.data.map((y,x)=>({x,y,r:5}));
      });
      new window.Chart(node.querySelector('canvas'),{...config,options:{responsive:false,animation:false}});
    } catch {node.setAttribute('aria-label','Chart unavailable');}
  }
  if (window.lottie) for (const el of document.querySelectorAll('[data-component-lottie]')){
    const canvas=el.querySelector('canvas');
    if(!canvas)continue;
    const player=window.lottie.loadAnimation({renderer:'canvas',animationData:structuredClone(orbit),
      rendererSettings:{context:canvas.getContext('2d'),clearCanvas:true},
      loop:el.dataset.loop==='true',autoplay:el.dataset.autoplay==='true'});
    if(el.dataset.autoplay!=='true')player.goToAndStop(0,true);
  }
  if(window.AOS) window.AOS.init({disable:matchMedia('(prefers-reduced-motion: reduce)').matches});
})();
