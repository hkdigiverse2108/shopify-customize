import {request} from './api';
export const contentApi=(_owner,expire)=>async(path,method='GET',body)=>{
 try{return await request(path,body,{method});}
 catch(err){if(err.status===401)expire();throw err;}
};
