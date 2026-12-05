# Before You Print

A browser workbench for checking whether a rectangular label fits a cylindrical bottle. The supplier and printer run on independent sites and expose read-only catalogues using Cognizant’s Open Agentic Web reference runtime. The sample starts with a 52 mm cut on a 48 mm straight wall. Artwork stays in the browser.

[Open the workbench](https://before-you-print-lab.vercel.app/) · [Bottle supplier](https://byp-bottle-catalogue.vercel.app/) · [Printer](https://byp-print-catalogue.vercel.app/)

[Open the product turntable](https://before-you-print-lab.vercel.app/#product-studio) to place a design on the front or back of a 3D T-shirt, change the fabric, adjust the print and export a transparent PNG mockup. Use the current label, the original Tide Club graphic or an uploaded design. Two CC0 reference models and a procedural bottle complete the library. The bottle uses the editable label from the workbench.

In **Photo spin**, load up to fifteen clockwise product photos or try the generated camera example. **Place design on this view** maps original artwork to four editable corners using a projective transform. Each photographed view has an independent placement. Print placement on a curved or folded surface in a photo is an approximation. The T-shirt uses its actual mesh for shading and occlusion. Neither viewer supplies physical measurements for the label checker.

Open [Photo spin](https://before-you-print-lab.vercel.app/#photo-spin), choose product photos and upload print artwork. Select **Position on front photo**, align the corners, then choose **Generate 15 aligned views**. The Images API generates the product views from up to four references and an orientation guide. A Responses vision request estimates each view’s angle and the location and visibility of the marked surface. The browser orders the views, applies the original artwork to visible surfaces and flags uncertain placements for review. Angles can repeat. Each placement can be corrected before downloading the PNG sheet or ZIP of 15 individual PNGs. **Retry alignment only** reuses the generated images if alignment fails. Local uploads and placement alone make no external image request.

The server exposes these two visitor operations when both `OPENAI_API_KEY` and `BYP_PUBLIC_SPINS=true` are configured. Set a hard spending limit on the project key before enabling guest access. The other studio operations require `BYP_STUDIO_CODE`. A separately generated sheet can also be imported without a key.

## Try a proof

1. Check label fit and approve the two named catalogue reads. Rotate the bottle to inspect the upper edge.
2. Choose **Use Studio 100 · tall**. Download the A4 PDF and print at 100%. Verify the 50 mm scale bar before cutting.
3. Open the bottle supplier and publish a sample edition with a 56 mm short-bottle wall. Follow the link back and check again. Each edition has its own reproducible URL. The demo publisher derives the edition from that URL, so another visitor can reproduce the same result without changing the shared base.
4. Load a trimmed PNG, JPG or WebP to try your own art. Enter the physical trim dimensions. The workbench checks the declared sizes and image proportions.
5. Expand **Agent desk** for optional model chat via a visitor-selected compatible provider. The guided workflow runs through the reference engine and the publishers’ action bridges without a model or key. The optional lookup obtains permission for each catalogue and asks the selected model to identify a relevant published item. The displayed measurements always come from the publishers. Other agentic sites can call the published networks with their own model. The proof itself uses arithmetic on sourced numbers.
6. Choose **Design label** to set the brand, product, descriptor and illustration. The botanical woodcut is a pre-generated OpenAI image. Text is typeset locally and remains editable. **Keep bottle** finds a compatible published cut and recomposes the editable design for that size. An uploaded image retains its own proportions. The agent desk displays publisher records and calculated results, withholding model-generated measurements.

The two catalogues are fictional. A positive result covers nominal straight-wall height, circumference, seam gap and matching trim size. The PDF is a physical fit proof. The printer’s required bleed is shown for production planning. Material adhesion, manufacturing tolerance, barcode quality and production artwork approval require separate checks.

## Run locally

Requires Node 22.12 or newer. Run these commands from this folder.

```sh
pnpm install --frozen-lockfile
node tools/build.mjs --local
node --test "tests/*.test.mjs"
```

Run each server in a separate terminal and open http://localhost:8760.

```sh
node vendor/scripts/serve_site.mjs dist-local/workbench --host 127.0.0.1 --port 8760
node vendor/scripts/serve_site.mjs dist-local/bottle --host 127.0.0.1 --port 8761
node vendor/scripts/serve_site.mjs dist-local/print --host 127.0.0.1 --port 8762
```

## Publish and extend

`node tools/build.mjs` builds the deployable sites in `sites/`. `node tools/build.mjs --check` validates the generated network files. Configure site origins in `tools/build.mjs` before publishing elsewhere. Host each directory on its own origin with the supplied CORS headers and allow the public action bridge to be framed. Each publishes its manifest, resolved network, discovery documents, browser runtime and read-only bridge.

The optional WordPress plugin publishes editable records, revision identifiers and the bottle agent at `/before-you-print/`. Run `node tools/plugin.mjs` after building and zip the `supplier-plugin/before-you-print` directory. Install via Plugins → Add Plugin → Upload Plugin. Use PHP 8.1+ and pretty permalinks. Edit records in Settings → Bottle catalogue. Agents can call the published network as `https://your-site.example/before-you-print/bottle_profiles`. To wire it into a copy of the workbench, use its full publication base for the bottle site and allow the origin in the workbench manifest. Keep the rectangular-cut checks when extending the catalogue.

## Extensions and attribution

### Optional private OpenAI studio

The server-side adapter at `/api/studio` uses `OPENAI_API_KEY`. Set `BYP_PUBLIC_SPINS=true` to enable guest generation and alignment. Set a separate `BYP_STUDIO_CODE` of at least 16 characters for the owner's illustration and visual-review tools. Illustration uses the Images API for a draft. Visual review sends a small JPEG and eligible fit options to the Responses API with structured output and storage disabled. A qualitative recommendation cannot change the measured verdict. Keep both secrets on the server.

The illustration bundled with this entry was created using the built-in OpenAI image generation tool. The per-request studio adapter was tested with substitute API responses. Availability depends on provider credentials and project model access.

### Software and artwork

This challenge entry was developed with AI assistance. Original code and demo artwork are distributed under Apache-2.0 except the WordPress PHP integration, which is GPL-2.0-or-later. The browser runtime and validation tools retain their upstream Apache notices. See LICENSE and NOTICE.

