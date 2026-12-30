import { useState, useMemo } from 'react';

import {
  Copy,
  Check,
  Sparkles,
  Eye,
  FolderPlus,
  Undo2,
  ExternalLink,
  ImagePlus,
  X
} from 'lucide-react';

import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import { useEditor } from '../../../context/EditorContext';

import {
  catalogSize,
  designPrompt,
  parseBlueprint
} from '../../../services/blueprint';

import {
  readBrand,
  cleanFolder
} from '../../../services/websiteImport';

import { accept } from '../../../services/generate';

import styles from './Upload.module.css';

export function PromptImport({
  initial = '',
  close,
  run,
  busy
}) {
  const ctx = useEditor();

  /* =========================================
     UNIVERSAL WEBSITE REQUIREMENT
  ========================================= */

  const [brief, describe] = useState('');

  const [input, change] = useState(initial);

  const [copied, mark] = useState(false);

  const [pages, show] = useState([]);

  const [index, select] = useState(0);

  const [folder, set] = useState('Imported website');

  const [saved, finish] = useState(null);

  const [brand, style] = useState(null);

  const [userImages, setUserImages] = useState([]);

  const [imageUrlInput, setImageUrlInput] = useState('');

  /* =========================================
     DYNAMIC PROMPT GENERATION
  ========================================= */

  const prompt = useMemo(
    () => designPrompt(brief, userImages),
    [brief, userImages]
  );

  async function handleImageUpload(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';

    if (!files.length) return;

    const added = [];

    for (const file of files.slice(0, 12 - userImages.length)) {
      const body = new FormData();
      body.append('folder', folder || 'Imported website');
      body.append('file', file, file.name);
      const row = await ctx.documents.api('media', 'POST', body);
      added.push({
        url: '/api/media/' + row._id + '/content',
        name: file.name
      });
    }

    if (added.length) {
      setUserImages(prev => [...prev, ...added].slice(0, 12));
      mark(false);
    }
  }

  function addImageUrl() {
    const raw = imageUrlInput.trim();

    if (
      !/^https:\/\/\S+$/.test(raw) &&
      !/^\/api\/media\/[a-f0-9]{24}\/content$/.test(raw)
    ) {
      throw new Error(
        'Enter a valid HTTPS image URL or /api/media/<id>/content path.'
      );
    }

    if (userImages.some(item => item.url === raw)) {
      setImageUrlInput('');
      return;
    }

    setUserImages(prev => [
      ...prev,
      { url: raw, name: raw.split('/').pop()?.split('?')[0] || 'Custom image' }
    ].slice(0, 12));
    setImageUrlInput('');
    mark(false);
  }

  function removeImage(url) {
    setUserImages(prev => prev.filter(item => item.url !== url));
    mark(false);
  }

  /* =========================================
     HANDLE WEBSITE DESCRIPTION
  ========================================= */

  function handleBriefChange(event) {
    describe(event.target.value);
    mark(false);
  }

  /* =========================================
     COPY UNIVERSAL AI PROMPT
  ========================================= */

  async function copyPrompt() {
    if (!navigator.clipboard?.writeText) {
      throw new Error(
        'Clipboard access is unavailable. Select and copy the prompt manually.'
      );
    }

    await navigator.clipboard.writeText(prompt);

    mark(true);
  }

  /* =========================================
     HANDLE AI JSON RESPONSE
  ========================================= */

  function handleResponseChange(event) {
    change(event.target.value);

    show([]);

    select(0);

    style(null);

    finish(null);
  }

  /* =========================================
     CREATE UNIQUE WEBSITE FOLDER
  ========================================= */

  function createUniqueFolder(name) {
    const baseName = cleanFolder(
      name || 'Imported website'
    );

    const existingFolders = new Set(
      (ctx.documents.pages || [])
        .map(page => page.folder?.toLowerCase())
        .filter(Boolean)
    );

    for (const item of ctx.documents.folders || []) {
      if (item.area === 'pages' && item.folder) {
        existingFolders.add(item.folder.toLowerCase());
      }
    }

    let folderName = baseName;

    let count = 2;

    while (
      existingFolders.has(folderName.toLowerCase())
    ) {
      const suffix = ' ' + count;

      folderName =
        baseName
          .slice(0, 48 - suffix.length)
          .trim() + suffix;

      count++;
    }

    return folderName;
  }

  /* =========================================
     VALIDATE AND PREVIEW WEBSITE
  ========================================= */

  async function previewDesign() {
    if (!input.trim()) {
      throw new Error(
        'Please paste the AI-generated JSON response.'
      );
    }

    select(0);

    show([]);

    const rows = await parseBlueprint(
      input,
      ctx.documents.api,
      userImages
    );

    if (!rows || !rows.length) {
      throw new Error(
        'No valid website pages were found.'
      );
    }

    const theme = readBrand(input);

    style(theme);

    const websiteName =
      theme?.name || 'Imported website';

    const folderName =
      createUniqueFolder(websiteName);

    set(folderName);

    show(rows);
  }

  /* =========================================
     CREATE EDITABLE WEBSITE
  ========================================= */

  async function createWebsite() {
    if (!folder.trim()) {
      throw new Error(
        'Please enter a website folder name.'
      );
    }

    if (!pages.length) {
      throw new Error(
        'Please preview your website first.'
      );
    }

    const result = await accept(
      ctx,
      null,
      'site',
      pages,
      folder.trim(),
      brand
    );

    finish(result);
  }

  /* =========================================
     OPEN CREATED WEBSITE
  ========================================= */

  function openWebsite() {
    if (!saved?.first) return;

    close();

    ctx.layout.chooseTab('Pages');

    ctx.openPage(saved.first, false);
  }

  /* =========================================
     UNDO WEBSITE CREATION
  ========================================= */

  async function undoWebsite() {
    if (!saved?.id) return;

    const confirmed = window.confirm(
      'Undo creation of this website and remove its newly created pages?'
    );

    if (!confirmed) return;

    await ctx.documents.api(
      'admin/projects/undo',
      'POST',
      {
        id: saved.id
      }
    );

    await ctx.documents.refresh();

    finish(null);
  }

  /* =========================================
     SUCCESS SCREEN
  ========================================= */

  if (saved) {
    return (
      <>
        <h3>
          <Check size={20} />
          {' '}Website created successfully
        </h3>

        <p>
          <strong>
            {brand?.name || folder}
          </strong>
        </p>

        <p>
          {pages.length}{' '}
          {pages.length === 1 ? 'page' : 'pages'}
          {' '}created successfully.
        </p>

        <p>
          Website folder — {folder}
        </p>

        <p>
          Your website is ready for visual editing
          inside BlockNest.
        </p>

        <Button
          disabled={busy}
          onClick={openWebsite}
        >
          <ExternalLink size={16} />

          Open website editor
        </Button>

        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => run(undoWebsite)}
        >
          <Undo2 size={16} />

          Undo website creation
        </Button>
      </>
    );
  }

  /* =========================================
     UNIVERSAL PROMPT INTERFACE
  ========================================= */

  return (
    <>
      {/* Website requirement */}

      <label>
        1. Describe your website

        <textarea
          name="siteBrief"
          aria-label="Website description"
          rows={5}
          maxLength={4000}
          value={brief}
          disabled={busy}
          placeholder="Describe what you want to build, your business, products, target audience, required features and preferred design..."
          onChange={handleBriefChange}
        />
      </label>

      <small>
        {brief.length}/4000 characters
      </small>

      <p>
        Create any website using your existing
        BlockNest component library.
        Colors, branding, typography, layouts and
        pages can be selected automatically by AI
        according to your requirements.
      </p>

      <small>
        Leave the description empty to copy
        a reusable universal prompt.
      </small>

      {/* Optional user images */}

      <div className={styles.drop}>
        <label>
          <ImagePlus size={15} />{' '}
          Your images (optional — included in prompt &amp; preview)

          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            multiple
            disabled={busy || userImages.length >= 12}
            onChange={event => run(() => handleImageUpload(event))}
          />
        </label>

        <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
          <input
            type="url"
            aria-label="Custom image URL"
            value={imageUrlInput}
            disabled={busy || userImages.length >= 12}
            placeholder="Or paste https://... image URL"
            onChange={event => setImageUrlInput(event.target.value)}
          />
          <Button
            type="button"
            variant="secondary"
            disabled={busy || !imageUrlInput.trim() || userImages.length >= 12}
            onClick={() => run(addImageUrl)}
          >
            Add URL
          </Button>
        </div>

        {userImages.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
            {userImages.map(img => (
              <div
                key={img.url}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 8px',
                  border: '1px solid var(--line)',
                  borderRadius: '6px',
                  background: 'var(--canvas)'
                }}
              >
                <img
                  src={img.url}
                  alt={img.name}
                  style={{ width: '28px', height: '28px', objectFit: 'cover', borderRadius: '4px' }}
                />
                <span style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {img.name}
                </span>
                <button
                  type="button"
                  aria-label={'Remove ' + img.name}
                  disabled={busy}
                  onClick={() => removeImage(img.url)}
                  style={{ background: 'transparent', border: 0, cursor: 'pointer', color: 'var(--subtle)' }}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Copy prompt button */}

      <Button
        variant="secondary"
        disabled={busy}
        onClick={() => run(copyPrompt)}
      >
        {copied ? (
          <Check size={16} />
        ) : (
          <Copy size={16} />
        )}

        {copied
          ? 'Prompt copied'
          : 'Copy AI prompt'}

        {' '}· {catalogSize} library items
      </Button>

      {/* Dynamic prompt preview */}

      <details open>
        <summary>
          <Sparkles size={15} />

          {' '}View generated prompt
        </summary>

        <textarea
          aria-label="Library prompt"
          rows={8}
          readOnly
          value={prompt}
          onFocus={event =>
            event.target.select()
          }
        />
      </details>

      <p>
        Copy this prompt and paste it into ChatGPT,
        Claude, Gemini or another AI assistant.
        Paste the generated JSON response below.
      </p>

      {/* AI response */}

      <label>
        2. Paste AI response

        <textarea
          aria-label="AI response"
          rows={8}
          value={input}
          disabled={busy}
          maxLength={3600000}
          placeholder={
            '{"format":"blocknest/v1","brand":{...},"pages":[...]}'
          }
          onChange={handleResponseChange}
        />
      </label>

      <small>
        Paste the complete BlockNest JSON response.
        You can also upload it as blocknest.json
        through Upload Code.
      </small>

      {/* Preview button */}

      <Button
        disabled={busy || !input.trim()}
        onClick={() => run(previewDesign)}
      >
        <Eye size={16} />

        {busy
          ? 'Processing...'
          : 'Preview design'}
      </Button>

      {/* Website preview */}

      {pages.length > 0 && (
        <>
          <h3>
            3. Website preview
          </h3>

          {/* Dynamic website information */}

          <p>
            <strong>
              {brand?.name || folder}
            </strong>

            {' '}· {pages.length}{' '}

            {pages.length === 1
              ? 'page'
              : 'pages'}
          </p>

          {/* Dynamic branding */}

          {brand && (
            <div>
              <p>
                <strong>Brand identity</strong>
              </p>

              <p>
                Business name — {brand.name}
              </p>

              <p>
                Typography — {brand.type}
              </p>

              <p>
                Primary color — {brand.accent}
              </p>

              {brand.secondary && (
                <p>
                  Secondary color — {brand.secondary}
                </p>
              )}

              {brand.muted && (
                <p>
                  Muted surface — {brand.muted}
                </p>
              )}

              <p>
                Text color — {brand.ink}
              </p>

              <p>
                Background color — {brand.surface}
              </p>
            </div>
          )}

          {/* Page selector */}

          <label>
            Select page

            <select
              aria-label="Preview page"
              value={index}
              disabled={busy}
              onChange={event =>
                select(Number(event.target.value))
              }
            >
              {pages.map((page, pageIndex) => (
                <option
                  key={page.filename}
                  value={pageIndex}
                >
                  {page.name} — {page.filename}
                </option>
              ))}
            </select>
          </label>

          {/* Sandboxed design preview */}

          {pages[index] && (
            <iframe
              key={pages[index].filename}
              title="Design preview"
              sandbox="allow-same-origin"
              referrerPolicy="no-referrer"
              srcDoc={pages[index].html}
            />
          )}

          <small>
            This is a static design preview.
            After importing, use Browser preview
            to test connected store functionality.
          </small>

          {/* Generated pages list */}

          <details>
            <summary>
              Generated pages ({pages.length})
            </summary>

            <ul>
              {pages.map(page => (
                <li key={page.filename}>
                  {page.name} — {page.filename}
                </li>
              ))}
            </ul>
          </details>

          {/* Admin dashboard information */}

          <p>
            <strong>
              Protected admin dashboard
            </strong>
          </p>

          <p>
            BlockNest provides your website's
            protected /admin dashboard automatically.
          </p>

          <p>
            {brand
              ? 'The dashboard will use your generated brand colors and typography.'
              : 'The dashboard will use the default BlockNest theme.'}
          </p>

          <p>
            Use your creator account to manage
            the website and configure available
            store features.
          </p>

          {/* Dynamic folder name */}

          <Input
            name="importFolder"
            label="4. Website folder name"
            value={folder}
            maxLength={48}
            disabled={busy}
            placeholder="Enter website folder name"
            onChange={event =>
              set(event.target.value)
            }
          />

          <small>
            All generated pages will appear inside
            this folder in the Pages sidebar.
          </small>

          {/* Create editable pages */}

          <Button
            disabled={
              busy ||
              !folder.trim() ||
              !pages.length
            }
            onClick={() => run(createWebsite)}
          >
            <FolderPlus size={16} />

            {busy
              ? 'Creating website...'
              : 'Create editable pages'}
          </Button>
        </>
      )}
    </>
  );
}