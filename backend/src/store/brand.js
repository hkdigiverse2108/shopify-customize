// Branded Stores edition. Only a typed palette can cross into the trusted admin.
import {z} from 'zod';
const hex=z.string().regex(/^#[a-f0-9]{6}$/i);
export const brandSchema=z.strictObject({
 name:z.string().trim().min(1).max(80).regex(/^[^<>\p{Cc}]+$/u),
 accent:hex,surface:hex,ink:hex,
 type:z.enum(['editorial','modern']).default('modern')
});
export function brandCss(data){
 const result=brandSchema.safeParse(data);
 if(!result.success)return '';
 const {accent,surface,ink,type}=result.data;
 const level=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(v=>v<0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
 const action=level(accent)>.18?'color-mix(in srgb,'+accent+' 52%,black)':accent;
 const nav=level(ink)>.16?'color-mix(in srgb,'+ink+' 40%,black)':ink;
 const bg=level(surface)<.65?'color-mix(in srgb,'+surface+' 12%,white)':surface;
 return `:root{--surface:${bg};--soft:${bg};--nav:${nav};--ink:${nav};--action:${action};--accent:var(--action);--hover:color-mix(in srgb,var(--action) 82%,black);--tint:color-mix(in srgb,var(--action) 9%,white);--line:color-mix(in srgb,var(--nav) 14%,white);--nav-active:color-mix(in srgb,var(--nav) 82%,white);--nav-text:#ffffffcc;--focus:color-mix(in srgb,var(--action) 25%,transparent);--action-shadow:none;--heading:${type==='editorial'?'Georgia,serif':'var(--body)'}}
 .side a[aria-current=page],.side a[aria-current=page] svg{color:white;box-shadow:none}
 .side small{color:var(--nav-text)}.identity span{background:var(--tint);color:var(--accent)}
 .identity strong,.heading h1,.ownerLogin h1{font-family:var(--heading);font-weight:600;letter-spacing:-.025em}
 .identity strong{font-size:1.18rem}.heading h1{font-size:clamp(1.7rem,3vw,2.45rem)}
 .adminShell .workspace{max-width:1400px}.workspace article{border-radius:16px}
 .loginPage{background:linear-gradient(145deg,var(--tint),var(--surface))}
 .ownerLogin{box-shadow:0 18px 60px #142e2012}
 `;
}
