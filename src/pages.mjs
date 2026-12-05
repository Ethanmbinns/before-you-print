import {head,desk,logo,footh} from './shell.js';
export const workbench=()=>head('Before You Print — Label fit workbench')+`
<header><a class="brand" href="./">${logo} Before You Print</a><nav><a href="#evidence">Sources</a><a href="#assistant" data-open>Agent desk ↗</a></nav></header>
<main><div class="intro"><div><p class="eyebrow">Packaging preflight</p><h1>Label fit workbench<span>.</span></h1><p>Check your artwork against the bottle and the printer’s cut before committing to a run.</p></div></div>
<div class="workspace"><section class="stage" aria-label="Bottle preview"><div class="stagehead"><strong>Bottle study</strong><span id="viewLabel">Illustrative preview</span></div>
<div class="drawing"><canvas id="bottle" width="900" height="560" role="img" aria-label="Amber sample bottle with a citrus wash label"></canvas></div>
<div class="rotate"><label for="turn">Rotate bottle</label><input id="turn" type="range" min="-150" max="150" value="0"><output id="angle">0°</output></div></section>
<section class="settings"><h2>Proof setup</h2><label for="bottles">Bottle profile</label><select id="bottles"><option>Studio 100 · short</option></select>
<label for="dies">Printer’s cut</label><select id="dies"><option>Studio wrap · 110 × 52 mm</option></select>
<div class="arthead"><h3>Trimmed artwork</h3><label class="upload" for="upload">Load image ↗</label><input id="upload" class="file" type="file" accept="image/png,image/jpeg,image/webp"></div>
<div class="artrow"><canvas id="thumb" width="165" height="78" role="img" aria-label="Artwork thumbnail"></canvas><div><strong id="artname">Citrus Rind</strong><small id="artinfo">Sample artwork · PNG/JPG/WebP accepted</small></div></div>
<div class="dims"><label>Width <span>mm</span><input id="artW" type="number" step="0.1" min="1" max="250" value="110"></label><label>Height <span>mm</span><input id="artH" type="number" step="0.1" min="1" max="250" value="52"></label></div>
<button class="primary" id="inspect" disabled>Check label fit <span>↗</span></button><p class="muted" id="status" role="status">Reads two demo suppliers with your permission.</p></section></div>
<section id="result" class="result" aria-live="polite" hidden><div><p class="eyebrow" id="resultk"></p><h2 id="resultTitle"></h2><p id="resultText"></p></div><div id="resultActions"></div></section>
<section id="evidence"><div class="sectionhead"><h2>Measurement sources</h2><span id="evidenceStatus">Awaiting inspection</span></div><div id="sources" class="sources"></div><p class="publisher-link"><a href="https://github.com/Ethanmbinns/before-you-print/releases/download/v1.0.0/before-you-print-wordpress.zip">Publish your own bottle catalogue · WordPress plugin ↓</a></p></section>
${desk}</main>${footh}
<dialog id="consent"><h2>Read supplier measurements?</h2><p>The browser loads the two public agent networks below and asks each for its demo catalogue. Artwork stays on this device.</p><ul id="hosts"></ul><div class="dialogactions"><button id="cancel">Cancel</button><button class="primary" id="allow">Read both catalogues</button></div></dialog>
<script type="module" src="app.js"></script><script type="module" src="assistant.js"></script></body></html>`;
export const peer=(site,config)=>head(site.name+' — Supplier catalogue')+`
<header><a class="brand" href="./">${logo} ${site.name}</a><nav><a href="${config.home}">Open workbench ↗</a></nav></header>
<main class="peer"><p class="eyebrow">Independent demo supplier</p><h1>${site.kind==='bottle'?'Bottle profiles':'Print catalogue'}<span>.</span></h1><p class="lead">${site.kind==='bottle'?'Measurements for the straight-sided area where a rectangular label can sit.':'Rectangular die sizes and required artwork bleed, measured from the trim line.'}</p>
<section class="catalog"><div class="sectionhead"><h2>Published specifications</h2><span id="revision"></span></div><div id="records"></div></section>
${site.kind==='bottle'?`<section class="edition"><h2>Try a supplier revision</h2><p>Change the short bottle’s usable height in a shareable sample edition. The published base catalogue stays available to other visitors.</p><label for="wall">Straight-wall height (mm)</label><input type="number" id="wall" min="20" max="90" step="0.1" value="48"><button id="publish" class="primary">Create sample edition</button><p id="saved" role="status"></p><a id="return" hidden>Inspect this edition in the workbench ↗</a></section>`:''}
<a href="catalogue.json">View base catalogue JSON ↗</a> · <a href="agent-manifest.json">Agent manifest ↗</a>
${desk}</main>${footh}<script type="module" src="peer.js"></script><script type="module" src="assistant.js"></script></body></html>`;
