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

export const brandSpec = z.strictObject({
  name: text
    .max(80)
    .regex(/^[^<>\p{Cc}]+$/u),

  accent: color,

  secondary: color.optional(),

  muted: color.optional(),

  card: color.optional(),

  border: color.optional(),

  ink: color,

  surface: color,

  type: z.enum([
    'editorial',
    'modern'
  ]).default('modern')
});

const schema = z.strictObject({
  format: z.literal('blocknest/v1'),

  brand: brandSpec.optional(),

  pages: z.array(
    z.strictObject({
      title: text
        .max(80)
        .regex(/^[^<>/\\]+$/),

      filename: z.string()
        .regex(/^[a-z0-9][a-z0-9_-]{0,64}\.html$/),

      blocks: z.array(item)
        .min(1)
        .max(36)
    })
  ).min(1).max(10)
});

/* =========================================================
   3. UNIVERSAL AI WEBSITE GENERATION PROMPT
========================================================= */

export function designPrompt(brief = '', userImages = []) {
  const requirement = brief.trim();
  const suppliedImages = Array.isArray(userImages)
    ? userImages.filter(img => img?.url)
    : [];

  return [
    'You are a senior website architect, professional UI/UX designer, branding expert and conversion-focused web designer.',

    'Your task is to create a complete, professional, responsive and visually consistent website using the BlockNest visual component library.',

    '',

    '==================================================',
    'WEBSITE REQUIREMENT',
    '==================================================',

    requirement ||
    '[Describe the website, business, products, audience and requirements here]',

    ...(!requirement
      ? [
        'If the website requirement is missing, first ask the user what type of website they want to create.',
        'After receiving their requirement, generate the website according to the following instructions.'
      ]
      : []),

    '',

    '==================================================',
    '1. UNIVERSAL WEBSITE GENERATION',
    '==================================================',

    'This is a universal website generation system.',

    'Do not assume any fixed business, product, company, industry, audience, layout, typography or color palette.',

    'Understand the complete website requirement before generating the design.',

    'Automatically determine the appropriate website category.',

    'Supported website categories may include:',

    '- E-commerce stores',
    '- Soap and skincare stores',
    '- Shampoo and beauty stores',
    '- Fashion and clothing stores',
    '- Electronics stores',
    '- Furniture stores',
    '- Jewelry stores',
    '- Grocery stores',
    '- Automobile dealerships',
    '- Car selling websites',
    '- Bike selling websites',
    '- Real estate websites',
    '- Corporate websites',
    '- Software companies',
    '- IT service companies',
    '- Digital marketing agencies',
    '- Creative agencies',
    '- Restaurants and cafes',
    '- Hotels and resorts',
    '- Travel agencies',
    '- Educational institutions',
    '- Online course websites',
    '- Personal portfolios',
    '- Photography portfolios',
    '- Fitness and gym websites',
    '- Healthcare information websites',
    '- Consulting businesses',
    '- SaaS landing pages',
    '- Product landing pages',
    '- Blogs and content websites',
    '- Event websites',
    '- Local businesses',
    '- Other custom website categories',

    'These categories are examples only. Support other business types according to the user requirement.',

    'Use only functionality supported by the supplied BlockNest library and schema.',

    '',

    '==================================================',
    '2. PROFESSIONAL UI AND UX DESIGN',
    '==================================================',

    'Create a premium, professional and production-oriented visual design.',

    'Every website should have its own visual identity based on the business.',

    'Choose an appropriate design direction according to the target audience.',

    'Possible design directions include:',

    '- Minimal and elegant',
    '- Premium and luxury',
    '- Modern and corporate',
    '- Bold and energetic',
    '- Clean and professional',
    '- Natural and organic',
    '- Creative and artistic',
    '- Technical and futuristic',
    '- Friendly and approachable',

    'Automatically select the most suitable design direction.',

    'Follow these UI principles:',

    '- Clear visual hierarchy.',
    '- Consistent design language.',
    '- Balanced section arrangement.',
    '- Professional typography.',
    '- Readable headings and paragraphs.',
    '- Appropriate whitespace.',
    '- Consistent button appearance.',
    '- Clear primary and secondary actions.',
    '- Responsive page structure.',
    '- Mobile-friendly component selection.',
    '- Accessible color contrast.',
    '- Meaningful navigation.',
    '- Consistent branding across all pages.',
    '- Clear user journeys.',
    '- Avoid unnecessary visual clutter.',
    '- Avoid repetitive sections.',
    '- Avoid excessive decorative elements.',

    'Choose existing responsive templates from the supplied library.',

    'Do not generate unsupported styling properties.',

    '',

    '==================================================',
    '3. DYNAMIC BRANDING AND COLORS',
    '==================================================',

    'Generate a unique brand identity based on the website requirement.',

    'If the user provides a business name, use that exact business name.',

    'If the user does not provide a business name, create a suitable original brand name.',

    'If the user specifies colors, preserve those colors wherever appropriate.',

    'If the user does not specify colors, automatically select a suitable professional color palette.',

    'Do not use a fixed default color palette for every website.',

    'Choose colors according to the business, audience and desired brand personality.',

    'The brand object must contain exactly these properties:',

    'name - Business or website name.',
    'accent - Primary action and brand accent color.',
    'ink - Main typography and foreground color.',
    'surface - Main website background color.',
    'type - Either modern or editorial.',

    'All colors must use six-digit hexadecimal format #RRGGBB.',

    'Choose an accent color that provides readable contrast with white button text.',

    'Ensure the ink color is readable against the surface color.',

    'Choose modern typography for contemporary, technical or clean designs when appropriate.',

    'Choose editorial typography for elegant, luxury or content-focused designs when appropriate.',

    'Use the same brand identity throughout the complete website.',

    'Coordinate the protected admin dashboard branding with the website.',

    '',

    '==================================================',
    '4. DYNAMIC PAGE GENERATION',
    '==================================================',

    'Automatically determine which pages are required for the website.',

    'Do not generate unnecessary pages.',

    'Generate between 1 and 10 pages according to the requirement.',

    'The first page must always use index.html.',

    'Each page must have a unique filename.',

    'Use lowercase letters, numbers and hyphens in filenames.',

    'Every filename must end with .html.',

    'Page titles must contain between 1 and 80 characters.',

    'Page titles must not contain slashes.',

    'Each page must contain between 1 and 36 blocks.',

    'Arrange blocks in their intended display order.',

    'BlockNest automatically creates shared navigation between multiple pages.',

    'Avoid generating duplicate navigation bars.',

    'Use meaningful page names and filenames.',

    'Examples of possible pages include:',

    '- Home',
    '- About',
    '- Services',
    '- Products',
    '- Product details',
    '- Shop',
    '- Cart',
    '- Checkout',
    '- Contact',
    '- Portfolio',
    '- Gallery',
    '- Projects',
    '- Pricing',
    '- FAQ',
    '- Team',
    '- Blog',
    '- Features',
    '- Testimonials',
    '- Vehicle collection',
    '- Property listings',
    '- Menu',
    '- Booking information',

    'Select only pages relevant to the requested website.',

    '',

    '==================================================',
    '5. SMART COMPONENT SELECTION',
    '==================================================',

    'Use only the supplied BlockNest component library.',

    'The available library IDs are listed at the end of this prompt.',

    'All library IDs are case-sensitive.',

    'Use each library ID exactly as provided.',

    'Never invent component IDs.',

    'Never modify component ID names.',

    'Never use external component libraries.',

    'Choose the best available components according to the website requirement.',

    'Use suitable components, sections and blocks for:',

    '- Hero sections',
    '- Headings',
    '- Paragraphs',
    '- Images',
    '- Buttons',
    '- Features',
    '- Services',
    '- Product collections',
    '- Product details',
    '- Shopping cart',
    '- Checkout',
    '- Image galleries',
    '- Portfolios',
    '- Testimonials',
    '- Frequently asked questions',
    '- Contact forms',
    '- Pricing information',
    '- Team information',
    '- Call-to-action sections',
    '- Footer sections',

    'Do not use every available component unnecessarily.',

    'Choose components that create a coherent visual experience.',

    'Each section must have a clear business purpose.',

    'Avoid placing multiple hero sections on the same page unless specifically requested.',

    'Avoid repeating identical section layouts excessively.',

    'Prefer simple components when a complex template contains unrelated placeholder content.',

    'Heading, text and button fields only update matching elements inside the selected template.',

    'If a template does not support a required field, use a separate compatible component.',

    '',

    '==================================================',
    '6. E-COMMERCE WEBSITE RULES',
    '==================================================',

    'Apply this section only when the website requires online purchasing.',

    'If the requirement includes selling products online, generate a complete shopping experience.',

    'Include the following pages and live components:',

    'Home page:',
    'filename: index.html',
    'Use appropriate hero, benefits, collection and call-to-action sections.',

    'Shop page:',
    'filename: shop.html',
    'Required component: Components/store/product-list',

    'Product details page:',
    'filename: product.html',
    'Required component: Components/store/product-detail',

    'Cart page:',
    'filename: cart.html',
    'Required component: Components/store/cart',

    'Checkout page:',
    'filename: checkout.html',
    'Required component: Components/store/checkout',

    'Additional supported store components include:',

    'Components/store/card',
    'Components/store/price',
    'Components/store/add',

    'Use additional store components only where appropriate.',

    'Use the store components for dynamic product information.',

    'Never replace live store components with static HTML product cards.',

    'Never create decorative checkout forms as substitutes for the live checkout component.',

    'Never hardcode product prices.',

    'Never hardcode inventory quantities.',

    'Never hardcode product availability.',

    'Never hardcode checkout totals.',

    'Never hardcode payment methods or extra charges.',

    'Product data, prices, images, stock and payment settings are supplied by the connected store backend.',

    'Use the generated brand accent for store action buttons.',

    'Create a clear customer journey from homepage to product discovery, product details, cart and checkout.',

    'Add relevant informational pages according to the business.',

    '',

    '==================================================',
    '7. NON-E-COMMERCE WEBSITE RULES',
    '==================================================',

    'If online purchasing is not required, do not automatically add a shopping cart or checkout.',

    'For service businesses, prioritize services, benefits, expertise and contact actions.',

    'For portfolios, prioritize projects, skills, experience, galleries and contact information.',

    'For corporate websites, prioritize company information, solutions, services and business enquiries.',

    'For automobile dealerships, determine whether the user requires online purchasing or vehicle enquiries.',

    'If a dealership requires enquiries, use relevant vehicle showcases and contact actions.',

    'If a dealership requires direct online purchasing, use the supported live store components.',

    'For restaurants, prioritize menu information, location details when supplied and relevant contact actions.',

    'For real estate websites, prioritize property presentation and enquiry actions.',

    'For SaaS websites, prioritize features, benefits, use cases, pricing information when supplied and relevant calls to action.',

    'For landing pages, prioritize one clear conversion goal.',

    'Choose appropriate functionality based on the user requirement.',

    'Never claim unsupported booking, reservation, payment, authentication or database integrations are operational.',

    '',

    '==================================================',
    '8. CONTENT GENERATION',
    '==================================================',

    'Generate meaningful, professional and business-specific content.',

    'Write content according to the target audience.',

    'Use the language requested by the user.',

    'Use natural, clear and concise writing.',

    'Create meaningful headings and subheadings.',

    'Create relevant call-to-action labels.',

    'Avoid Lorem Ipsum.',

    'Avoid generic filler content.',

    'Avoid meaningless marketing sentences.',

    'Do not invent customer testimonials.',

    'Do not invent customer reviews.',

    'Do not invent sales statistics.',

    'Do not invent awards or certifications.',

    'Do not invent product specifications.',

    'Do not invent business addresses or phone numbers.',

    'Do not invent discounts or guarantees.',

    'Use verified information provided in the website requirement.',

    'When information is missing, use appropriate general copy without making false factual claims.',

    'Keep content suitable for the selected component layout.',

    '',

    '==================================================',
    '9. IMAGE AND MEDIA RULES',
    '==================================================',

    'Never leave or reference default template images.',

    'Use the USER SUPPLIED IMAGES below (or HTTPS image URLs supplied in the website requirement) via image or images.',

    ...(suppliedImages.length
      ? [
        '',
        'USER SUPPLIED IMAGES (use these exact URLs in block image / images fields):',
        ...suppliedImages.map(
          (img, idx) =>
            `${idx + 1}. ${img.url}${img.name ? ' (' + img.name + ')' : ''}`
        ),
        ''
      ]
      : [
        'If no image URL is supplied, omit image/images so BlockNest renders clean branded visual placeholders instead of unrelated stock photos.'
      ]),

    'Never invent image URLs.',

    'Never generate broken image links.',

    'Provide meaningful alt / alts text for supplied images.',

    'Keep image selection consistent with the business and brand identity.',

    'Product images must come from the connected product catalog.',

    '',

    '==================================================',
    '10. ADMIN DASHBOARD AND BUSINESS DATA',
    '==================================================',

    'BlockNest automatically provides a protected admin dashboard at /admin.',

    'The admin dashboard receives the website brand configuration.',

    'Choose branding that works consistently across the storefront and dashboard.',

    'Do not generate an admin page in the public website.',

    'Do not generate public login pages.',

    'Do not generate public registration pages.',

    'Do not generate public dashboard pages.',

    'Do not expose administrative credentials.',

    'Do not include database credentials or API keys.',

    'Do not include private business information.',

    'The existing backend manages supported business functionality.',

    'Administration, products, customers, inventory, payments and orders remain separate from the design JSON.',

    'Never include business data that must remain dynamic inside static design content.',

    '',

    '==================================================',
    '11. SUPPORTED JSON STRUCTURE',
    '==================================================',

    'Return exactly one valid JSON object.',

    'Use the following structure as a schema reference.',

    'Replace every placeholder with an appropriate valid value.',

    JSON.stringify(
      {
        format: 'blocknest/v1',

        brand: {
          name: '<generated business name>',
          accent: '<primary brand hex color>',
          secondary: '<secondary accent hex color>',
          muted: '<soft section tint hex color>',
          card: '<card surface hex color>',
          border: '<subtle border hex color>',
          ink: '<main text hex color>',
          surface: '<main background hex color>',
          type: '<modern or editorial>'
        },

        pages: [
          {
            title: '<page title>',

            filename: 'index.html',

            blocks: [
              {
                id: '<exact library ID>',
                heading: '<primary heading>',
                headings: ['<heading 1>', '<heading 2>', '<heading 3>'],
                text: '<primary description>',
                texts: ['<paragraph 1>', '<paragraph 2>', '<paragraph 3>'],
                button: '<primary button label>',
                buttons: ['<primary CTA>', '<secondary CTA>'],
                href: '<existing page filename>',
                hrefs: ['<page 1.html>', '<page 2.html>'],
                image: '<supplied image URL>',
                images: ['<supplied image URL 1>', '<supplied image URL 2>'],
                alt: '<image description>',
                background: '<section background hex color>',
                color: '<section text hex color>',
                accent: '<primary button/highlight hex color>',
                secondary: '<secondary button/highlight hex color>',
                cardBackground: '<card background hex color>',
                borderColor: '<card border hex color>'
              }
            ]
          }
        ]
      },
      null,
      2
    ),

    'The structure above demonstrates the supported properties.',

    'Do not copy placeholder values into the final output.',

    'Generate actual business-specific values.',

    'Create the appropriate number of pages and blocks.',

    'Do not include angle brackets or placeholder instructions in generated values.',

    '',

    '==================================================',
    '12. STRICT JSON VALIDATION RULES',
    '==================================================',

    'The root object must contain only:',

    '- format',
    '- brand',
    '- pages',

    'The format property must be exactly blocknest/v1.',

    'The brand object may contain:',

    '- name (required)',
    '- accent (required)',
    '- ink (required)',
    '- surface (required)',
    '- type (required: modern or editorial)',
    '- secondary (optional hex color for secondary buttons & highlights)',
    '- muted (optional hex color for alternating sections)',
    '- card (optional hex color for card surfaces)',
    '- border (optional hex color for subtle borders)',

    'The brand type must be either modern or editorial.',

    'Each page must contain only:',

    '- title',
    '- filename',
    '- blocks',

    'Each block must have an id.',

    'Each block may contain only these supported properties:',

    '- id',
    '- heading',
    '- headings (array of strings for multi-heading/multi-card sections — populate all headings so no default template text remains)',
    '- text',
    '- texts (array of strings for multi-paragraph/multi-card sections)',
    '- button',
    '- buttons (array of strings for multi-button sections)',
    '- href',
    '- hrefs (array of internal .html or #anchor strings)',
    '- image (HTTPS URL or /api/media/<id>/content)',
    '- images (array of image URLs for multi-image sections)',
    '- alt',
    '- alts (array of strings)',
    '- background',
    '- color',
    '- accent',
    '- secondary',
    '- cardBackground',
    '- borderColor',

    'String fields must be strings and array fields (headings, texts, buttons, hrefs, images, alts) must be arrays of strings.',

    'Every block id must exist in the supplied library.',

    'Omit unused optional properties.',

    'Never use null values.',

    'Never use empty strings.',

    'Never include unsupported properties.',

    'Never include nested components inside a block.',

    'Never include children arrays inside a block.',

    'Never include custom CSS properties.',

    'Never include raw HTML.',

    'Never include JavaScript.',

    'Never include executable code.',

    'Never include tracking IDs.',

    'Never include credentials.',

    'Every color must be a valid six-digit hexadecimal color.',

    'Every text field must contain at most 800 characters.',

    'Every brand name must contain at most 80 characters.',

    'Every image URL must contain at most 500 characters.',

    'Every href must reference an existing internal HTML page or a valid anchor.',

    'Use no external navigation URLs.',

    'Do not generate Markdown.',

    'Do not generate code fences.',

    'Do not provide explanations outside the JSON object.',

    '',

    '==================================================',
    '13. FINAL QUALITY CHECK',
    '==================================================',

    'Before returning the final response, verify the following:',

    '- The website matches the user requirement.',
    '- The branding matches the business.',
    '- All colors are valid.',
    '- All required pages are present.',
    '- All pages have unique filenames.',
    '- The first page is index.html.',
    '- All navigation links have valid destinations.',
    '- All component IDs exist in the supplied library.',
    '- Every block uses supported properties only.',
    '- All required live shopping components exist when applicable.',
    '- No unrelated shopping components appear on non-commerce websites.',
    '- No fake testimonials or unsupported claims are included.',
    '- No private information is exposed.',
    '- The complete response is valid JSON.',
    '- The design is coherent and responsive.',
    '- The output is compatible with BlockNest visual editing.',

    '',

    '==================================================',
    '14. AVAILABLE BLOCKNEST COMPONENT LIBRARY',
    '==================================================',

    'Total available library items: ' + catalogSize,

    'Use only the following exact case-sensitive IDs:',

    '',

    ...library.keys(),

    '',

    '==================================================',
    'FINAL OUTPUT INSTRUCTION',
    '==================================================',

    'Generate the complete website according to the supplied business requirement.',

    'Return one valid blocknest/v1 JSON object only.',

    'Do not include Markdown, explanations or code fences.'

  ].join('\n');
}

/* =========================================================
   4. UPDATE TEXT INSIDE COMPONENTS
========================================================= */

function put(node, selector, value) {
  const target = node.matches(selector)
    ? node
    : node.querySelector(selector);

  if (!target || !value) return;

  putElementText(target, value);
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