// Build all current folder pages and open only the isolated draft address.
import {project,releaseFiles,releases} from './project';
import {projectRows} from '../engine/export/routes';
export async function openBrowserPreview(ctx,target){
 const id=ctx.pageId;
 const hash=location.hash;
 ctx.canvas.dispatch('finish');
 const zip=await project(ctx,new AbortController().signal,true);
 const files=await releaseFiles(zip);
 const file=projectRows(ctx.page,ctx.documents.pages,true,true).rows[0].file;
 if(hash!==location.hash||id!==ctx.pageId)throw Error('The active page changed. Try Browser preview again.');
 const {url}=await releases(ctx.documents,'/preview',{files,file});
 if(!target.closed)target.location.replace(url);
 else throw Error('The preview tab was closed. Open it again.');
}
