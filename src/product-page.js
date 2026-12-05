import {library} from './product-library.js';

const filters=['All products','Packaging','Drinkware','Apparel','Accessories','Stationery','Home','Food','My products'];
function tile(item){
  return `<a class="product-tile" data-category="${item.category}" data-name="${item.name.toLowerCase()}" href="#studio/${item.id}">
    <div class="tile-image tone-${item.tone}"><img src="products/thumbs/${item.id}.webp" alt="" width="400" height="300" decoding="async"></div>
    <div class="tile-name"><strong>${item.name}</strong><span aria-hidden="true">↗</span></div><small>${item.category}</small></a>`;
}
export const productPage=`
<main id="product-studio">
  <section id="product-library">
    <div class="library-heading"><div><h1>Product library</h1><p>Choose a product to try your artwork on, or add your own photos.</p></div>
      <button class="primary add-photos" data-add-photos><b aria-hidden="true">+</b> Add product photos</button></div>
    <div class="library-controls"><div class="category-strip" aria-label="Filter products">${filters.map((v,i)=>`<button data-category-filter="${v}" aria-pressed="${!i}">${v}</button>`).join('')}</div>
      <label class="search-box"><span class="search-icon" aria-hidden="true"></span><input id="product-search" type="search" placeholder="Search products" aria-label="Search products"></label></div>
    <div class="catalogue-heading"><h2 id="category-title">All products</h2><span id="product-count" aria-live="polite">20 products</span></div>
    <div id="product-grid">${library.map(tile).join('')}</div>
    <div id="library-empty" hidden><h3>No matching products</h3><p>Try another name or category.</p><button id="clear-search">Show all products</button></div>
  </section>
  <section id="product-editor" hidden>
    <div class="breadcrumbs"><a href="#product-studio">← Product library</a><span aria-hidden="true">/</span><span id="editor-category"></span></div>
    <div class="editor-head"><h1 id="turn-subject">Product studio</h1><a href="#workbench">Check label fit ↗</a></div>
    <div class="turn-workspace"><section class="turn-stage" aria-label="Product preview">
      <div class="stage-bar"><span id="turn-origin">Product preview</span><span class="drag-hint">Drag to rotate</span><span id="frame-state" hidden></span></div>
      <div id="turn-surface" class="turn-surface"><div id="photo-mat" hidden><canvas id="turn-photo" role="img" aria-label="Current product view"></canvas><canvas id="photo-ink" aria-hidden="true" hidden></canvas><div id="photo-pins"></div></div></div>
      <div class="turn-playback"><button id="spin-play" aria-pressed="false">Play</button><label class="sr-only" for="spin-angle">Rotate product</label><input id="spin-angle" type="range" min="0" max="359" value="0"><output id="spin-position">0°</output></div>
    </section><aside class="turn-tools" aria-label="Product controls">
      <section id="print-tools"><h2>Artwork</h2><div class="print-art-row"><img id="ink-thumb" src="products/tide-club.webp" alt=""><div><strong id="ink-name">Tide Club</strong><small id="ink-sub">Sample artwork</small></div></div>
      <div class="sheet-actions"><label class="file-button" for="ink-upload">Upload design</label><input class="file" id="ink-upload" type="file" accept="image/png,image/jpeg,image/webp"><button id="use-label">Use workbench label</button></div>
      <details><summary>Create new artwork</summary><label>Design brief<input id="ink-brief" maxlength="400" placeholder="e.g. a two-colour coastal badge"></label><div id="ink-live" hidden><label>Private studio code<input type="password" id="ink-code" autocomplete="off"></label><button id="generate-ink">Generate print artwork</button></div><p>Copy the brief into your image tool, then upload the finished design.</p><button id="copy-ink-brief">Copy print prompt</button><textarea id="ink-prompt-fallback" readonly hidden></textarea></details></section>
      <section id="placement-tools"><h2>Placement</h2><div id="library-placement" hidden>
        <div class="field-pair"><label>Print side<select id="shirt-side"><option value="front">Front</option><option value="back">Back</option></select></label>
        <label id="fabric-field">Fabric colour<select id="shirt-colour"><option value="#e6dac3">Natural cotton</option><option value="#29312d">Graphite</option><option value="#899a85">Sage</option></select></label></div>
        <label class="slider-field">Size<input id="shirt-scale" type="range" min="25" max="100" value="84"></label>
        <label class="slider-field">Horizontal<input id="shirt-x" type="range" min="-48" max="48" value="0"></label>
        <label class="slider-field">Vertical<input id="shirt-y" type="range" min="-50" max="50" value="0"></label></div>
      <div id="photo-tools"><div class="sheet-actions"><button id="adjust-view" hidden>Adjust this view</button><button id="pin-design">Place artwork</button><button id="clear-pins" hidden>Remove placement</button></div>
        <label id="ink-finish" hidden>Finish<select id="photo-finish"><option value="normal">Solid label</option><option value="multiply">Fabric ink</option></select></label><p id="pin-help" hidden>Drag the four corners onto the print area. Use the arrow keys for small adjustments.</p>
        <div id="spin-choices" hidden><button id="show-originals">Original photos</button><button id="show-generated">Generated views</button></div><p id="alignment-summary" hidden></p></div></section>
      <section id="generation-tools" hidden><h2>Photo spin</h2><details id="ai-spin-tools"><summary>Generate 15 views</summary>
        <div id="spin-live" hidden><p id="allowance-status" hidden></p><label id="spin-code-label">Private studio code<input type="password" id="spin-code" autocomplete="off"></label>
        <p>Position the design on the front photo. Generate sends up to four photos to OpenAI, then checks the print area in each view. Review any repeated angles or hidden surfaces.</p>
        <div class="sheet-actions"><button id="front-placement">Position on front photo</button><button id="spin-generate" class="primary" disabled>Generate 15 aligned views</button><button id="retry-alignment" hidden>Retry alignment only</button></div></div>
        <p><a href="./products/sage-shirt-proof.webp" target="_blank" rel="noopener">See the finished shirt proof ↗</a></p><details><summary>Import a generated sheet</summary><p id="spin-transfer-help">Use a five-column, three-row sheet with square views.</p><div class="sheet-actions"><button id="copy-prompt">Copy prompt</button><label for="sheet-upload" class="file-button">Load sheet</label><input type="file" class="file" id="sheet-upload" accept="image/jpeg,image/png,image/webp"></div></details></details></section>
      <section id="export-tools"><h2>Export</h2><div class="sheet-actions"><button class="primary" id="view-export">Download view</button><button id="save-sheet">15-view sheet</button><button id="save-frames">15 PNGs</button></div></section>
      <button id="remove-custom" class="subtle-button" hidden>Remove from my library</button>
      <p id="turn-status" role="status"></p>
    </aside></div>
  </section>
</main>
<dialog id="add-product"><form id="add-product-form"><div class="dialog-title"><h2>Add product photos</h2><button class="close-dialog" type="button" aria-label="Close">×</button></div>
<label>Product name<input id="custom-name" maxlength="64" placeholder="e.g. My coffee bag" required></label>
<label for="spin-upload">Product photos</label><input type="file" id="spin-upload" multiple accept="image/jpeg,image/png,image/webp" required><p>Choose 1–15 photos of the same product. JPEG, PNG or WebP, up to 8 MB each.</p>
<fieldset id="front-picker" hidden><legend>Which photo shows the front?</legend><div id="front-strip"></div></fieldset>
<small>Your product is saved in this browser.</small><p id="upload-error" role="status"></p><div class="dialogactions"><button type="button" class="close-dialog">Cancel</button><button class="primary" id="add-to-library">Open in studio</button></div></form></dialog>
<dialog id="remove-product"><h2>Remove this product?</h2><p id="remove-message"></p><div class="dialogactions"><button id="keep-product">Keep product</button><button id="confirm-remove" class="primary">Remove</button></div></dialog>
<section id="walk-panel" aria-labelledby="walk-title" aria-live="polite" hidden><div class="walk-top"><span id="walk-step"></span><button id="walk-close" aria-label="Close walkthrough">×</button></div><h2 id="walk-title"></h2><p id="walk-body"></p><div class="walk-actions"><button id="walk-prev">Back</button><button class="primary" id="walk-next">Next</button></div></section>`;
