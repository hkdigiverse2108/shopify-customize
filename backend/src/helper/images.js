import sharp from 'sharp';
import { HttpError } from '../common/httpStatus.js';

export async function decodeImage(file,thumbnail=false) {
  const pixelLimit=thumbnail?4000000:16000000;
  if (!file || !/^image\/(png|jpeg|webp|gif)$/.test(file.mimetype)) throw new HttpError(415,'Choose a PNG, JPEG, WebP or GIF image.');
  const prefix=file.buffer.subarray(0,12).toString('hex');
  const expected={'image/jpeg':/^ffd8ff/,'image/png':/^89504e470d0a1a0a/,'image/webp':/^52494646.{8}57454250/,'image/gif':/^47494638(37|39)61/};
  if (!expected[file.mimetype].test(prefix)) throw new HttpError(415,'File contents do not match the selected image type.');
  try {
    const image=sharp(file.buffer,{animated:!thumbnail,limitInputPixels:pixelLimit,failOn:'warning'});
    const meta=await image.metadata();
    if ('image/'+meta.format!==file.mimetype || meta.width*meta.height>pixelLimit || (meta.pages || 1)>100) throw Error();
    image.autoOrient();
    if (thumbnail) image.resize({width:320,height:240,fit:'inside',withoutEnlargement:true});
    const output=await image.webp({quality:thumbnail?80:90}).timeout({seconds:10}).toBuffer({resolveWithObject:true});
    if (output.data.length>8*1024*1024) throw Error();
    return output;
  } catch { throw new HttpError(422,'Image is damaged or exceeds the 16 megapixel or 100 frame limit.'); }
}
