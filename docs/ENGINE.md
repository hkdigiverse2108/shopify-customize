# React and the canvas

BlockNest exposes a small plain JavaScript interface in [core.js](../frontend/src/engine/core.js). React renders the surrounding panels and the overlay. The frame owns page elements, layout, scroll and browser state. No React component renders inside the edited document.

## Lifecycle

```js
const engine = mount(iframe, { fetchPage: (id, signal) => getPage(api, id, signal), onKey });
const unsubscribe = engine.subscribe((type, payload) => handleEvent(type, payload));

await engine.loadPage('index');
engine.dispatch('inspect', nodeId);
const snapshot = engine.serialize();

// On unmount
unsubscribe();
engine.destroy();
```

Use the page service for digest-checked templates and owner-scoped saved documents. The iframe must have exactly `sandbox="allow-same-origin"`. It does not have script, form, popup or top-navigation privileges. The Vite app and the production bundle keep Bootstrap inside the frame. [useCanvas.js](../frontend/src/hooks/useCanvas.js) owns the live instance and forwards keyboard events from the frame to the shell.

| Method | Contract |
| --- | --- |
| `mount(frame, options)` | Accepts an iframe, a page service taking a page ID and AbortSignal, and an onKey handler. Returns a controller. |
| `subscribe(fn)` | Receives an event type and payload. Returns an unsubscribe callback. |
| `loadPage(id)` | Cancels pending work, detaches the previous document and observers, installs a prepared snapshot, and indexes the new DOM. Loading failures emit an error. |
| `dispatch(type, data)` | Sends a command. `inspect` accepts an ID and scrolls to the element. `hover` accepts an ID or null. `preview` and `hidden` take booleans. `measure` refreshes geometry. |
| `serialize()` | Returns the current document with doctype and without the frame policy marker, editing attributes or temporary reveal overrides. This is for the source tray. Export packaging is scheduled for Phase F. |
| `destroy()` | Aborts outstanding work, disconnects observers, removes document listeners, clears subscribers and releases the document. |

## Editing commands

The five controller methods stay unchanged. [useCanvas](../frontend/src/hooks/useCanvas.js) owns the controller. React dispatches these commands to the active [session](../frontend/src/engine/session.js). Never store an iframe node in a React model.

| Command | Payload or effect |
| --- | --- |
| `insert` | Pass `{ item: { type, id, label }, position }`. The type is Components, Blocks or Sections. Use `{ type: 'blank' }` for a new section. Positions are before, inside, after and end. Returns success or failure. |
| `drag` | Pass the pointer event immediately, with an optional catalog item or resize handle. The controller captures the pointer on its original surface. The event is never queued in React state. |
| `designer`, `inspectHover` | Toggle free positioning or select the hovered node. The engine handles trailing clicks from completed and cancelled drags. |
| `up`, `down`, `clone`, `delete` | Act on the selection. React asks for confirmation before issuing delete. |
| `text`, `format`, `finish` | Begin editing, run a formatting command with an optional value, then finish. Pass true to finish to cancel. |
| `html`, `markup` | Read inner markup or validate and apply a basic text fragment. Applying returns true or an error message. |
| `undo`, `redo` | Move the history cursor, restore the affected DOM nodes and refresh the selection. |

[Selection](../frontend/src/engine/selection.js) watches for changes to the document and the selected element. [Pointer handling](../frontend/src/engine/dnd.js) converts display pixels to iframe pixels, supports edge scrolling and delegates valid positions to [placement](../frontend/src/engine/placement.js). [History](../frontend/src/engine/undo.js) stores up to 100 completed commands per document. A command preserves parent, next sibling, sizing or content as appropriate. The clean checkpoint is the loaded version until persistent saving is implemented.

## Inspector commands

[Inspector](../frontend/src/features/properties/Inspector/Inspector.jsx) uses the same dispatch function as the canvas toolbar. Pass the ID from the most recent inspection. Each write rechecks that the node is still selected and connected. Request fresh descriptors after a change. Conditional fields can appear or disappear.

```js
const context = {scope: 'element', state: 'normal', width: 767.98};
const model = engine.dispatch('properties', {id, context, variables: false});
if (!model.error) {
  const size = model.fields.find(f => f.common && f.key === 'font-size');
  const result = engine.dispatch('property', {id, context, field: size.id, value: '32px'});
  if (result !== true) showError(result);
}
```

| Command | Fields in addition to id and context |
| --- | --- |
| `properties` | Set `variables` to true to include editable Bootstrap variables. Returns fields, component, list, classes, available class scopes, CSS and optional provider details. On failure returns an object with an error message. |
| `property` | Use the field ID and a string value, or a boolean for toggles and checkboxes. An empty string resets a style override. |
| `declarations` | Pass the entire set of supported declarations for the current selector and breakpoint as `value`. Missing declarations clear existing overrides. Invalid input rolls back the batch. |
| `collection` | Use action add, remove, activate, up, down, text, href, src, value or grid, a zero-based index, and a value where relevant. A grid edit also takes a breakpoint in `field`. |
| `variable` | Pass a variable key from the model and a value. This changes a root rule in the current page. |
| `animate` | Replay the selected node's animation without committing a history record. |

Scope is `element`, `inline` or a class from the model including its leading dot. States are normal, hover, active and even. Width is 0 or one of 1399.98, 1199.98, 991.98, 767.98 and 575.98 in CSS pixels. Inline edits use normal and 0. A successful write returns true. A rejected command returns a message suitable for a field error.

[Transactions](../frontend/src/engine/properties/transaction.js) retain changed nodes and the previous and next stylesheet rule sets. The [style module](../frontend/src/engine/properties/styles.js) owns the iframe stylesheet and web font links. Serialization materializes the generated CSS in `#vvvebjs-styles`. Preview snapshots the pre-interaction source and restores original slides and temporary classes on exit. Local widget renderers live in the host, outside the script-free canvas.

## Persistence and library commands

The [document hook](../frontend/src/hooks/useDocuments.js) calls the [account service](../frontend/src/services/content.js). The engine never fetches or saves an account record directly. The [storage module](../frontend/src/engine/storage.js) prepares snapshots and restores CSS and preset state.

| Command | Data and effect |
| --- | --- |
| `capture` | Commit inline editing and return HTML, structured style rules, a preset ID and the local history revision. Only HTML, rules and the preset go into the request body alongside server metadata. |
| `checkpoint` | Pass the local revision captured before a successful save. A newer edit stays dirty. This revision is independent of the MongoDB revision used to detect conflicting writes. |
| `captureBlock` | Return one selected element as HTML and the applicable style rules. Insertion passes the saved record in `item.saved`. The engine remaps colliding IDs, local references and element rule owners. |
| `preset` | Pass `gold-dark`, `marcellus` or an empty string to reset the page style. The change is undoable. |
| `reorder` | Pass `{source, target, after}` using two different top-level node IDs. Move through the normal drop and history path. |
| `gallery` | Pass `{urls}` for a Gallery selection. Add all chosen images in one undo transaction. |

## Events

| Event | Data |
| --- | --- |
| `loading`, `ready`, `error` | Requested ID, loaded title or failure message |
| `record` | Metadata for the active saved document or null for a built-in template |
| `tree` | Nested plain records with ID, parent ID, HTML tag, display name and children |
| `inspection` | Current element descriptor with attributes, text excerpt, dimensions, computed properties and path |
| `geometry` | Selected and hovered rectangles in unscaled viewport coordinates. React applies the current zoom outside the document. |
| `history` | Undo and redo availability, labels, dirty state and revision |
| `drag` | Pointer coordinates, insertion rectangle and destination or null when ended |
| `editing`, `format`, `revealOff` | Inline editing state, active formatting and a request to stop showing hidden elements |
| `navigate`, `notice` | Local preview page ID or a non-blocking message |

IDs belong to the currently loaded document. Keep DOM references inside the engine. The registry uses a WeakMap for stable IDs within that document. A MutationObserver rebuilds the tree after structural or text changes, and a ResizeObserver updates measurements. The outline lives outside the iframe, so it does not become part of the page markup.

## Scope and security

Template JSON is checked against its SHA-256 manifest in a secure browser context such as localhost or HTTPS. Private pages pass through [server-side parsing](../backend/src/helper/markup.js), an HTML allowlist, resource checks and structured style validation. Saved preview routes return JSON. Never serve those records as top-level HTML on the application origin.

The page service rejects active constructs and extracts inline declarations for restoration through the iframe CSSOM. The engine installs a restrictive content policy and intercepts links, drops and form submissions. Link previews resolve local filenames in the current saved folder before falling back to the template catalog. Uploaded media URLs are owner-checked. The page cannot execute scripts. External images and optional Google fonts can still contact their respective hosts.

Manual markup uses DOMPurify and additional validation. An optional provider preview uses a separate sandbox for allowed maps and video players. AI and source editing pass through authenticated server validation before insertion. The snapshot loader alone cannot establish that untrusted HTML is safe.

## Phase F · Source and export

| Operation | Contract |
| --- | --- |
| `dispatch('source')` | Returns editable `html`, author `css`, selected `element` markup, history `revision` and selection `id`. Generated rules and the preset link are managed by the inspector. |
| `dispatch('applySource', {mode, source, revision, id})` | Use [applyCode](../frontend/src/services/tools.js) to submit the buffer for validation first. The engine accepts `page`, `css`, `append` and `replace`. Returns true or an error message. |
| `dispatch('capture')` | Includes the independent CSS buffer alongside page HTML, rules, preset and revision. The API checks the saved record revision separately. |
| `serialize()` | Read a complete document for the HTML viewer and export. It includes materialized styles. Never load the exported runtime back into the editing iframe. |

[Source transactions](../frontend/src/engine/source.js) keep the existing document, head and body objects, preserving event listeners. Undo restores prior child nodes. The history revision rejects stale requests. A fragment also requires an unchanged selection, a single root, permitted placement and unique target IDs. A text undo inside CodeMirror changes the buffer. After Apply, canvas undo reverses the transaction.

[Output generation](../frontend/src/engine/export/page.js) builds a detached document. Interactive preview uses a separate `allow-scripts` iframe without same-origin permission. Only fixed runtime paths are inserted. Closing or disabling the preview discards that frame. The editing frame retains its script prohibition. [Asset resolution](../frontend/src/engine/export/assets.js) uses an injected reader. Only the network services read same-origin files or authenticated media. Exported files are outside BlockNest access control.

## GitHub Studio live source

The engine emits **inlineSource** with the selected element markup after a text input. It clears the value on commit or cancellation. CodeView removes the temporary contenteditable attribute and displays the JSX without modifying the canvas. The read-only **designSnapshot** command returns the last committed design tree with current styles and preset. It does not finish a text edit. The full project regenerates after a revision change. Publishing explicitly finishes the current edit before collecting files.
