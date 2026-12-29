// Optional Meta Pixel. No third-party request until the visitor opts in.
(() => {
  const id=document.currentScript?.dataset.pixel;
  if(!/^\d{5,25}$/.test(id))return;
  const key='bn-marketing-'+id;
  let choice='',started=false;
  try{choice=localStorage.getItem(key);}catch{}
  function start(){
    if(started)return;
    started=true;
    if(!window.fbq){
      const fbq=function(){fbq.callMethod?fbq.callMethod.apply(fbq,arguments):fbq.queue.push(arguments);};
      fbq.push=fbq;fbq.loaded=true;fbq.version='2.0';fbq.queue=[];
      window.fbq=window._fbq=fbq;
      const script=document.createElement('script');
      script.async=true;script.src='https://connect.facebook.net/en_US/fbevents.js';
      document.head.append(script);
    }
    window.fbq('consent','grant');
    window.fbq('init',id);
    window.fbq('track','PageView');
  }
  const host=document.createElement('div');
  const root=host.attachShadow({mode:'open'});
  root.innerHTML='<style>:host{position:fixed;bottom:12px;left:12px;z-index:2147483646;font:14px/1.5 system-ui;color:#171829}aside{background:#fff;border-radius:14px;padding:18px;width:min(335px,calc(100vw - 64px));box-shadow:0 6px 42px #14143136}button{font:inherit;font-weight:600;border:1px solid #ccc;background:#fff;color:#292153;border-radius:9px;padding:8px 12px;cursor:pointer}button+button{margin-left:8px}#settings{font-size:12px;padding:4px 9px}</style><aside role="region" aria-label="Marketing preferences"><strong>Marketing cookies</strong><p>Allow Meta Pixel to share your page visits with Meta for ad measurement and personalization? You can change this choice later.</p><button>Decline</button><button>Allow</button></aside><button id="settings">Privacy choices</button>';
  document.body.append(host);
  const [decline,allow,settings]=root.querySelectorAll('button');
  function show(open){root.querySelector('aside').hidden=!open;settings.hidden=open;}
  function set(value){
    choice=value;
    try{localStorage.setItem(key,value);}catch{}
    show(false);
    if(value==='yes')start();
    else if(started){window.fbq('consent','revoke');location.reload();}
  }
  decline.onclick=()=>set('no');
  allow.onclick=()=>set('yes');
  settings.onclick=()=>show(true);
  show(!['yes','no'].includes(choice));
  if(choice==='yes')start();
})();
