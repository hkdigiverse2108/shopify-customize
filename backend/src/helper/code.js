import { HttpError } from '../common/httpStatus.js';
import { cleanContent } from './markup.js';
import { cleanStylesheet } from './stylesheet.js';

export function validateCode({kind,source}) {
  if (kind==='css') return {source:cleanStylesheet(source)};
  const fragment=kind==='fragment';
  if(!fragment && (!/^\s*<!doctype html>/i.test(source)||!/<body\b/i.test(source)||!/<head\b/i.test(source))) {
    throw new HttpError(422,'Keep the document type, head and body. Use Edit element code for a fragment.');
  }
  const {html}=cleanContent({html:source.trim(),rules:[]},fragment);
  return {source:html};
}
