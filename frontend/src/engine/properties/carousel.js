// Keep slide settings in HTML. Only the editable canvas uses the static layout.
const widths = {sm:576,md:768,lg:992,xl:1200,xxl:1400};
export function setSlide(node, index) {
  const slides = [...node.querySelectorAll(':scope > .swiper-wrapper > .swiper-slide')];
  if (!slides.length) { delete node.dataset.activeSlide; return; }
  node.dataset.activeSlide = String(index + 1);
  slides.forEach((el,i) => el.classList.toggle('swiper-slide-active', i === index));
}

export function slideLayout(node, key, value) {
  let name;
  if (key === 'slidesPerView') name = 'view';
  if (key === 'spaceBetween') name = 'space';
  if (key.includes('.')) name = key.replace('.','-');
  if (name) node.style.setProperty('--slide-' + name, value && value + (name.endsWith('space') ? 'px' : ''));
}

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

// Use disposable copies. Swiper adds classes, rearranges slides and installs listeners.
export function carouselPreview(doc,emit) {
  let epoch = 0, sheet;
  const active = [];
  return async function set(on) {
    const version = ++epoch;
    for (const {copy,original,swiper} of active.splice(0)) {
      swiper?.destroy(true,false);
      copy.replaceWith(original);
    }
    if (sheet) doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter(s => s !== sheet);
    if (!on || !doc.querySelector('.swiper[data-slides-per-view]')) return;
    try {
      const [{default:Swiper},{default:css}] = await Promise.all([import('swiper/bundle'),import('swiper/css/bundle?inline')]);
      if (version !== epoch) return;
      sheet = new doc.defaultView.CSSStyleSheet();
      sheet.replaceSync(css);
      doc.adoptedStyleSheets = [sheet,...doc.adoptedStyleSheets];
      for (const original of doc.querySelectorAll('.swiper[data-slides-per-view]')) {
        const copy = original.cloneNode(true);
        const item = {original,copy};
        original.replaceWith(copy);
        active.push(item);
        item.swiper = new Swiper(copy,options(copy));
      }
    } catch {
      if (version === epoch) {
        await set(false);
        emit('notice','Slider preview unavailable. Showing the static slides.');
      }
    }
  };
}
