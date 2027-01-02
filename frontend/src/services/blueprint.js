import { z } from 'zod';
import { catalog } from '../features/components/catalog';
import { makeNode } from '../engine/fragments';

/* =========================================================
   1. AUTOMATIC BLOCKNEST LIBRARY DETECTION
========================================================= */

const library = new Map();

for (const type of ['Components', 'Sections', 'Blocks']) {
  for (const rows of Object.values(catalog[type])) {
    for (const [id, label] of rows) {
      library.set(type + '/' + id, {
        type,
        id,
        label
      });
    }
  }
}

export const catalogSize = library.size;

/* =========================================================
   2. VALIDATION SCHEMAS
========================================================= */

const color = z.string().regex(/^#[a-fA-F0-9]{6}$/);
export const brandSpec=z.strictObject({name:z.string().trim().min(1).max(80),accent:color,surface:color,ink:color,type:z.enum(["modern","editorial"]).default("modern")});

const text = z.string().trim().min(1).max(800);

const hrefSchema = z.string()
  .regex(/^(?:#[\w-]*|[a-z0-9_-]+\.html(?:#[\w-]+)?)$/);

const imageSchema = z.string()
  .max(500)
  .refine(
    value =>
      /^https:\/\/\S+$/.test(value) ||
      /^\/api\/media\/[a-f0-9]{24}\/content$/.test(value),
    'Use an HTTPS URL or an uploaded /api/media/<id>/content URL.'
  );

const item = z.strictObject({
  id: z.string().refine(
    id => library.has(id),
    'Choose an exact library ID from the copied prompt.'
  ),

  heading: text.optional(),

  headings: z.array(text).min(1).max(16).optional(),

  text: text.optional(),

  texts: z.array(text).min(1).max(16).optional(),

  button: text.optional(),

  buttons: z.array(text).min(1).max(8).optional(),

  href: hrefSchema.optional(),

  hrefs: z.array(hrefSchema).min(1).max(8).optional(),

  background: color.optional(),

  color: color.optional(),

  accent: color.optional(),

  secondary: color.optional(),

  cardBackground: color.optional(),

  borderColor: color.optional(),

  image: imageSchema.optional(),

  images: z.array(imageSchema).min(1).max(12).optional(),

  alt: text.optional(),

  alts: z.array(text).min(1).max(12).optional()
});
const schema=z.strictObject({format:z.literal('blocknest/v1'),pages:z.array(z.strictObject({
 title:text.max(80).regex(/^[^<>/\\]+$/),filename:z.string().regex(/^[a-z0-9][a-z0-9_-]{0,64}\.html$/),
 blocks:z.array(item).min(1).max(36)
})).min(1).max(10)});
export function designPrompt(brief){
 return [
  'Build this website with the BlockNest visual component library: '+(brief.trim()||'[Describe any website: business, portfolio, SaaS, agency, restaurant, landing page, or e-commerce store — include audience, colors and pages here]'),
  'Return one valid JSON object only. No Markdown or code fences. Use exactly this example structure:',
  '{"format":"blocknest/v1","pages":[{"title":"Home","filename":"index.html","blocks":[{"id":"Sections/hero/hero-1","heading":"Welcome to our studio","text":"Crafted experiences for modern teams.","button":"Get Started","href":"about.html","background":"#EEF4FE","color":"#16233D"}]},{"title":"About","filename":"about.html","blocks":[{"id":"Sections/features/features-1","heading":"Why choose us","text":"Fast, reliable and tailored to your goals.","accent":"#3254CC"}]}]}',
  'Use only the exact case-sensitive IDs listed below. Choose the relevant components for any industry or website type described in the brief. Keep pages coordinated, responsive and easy to scan. Use the exact colors, theme, and style requested in the brief (never copy the example hex colors above unless requested).',
  'Start with index.html. Use 3 to 10 pages, unique lowercase filenames with hyphens, short titles without slashes, and 1 to 36 blocks per page in display order. BlockNest links pages in a shared navigation bar.',
  'Each block needs id. Optional string fields are heading, text, button, href, image, alt, background, color and accent. Omit unused fields, never use null. Use #RRGGBB colors matching the user brief, existing local .html page names or #anchors for href, and only supplied https image URLs. Do not output raw code, CSS, scripts, tracking IDs, prices or credentials.',
  'If (and only if) the brief asks for an e-commerce store, include Components/store/product-list, Components/store/product-detail, Components/store/cart and Components/store/checkout on their own pages. Otherwise, build the requested pages (e.g. Home, Services, Portfolio, Pricing, FAQ, About, Contact) using the matching Sections/* and Components/* IDs. Omit login and admin pages. Use accent for action buttons. Text, heading and button target matching elements in a template. Use separate components if the template lacks those fields.',
  'Library IDs ('+catalogSize+')',...library.keys()
 ].join('\n');
}

export function codeUploadPrompt(brief=''){
 return [
  'You are building or adapting a website codebase to be uploaded as a ZIP into BlockNest (Upload Code -> React / MERN).',
  brief.trim()?'Project brief / changes requested: '+brief.trim():'Goal: Build any requested website (or adapt existing AI-generated code with minimal changes) so it imports 100% cleanly into BlockNest with full editability, exact colors, and zero broken features.',
  '',
  'STRICT BLOCKNEST COMPATIBILITY RULES (follow every rule):',
  '1. Multi-Page Company Structure & Editability (CRITICAL):',
  '   - OPTION A — Full Visual Drag & Drop + Multi-Page Links (RECOMMENDED for marketing/business/landing/multi-page sites):',
  '     Output clean semantic HTML + CSS files (e.g., index.html, about.html, shop.html, contact.html, styles.css) with distinct <nav>, <header>, <section>, and <footer> blocks, standard <a href="about.html"> links between pages, and NO <script> tags. BlockNest automatically creates a new company folder with all pages.',
  '   - OPTION B — Multi-Page Interactive React App (when live state/filters/search/tabs/calculators are needed):',
  '     ALWAYS create separate page components under frontend/src/pages/ (e.g., Home.jsx, Shop.jsx, Details.jsx, About.jsx, Contact.jsx — 4 to 8 pages) AND import them into frontend/src/App.jsx. Each page in frontend/src/pages/ MUST work standalone with default state/props (do NOT crash if a parent prop is omitted, and use <a href="shop.html"> / <a href="index.html"> for page links) so BlockNest automatically creates a separate editable page for each file inside a new company folder!',
  '     CRITICAL FOR REACT EDITABILITY: At the top of App.jsx and each page in frontend/src/pages/, declare rich // @blocknest-props {...} JSON with all editable brand/hero/CTA/color/price/contact fields and render those values from props!',
  '2. Folder, File & Size Limits:',
  '   - Allowed extensions ONLY: .html, .htm, .css, .js, .jsx, .ts, .tsx, .mjs, .cjs, .json.',
  '   - Use simple filenames (letters, digits, hyphens, underscores only; no spaces or "..").',
  '   - EXCLUDE node_modules/, dist/, build/, .git/, .env, package-lock.json, and binary image files (use https:// image URLs or inline <svg>).',
  '   - Keep total source under 4 MiB, max 180 files, max 512 KiB per file, ZIP under 32 MiB.',
  '3. Supported Packages & Imports:',
  '   - Supported npm packages in React components: "react", "react-dom", "lucide-react", "framer-motion", "clsx", relative local modules (./ or ../), and local .css files.',
  '   - DO NOT import other external npm libraries (e.g. gsap, aos, lottie-react, react-router-dom, axios, lenis, three, or tailwindcss).',
  '   - Replace react-router-dom with simple React state navigation (useState) or standard .html anchor links.',
  '   - Network requests (fetch/axios) are disabled in the sandbox, so use props or local JS data.',
  '4. Animations (Framer Motion + CSS @keyframes supported!):',
  '   - You may use framer-motion OR pure CSS animations (@keyframes, transition, transform, opacity, :hover, and html { scroll-behavior: smooth; }).',
  '   - Note: for Direct Drag & Drop editing mode, CSS @keyframes and CSS transitions are preserved 100%, so always include CSS @keyframes / transitions for smooth hover & entrance effects and never leave elements stuck at opacity: 0.',
  '5. Colors, Theme & Adapting Existing AI Code (CRITICAL):',
  '   - Preserve 100% of the user/client\'s exact colors, theme (red, dark, light, custom), typography, spacing, and layout. Never replace their colors with default/generic palette colors.',
  '   - Define all colors, backgrounds, text colors, and button colors explicitly in your own CSS classes / CSS variables so default framework styles never override them on import.',
  '   - When adapting existing AI code, only swap unsupported npm imports (icons -> inline SVG, framer-motion/GSAP -> pure CSS, router -> state/links) and move <style> tags into .css files.',
  '6. Output:',
  '   - Provide the complete, ready-to-zip project files cleanly with exact file paths so the user can zip and upload directly into BlockNest -> Upload Code -> React / MERN.'
 ].join('\n');
}
function put(node,selector,value){
 const target=node.matches(selector)?node:node.querySelector(selector);
 if(!target||!value)return;
 const walker=target.ownerDocument.createTreeWalker(target,NodeFilter.SHOW_TEXT);
 let first;
 while(walker.nextNode()){
  const text=walker.currentNode;
  if(!text.nodeValue.trim())continue;
  if(!first){first=text;text.nodeValue=value;}
  else text.nodeValue='';
 }
 if(!first)target.append(value);
}

function putElementText(target, value) {
  if (!target || !value) return;

  const walker = target.ownerDocument.createTreeWalker(
    target,
    NodeFilter.SHOW_TEXT
  );

  let first;

  while (walker.nextNode()) {
    const currentText = walker.currentNode;

    if (!currentText.nodeValue.trim()) continue;

    if (!first) {
      first = currentText;
      currentText.nodeValue = value;
    } else {
      currentText.nodeValue = '';
    }
  }

  if (!first) {
    target.append(value);
  }
}

function matchAll(node, selector) {
  return [
    ...(node.matches(selector) ? [node] : []),
    ...node.querySelectorAll(selector)
  ];
}

function putAll(node, selector, singleValue, arrayValues) {
  const targets = matchAll(node, selector);

  if (!targets.length) return targets;

  if (Array.isArray(arrayValues) && arrayValues.length) {
    targets.forEach((target, idx) => {
      if (arrayValues[idx]) {
        putElementText(target, arrayValues[idx]);
      }
    });
  } else if (singleValue) {
    putElementText(targets[0], singleValue);
  }

  return targets;
}

/* =========================================================
   5. RENDER BLOCKNEST COMPONENTS
========================================================= */

function render(doc, b, brand = null, imagePool = [], imageCursor = { value: 0 }) {
  let node = makeNode(
    doc,
    library.get(b.id)
  );

  if (!node) {
    throw Error('Unable to insert ' + b.id);
  }

  // Background color

  if (b.background) {
    node.style.setProperty(
      'background-color',
      b.background,
      'important'
    );
  }

  // Text color

  const textColor = b.color || brand?.ink;

  if (textColor) {
    node.style.setProperty(
      'color',
      textColor,
      'important'
    );
  }

  // Dynamic store components

  if (node.dataset.store) {
    if (b.accent || brand?.accent) {
      node.dataset.accent = b.accent || brand.accent;
    }

    return node;
  }

  // Card styling

  const cardBg = b.cardBackground || brand?.card;
  const borderCol = b.borderColor || brand?.border;

  if (cardBg || borderCol) {
    for (const card of matchAll(node, '.card')) {
      if (cardBg) {
        card.style.setProperty('background-color', cardBg, 'important');
      }

      if (borderCol) {
        card.style.setProperty('border-color', borderCol, 'important');
      }
    }
  }

  // Headings

  const heading = 'h1,h2,h3,h4,h5,h6';

  putAll(
    node,
    heading,
    b.heading || (node.matches(heading) ? b.text : ''),
    b.headings
  );

  // Paragraphs

  putAll(
    node,
    'p,blockquote,figcaption',
    b.text,
    b.texts
  );

  // Buttons and internal navigation

  const buttonSelector = 'a.btn,button,[role=button]';
  const buttons = putAll(
    node,
    buttonSelector,
    b.button,
    b.buttons
  );

  if (node.matches('a,button')) {
    put(
      node,
      'a,button',
      b.buttons?.[0] || b.button || b.text
    );
  }

  const hrefList = Array.isArray(b.hrefs) && b.hrefs.length
    ? b.hrefs
    : b.href
      ? [b.href]
      : [];

  const actionTargets = buttons.length
    ? buttons
    : matchAll(node, 'a.btn,button,a');

  hrefList.forEach((href, idx) => {
    const action = actionTargets[idx];

    if (!action || !href) return;

    if (action.localName === 'a') {
      action.setAttribute('href', href);
    } else {
      const link = doc.createElement('a');
      link.className = action.className;
      link.textContent = action.textContent;
      link.setAttribute('href', href);

      if (action === node) {
        node = link;
        return;
      }

      action.replaceWith(link);
    }
  });

  // Image handling (update all images in section; never leave default /alpine.jpg when unprovided)

  const images = matchAll(node, 'img');
  const primaryAccent = b.accent || brand?.accent || '#4f46e5';
  const secondaryAccent = b.secondary || brand?.secondary || primaryAccent;

  images.forEach((image, idx) => {
    const supplied =
      b.images?.[idx] ||
      (idx === 0 ? b.image : '') ||
      (imagePool.length
        ? imagePool[imageCursor.value++ % imagePool.length].url
        : '');

    if (supplied) {
      image.src = supplied;
      image.alt =
        b.alts?.[idx] ||
        b.alt ||
        b.headings?.[idx] ||
        b.heading ||
        brand?.name ||
        '';
      return;
    }

    const rawSrc = image.getAttribute('src') || '';

    if (
      rawSrc === '/alpine.jpg' ||
      rawSrc.startsWith('/landing/demo/img/')
    ) {
      const placeholder = doc.createElement('div');
      placeholder.className =
        'rounded-3 d-flex flex-column align-items-center justify-content-center text-center p-4 w-100';
      placeholder.style.minHeight = '240px';
      placeholder.style.background =
        `linear-gradient(135deg, ${primaryAccent}22, ${secondaryAccent}33)`;
      placeholder.style.border =
        `1px solid ${borderCol || primaryAccent + '44'}`;
      placeholder.style.color = textColor || '#1f2937';

      const label = doc.createElement('span');
      label.className = 'fw-semibold fs-5';
      label.textContent =
        b.alts?.[idx] ||
        b.alt ||
        b.headings?.[idx] ||
        b.heading ||
        brand?.name ||
        'Visual Showcase';

      placeholder.append(label);
      image.replaceWith(placeholder);
    }
  });

  return node;
}

/* =========================================================
   6. PARSE AND VALIDATE AI-GENERATED WEBSITE
========================================================= */

export async function parseBlueprint(raw, api, userImages = []) {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw Error('Please paste a valid website JSON response.');
  }

  if (raw.length > 3600000) {
    throw Error('The pasted design is too large.');
  }

  let input;

  try {
    input = JSON.parse(
      raw
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '')
    );
  } catch {
    throw Error(
      'Invalid JSON. Please paste the complete JSON response.'
    );
  }

  /* =======================================================
     RESTORE EXISTING BLOCKNEST PROJECT
  ======================================================= */

  if (input?.format === 'blocknest/studio-1') {
    if (
      !Array.isArray(input.pages) ||
      !input.pages.length ||
      input.pages.length > 30
    ) {
      throw Error(
        'Restore up to 30 saved pages at once.'
      );
    }

    return api(
      'admin/projects/validate',
      'POST',
      {
        pages: input.pages.map(
          ({ name, filename, design }) => ({
            name,
            filename,
            design,
            folder: '',
            template: 'custom'
          })
        )
      }
    );
  }

  /* =======================================================
     VALIDATE NEW AI WEBSITE JSON
  ======================================================= */

  const parsed = schema.safeParse(input);

  if (!parsed.success) {
    const issue = parsed.error.issues[0];

    throw Error(
      issue.path.join('.') + ' — ' + issue.message
    );
  }

  const brand = parsed.data.brand;

  const pages = parsed.data.pages;

  const paths = new Set(
    pages.map(page => page.filename)
  );

  /* =======================================================
     PROTECT PRIVATE ADMIN ROUTES
  ======================================================= */

  if (
    pages.some(page =>
      /^(?:admin|dashboard|login|register|auth)\.html$/i
        .test(page.filename)
    )
  ) {
    throw Error(
      'Keep private screens out of public pages. Your protected /admin is created automatically.'
    );
  }

  /* =======================================================
     CHECK HOMEPAGE AND UNIQUE FILENAMES
  ======================================================= */

  if (
    pages[0].filename !== 'index.html' ||
    paths.size !== pages.length
  ) {
    throw Error(
      'Start with index.html and use unique filenames.'
    );
  }

  const result = [];
  const imagePool = Array.isArray(userImages)
    ? userImages.filter(img => img?.url)
    : [];
  const imageCursor = { value: 0 };

  /* =======================================================
     CREATE EACH WEBSITE PAGE
  ======================================================= */

  for (const page of pages) {
    const doc = new DOMParser().parseFromString(
      '<!DOCTYPE html>' +
      '<html lang="en">' +
      '<head>' +
      '<meta charset="utf-8">' +
      '<meta name="viewport" ' +
      'content="width=device-width, initial-scale=1">' +
      '<link id="landing-css" ' +
      'href="/landing/css/style.bundle.css" ' +
      'rel="stylesheet">' +
      '</head>' +
      '<body></body>' +
      '</html>',
      'text/html'
    );

    doc.title = brand
      ? page.title + ' · ' + brand.name
      : page.title;

    /* =====================================================
       APPLY DYNAMIC BRAND COLORS
    ===================================================== */

    if (brand) {
      doc.body.style.backgroundColor = brand.surface;

      doc.body.style.color = brand.ink;
    }

    /* =====================================================
       AUTOMATIC SHARED NAVIGATION
    ===================================================== */

    if (pages.length > 1) {
      const nav = doc.createElement('nav');

      nav.className =
        'container-fluid px-4 d-flex gap-4 py-3 flex-wrap align-items-center';

      if (brand) {
        nav.style.backgroundColor = brand.surface;
        nav.style.borderBottom =
          '1px solid ' + (brand.border || brand.accent + '26');
      }

      if (brand) {
        const wordmark = doc.createElement('a');

        wordmark.textContent = brand.name;

        wordmark.href = 'index.html';

        wordmark.className =
          'fs-4 fw-semibold me-auto';

        wordmark.style.color = brand.ink;

        if (brand.type === 'editorial') {
          wordmark.style.fontFamily = 'Georgia, serif';
        }

        nav.classList.add('align-items-center');

        nav.append(wordmark);
      }

      for (const navPage of pages) {
        // Product details are opened from product listings.

        if (
          navPage.blocks.some(
            block =>
              block.id ===
              'Components/store/product-detail'
          )
        ) {
          continue;
        }

        const link = doc.createElement('a');

        link.href = navPage.filename;

        link.textContent = navPage.title;

        if (brand) {
          link.style.color = brand.ink;
        }

        nav.append(link);
      }

      doc.body.append(nav);
    }

    /* =====================================================
       GENERATE PAGE BLOCKS
    ===================================================== */

    for (const block of page.blocks) {
      if (
        block.href &&
        !block.href.startsWith('#') &&
        !paths.has(block.href.split('#')[0])
      ) {
        throw Error(
          'Missing linked page ' + block.href
        );
      }

      const part = render(doc, block, brand, imagePool, imageCursor);

      /* Dynamic store accent */

      if (
        brand &&
        part.dataset.store &&
        !block.accent
      ) {
        part.dataset.accent = brand.accent;
      }

      /* Dynamic typography */

      if (brand?.type === 'editorial') {
        const headings = [
          ...(part.matches('h1,h2,h3')
            ? [part]
            : []),

          ...part.querySelectorAll('h1,h2,h3')
        ];

        for (const heading of headings) {
          heading.style.fontFamily = 'Georgia, serif';
        }
      }

      /* Dynamic button colors */

      const actions = [
        part,
        ...part.querySelectorAll('a.btn,button')
      ].filter(el => el.matches('.btn,button'));

      actions.forEach((action, idx) => {
        if (!block.accent && !block.secondary && !brand) return;

        const isSecondary =
          idx > 0 ||
          action.classList.contains('btn-secondary') ||
          action.classList.contains('btn-outline-primary') ||
          action.classList.contains('btn-outline-secondary');

        const buttonColor = isSecondary
          ? (block.secondary || brand?.secondary || block.accent || brand?.accent)
          : (block.accent || brand?.accent);

        if (!buttonColor) return;

        if (isSecondary && action.className.includes('outline')) {
          action.style.borderColor = buttonColor;
          action.style.color = buttonColor;
          action.style.backgroundColor = 'transparent';
        } else {
          action.style.backgroundColor = buttonColor;
          action.style.borderColor = buttonColor;
          action.style.color = '#ffffff';
        }
      });

      doc.body.append(part);
    }

    /* =====================================================
       BACKEND SECURITY VALIDATION
    ===================================================== */

    const clean = await api(
      'validate',
      'POST',
      {
        kind: 'page',

        source:
          '<!doctype html>' +
          doc.documentElement.outerHTML
      }
    );

    result.push({
      name: page.title,

      filename: page.filename,

      html: clean.source
    });
  }

  return result;
}