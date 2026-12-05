export const productPage = `<main id="product-studio" hidden>
<div class="intro"><p class="eyebrow">Product photography</p><h1>Product turntable<span>.</span></h1><p>Rotate a model or build a spin from photos of your own product.</p></div>
<div class="turn-workspace"><section class="turn-stage" aria-label="Product turntable">
<div class="turn-caption"><strong id="turn-subject">Studio 100</strong><span id="turn-origin">3D model</span></div>
<div class="turn-surface" id="turn-surface"><div class="scene-slot" id="turn-model"></div><div id="photo-mat" hidden><canvas id="turn-photo" role="img" aria-label="Product photo spin"></canvas><img id="photo-ink" alt="" hidden><div id="photo-pins"></div></div></div>
<div class="turn-playback"><button id="spin-play" aria-pressed="false">Play</button><label class="sr-only" for="spin-angle">Turntable position</label><input id="spin-angle" type="range" min="0" max="359" value="0"><output id="spin-position">0°</output></div>
</section><section class="turn-tools"><div class="turn-tabs" aria-label="Preview source"><button id="models-tab" aria-pressed="true">3D library</button><button id="photos-tab" aria-pressed="false">Photo spin</button></div>
<div id="model-tools"><h2>Choose a product</h2><div class="product-choices">
<button data-model="shirt" aria-pressed="true"><strong>Classic T-shirt</strong><small>Front or back print</small></button>
<button data-model="studio" aria-pressed="false"><strong>Studio 100</strong><small>Your workbench label</small></button>
<button data-model="waterbottle" aria-pressed="false"><strong>Steel flask</strong><small>Microsoft · CC0 model</small></button>
<button data-model="avocado" aria-pressed="false"><strong>Cut avocado</strong><small>Microsoft · CC0 model</small></button></div>
<div id="shirt-placement"><label>Print side<select id="shirt-side"><option value="front">Front</option><option value="back">Back</option></select></label><label>Fabric colour<select id="shirt-colour"><option value="#e6dac3">Natural cotton</option><option value="#29312d">Graphite</option><option value="#899a85">Sage</option></select></label>
<label>Print size<input id="shirt-scale" type="range" min="35" max="124" value="84"></label><label>Left / right<input id="shirt-x" type="range" min="-48" max="48" value="0"></label><label>Lower / higher<input id="shirt-y" type="range" min="-60" max="60" value="23"></label><button id="shirt-export">Download shirt mockup ↓</button></div>
<p class="turn-note">Drag the product or use the slider to rotate. Return to the workbench for supplier measurements.</p>
<a href="#workbench">Open label fit workbench →</a></div>
<div id="photo-tools" hidden><h2>Use your product</h2><p>Add 1–15 photos. Start at the front, go clockwise and number the files in that order. For a full turn, photograph every 24°.</p>
<label for="spin-upload" class="file-button">Choose product photos</label><input type="file" id="spin-upload" class="file" accept="image/jpeg,image/png,image/webp" multiple>
<small>JPEG, PNG or WebP · up to 8 MB each</small>
<div class="sheet-actions"><button id="try-tee">Try a T-shirt photo</button><button id="reset-photos" hidden>Use the sample camera</button></div>
<details id="ai-spin-tools"><summary>Make 15 views with image generation</summary>
<p>Generated angles can change unseen details. Review the spin against your originals.</p>
<div id="spin-live" hidden><label>Private studio code<input type="password" id="spin-code" autocomplete="off"></label><p>Generate sends up to four evenly spaced reference photos to OpenAI and uses one paid image edit.</p><button id="spin-generate">Generate 15 views</button></div>
<p id="spin-transfer-help">Use your own image generator with the reference photos and turntable prompt, then load its 5 × 3 sheet here.</p>
<div class="sheet-actions"><button id="copy-prompt">Copy prompt</button><label for="sheet-upload" class="file-button">Load generated sheet</label><input type="file" id="sheet-upload" class="file" accept="image/jpeg,image/png,image/webp"></div>
</details><div id="spin-choices" hidden><button id="show-originals">Original photos</button><button id="show-generated">Generated views</button></div><button id="save-sheet" hidden>Download 15-view sheet ↓</button>
<div class="placement-actions"><button id="pin-design">Place design on this view</button><button id="clear-pins" hidden>Remove placement</button><button id="photo-export" hidden>Download mapped view ↓</button></div><label id="ink-finish" hidden>Photo print finish<select id="photo-finish"><option value="normal">Solid label</option><option value="multiply">Fabric ink · retain shadows</option></select></label><p id="pin-help" hidden>Drag the four corners onto the print area. Arrow keys move a focused corner. Each view keeps its own placement.</p></div>
<div id="print-tools"><h3>Print artwork</h3><div class="print-art-row"><img id="ink-thumb" src="products/tide-club.webp" alt="Current print artwork"><div><strong id="ink-name">Tide Club</strong><small id="ink-sub">Original AI illustration</small></div></div>
<div class="sheet-actions"><label class="file-button" for="ink-upload">Upload design</label><input class="file" id="ink-upload" type="file" accept="image/png,image/jpeg,image/webp"><button id="use-label">Use workbench label</button></div>
<details><summary>Generate a new print design</summary><label>Design brief<input id="ink-brief" maxlength="400" placeholder="e.g. a two-colour coastal badge"></label><div id="ink-live" hidden><label>Private studio code<input id="ink-code" type="password" autocomplete="off"></label><button id="generate-ink">Generate print artwork</button></div><p>Copy your brief, generate the graphic in your image tool, then choose Upload design. A transparent PNG keeps the fabric visible around the ink.</p><div class="sheet-actions"><button id="copy-ink-brief">Copy print prompt</button><a href="https://chatgpt.com/" target="_blank" rel="noopener">Open ChatGPT ↗</a></div><textarea id="ink-prompt-fallback" readonly hidden></textarea></details></div>
<p id="turn-status" role="status"></p></section></div>
<p class="product-credit">CC0 models from <a href="https://github.com/KhronosGroup/glTF-Sample-Assets">Microsoft / Khronos</a> and <a href="https://github.com/kblood/CharacterCreator/blob/master/LICENSE-NOTES.md">MakeHuman / CharacterCreator</a>. The sample camera and Tide Club artwork were generated with OpenAI.</p>
</main>`;
