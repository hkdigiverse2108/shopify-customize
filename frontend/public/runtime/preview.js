// BlockNest preview-only helper for the isolated, opaque-origin iframe.
for (const el of document.querySelectorAll('[data-preview-style]')) {
  el.style.cssText=el.dataset.previewStyle;
  delete el.dataset.previewStyle;
}
if (document.body.dataset.previewCss) {
  const author=new CSSStyleSheet();
  author.replaceSync(document.body.dataset.previewCss);
  document.adoptedStyleSheets=[author];
  delete document.body.dataset.previewCss;
}
document.documentElement.dataset.previewRuntime='ready';
