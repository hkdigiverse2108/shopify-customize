import { EventEmitter } from 'node:events';
const bus=new EventEmitter();
bus.setMaxListeners(0);
export function changed(type='catalog'){bus.emit('update',type);}
export function stream(req,res){
 res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'});
 const send=type=>res.write('data: '+type+'\n\n');
 send('sync');
 bus.on('update',send);
 const timer=setInterval(()=>res.write(': heartbeat\n\n'),15000);
 res.on('close',()=>{clearInterval(timer);bus.off('update',send);});
}
