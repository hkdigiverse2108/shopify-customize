import {contentApi} from './content';
export function management(id,expire){
 const call=contentApi(id,expire);
 const base='admin/commerce';
 return {
  load:()=>call(base),
  update:(o,status)=>call(base+'/orders/'+o.number,'PATCH',{revision:o.revision,status}),
  payments:body=>call(base+'/payments','PUT',body)
 };
}
export function csv(rows){
 const cell=v=>'"'+String(v??'').replace(/^\s*[+\-=@\t\r]/,"'$&").replaceAll('"','""')+'"';
 const body=[['Order','Site','Domain','Date','Name','Email','Phone','Address','Items','Subtotal INR','COD INR','Total INR','Method','Payment','Status'],
 ...rows.map(o=>[o.number,o.website,o.source,o.createdAt,o.buyerInfo.name,o.buyerInfo.email,o.buyerInfo.phone,
  [o.buyerInfo.address,o.buyerInfo.city,o.buyerInfo.pin].join(', '),o.lines.map(l=>l.qty+' x '+l.name+' '+l.size+' @ '+l.unit/100).join(' | '),
  o.subtotal/100,o.charge/100,o.total/100,o.method,o.payment,o.status])];
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\ufeff'+body.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv'}));
 a.download='orders.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
