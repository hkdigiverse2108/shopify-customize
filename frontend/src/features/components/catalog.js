// Modified for BlockNest Local Studio on 29 December 2026.
// Modified for BlockNest Store Stage 2 — product catalog.
import shop from './catalog/shop.json';
import components from './catalog/components.json';
import sections from './catalog/sections.json';
import blocks from './catalog/blocks.json';
import presets from './catalog/styles.json';

export const catalog = { Components: {...components,[shop.name]:shop.items.map(({id,label})=>[id,label])}, Sections: sections, Blocks: blocks, Styles: presets };
