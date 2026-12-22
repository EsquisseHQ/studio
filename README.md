<p align="center"><img src="./esquisse-logo.png" alt="Esquisse" width="112"></p>

# Esquisse

**[Join the Esquisse Discord](https://discord.gg/qd6CPEhAQ)** · [Try the demo](https://esquisse.top/image) · [Get involved](#get-involved)

[22 December 2026 · Studio update and provider routing walkthrough](docs/releases/2026-12-22.md)

We’re building Esquisse with the creators and developers who use it. You can try the demo, share what’s missing from your workflow, and help decide which tools we build next.

Esquisse is an open-source web studio for generative media, starting with images. Before you generate, you should be able to see what the model provider charges, what Esquisse keeps, and how much you’ll pay.

Read our commitments on pricing, billing, cancellation and fair compensation in the [business principles](BUSINESS_PRINCIPLES.md).

Open **Account → Help Center** to browse the studio guides in a new tab. Agents can fetch `/creator-hub/help-center/llms.txt` from the studio origin for a list of public Markdown articles. Search and the Ask AI preview use the local guides without sending queries to a model.

**Account → Language** changes the home page, main navigation labels, account menu and appearance controls in this browser. English and French also cover the profile and account settings. Other pages can still display English. The preference is shared across tabs on the same origin.

**Account → Customize interface (WIP)** changes the current page immediately and remembers your choices across the site in this browser. Choose a preset or adjust the accent, background, navigation, page width, typography, spacing and corners. Minimize the panel to inspect the page. Undo changes restores the appearance from when you opened the panel. Restore default appearance returns to Esquisse.

**See more** opens the optional [full appearance page](/appearance) in another tab. Preview Home, Affiliate program, Help Center or Image at desktop and mobile sizes. Expand the preview or choose **Structure** to jump from a diagram of the current style to a setting. Use the color picker or enter a six-digit hex value, then adjust the maximum width and corner radius.

Both views apply changes immediately in this browser. **My styles** saves named snapshots separately. Select a style to reuse it, rename it, replace it with the current settings or remove it. Replacement and removal ask for confirmation. Undo and Reset affect the active appearance only. Styles stay in local browser storage on this origin and are lost if you clear site data.

**Account → Affiliate program** opens a local prototype. The calculator assumes full monthly renewals for one year. Sample rates, discounts and referral links are illustrative. The application stays in memory and sends no data. Replace the reference banner (`public/affiliate-preview.webp` from `https://static.higgsfield.ai/affiliates/hero.webp`) and confirm the program terms before publication.

**Pricing → Image and Video** compares Studio and API rates from seven selected platforms. Open a model configuration to see each source, billing unit and verification time. Each verified pay-per-use USD rate counts once in its channel for 24 hours. For supported subscriptions, the summary selects the individual annual plan with the lowest monthly commitment among those with a verified image or credit allowance for the configuration. Open the platform to compare the eligible tiers. Estimates assume full use of the allowance and stay outside the pay-per-use average. Video configurations compare five seconds at 16:9. Editing uses five seconds of source footage and five seconds of output. Draft prices cover the preview. Missing rates are marked “Price not found”.

**Pricing → Compare Models** shows the unit price and total for two models at the same configuration. Set a quantity to estimate savings before tax. **Cheapest Models** ranks models by unit price using the same category, configuration and source. Ties share a rank. Missing rates stay out of the ranking. Model Catalog and OpenRouter prices are dated references per million tokens, with separate input, output and cache metrics. Use **All Model Prices** for the full supplier and platform breakdown.

Run `python scripts/collect-image-prices.py` from the repository root to refresh the local snapshot. The script reads public pricing documents and catalogs, writes verification records under `.esquisse/price-evidence/`, and preserves the previous timestamp when a source fails. The fal model pages publish resolution adjustments and token billing terms.

The **Image price panel** GitHub workflow schedules a collection every six hours and retains evidence artifacts for 90 days. To serve the feed after publication review, enable the repository variable `PUBLISH_IMAGE_PRICE_FEED=true` and set `ESQUISSE_IMAGE_PRICE_FEED=github` on the web service. The data branch is `image-prices`. Local previews read the snapshot from disk on each pricing request.

Under **Image → Models**, select **More** to see all Studio models or **Less** to return to the five shortcuts. Selecting a model opens Edit Image with that model selected.

**Image → Canvas** and **Video → Canvas** open the same board library at `/canvas`. Boards and edits are shared between the two menus in the same browser and account. Create a board or start from a template. Double-click empty space or use **+** to add blocks. Connect a right port to another block, click a line to disconnect, and double-click a page to enter it. Drag the background to pan, scroll to zoom, press **0** to fit, or hold Shift while dragging to select multiple blocks.

- In **Add node**, press Enter to insert a Prompt. **References → Upload** selects a file from your device and adds it to the board and library. **References → Assets** opens the library with filters for images, video and audio. Image and Video each have their own generator. Audio includes Voiceover, Change Voice and Translate. Utilities includes LLM Assistant, Text and Sticky Note. Older boards retain existing pages, tables, comments, shapes and stickers.
- **LLM Assistant** accepts linked text and instructions. Paste a response manually or connect an OpenRouter key, choose a model and press **Run** to submit the text. Provider charges may apply. The editable response feeds connected nodes. The board saves instructions, model and response. The key stays in memory until you disconnect or leave the board.
- **Open studio** prepares a draft with the chosen model, connected prompts and compatible references. Image Studio accepts up to four images. Review the draft there before running it. Bring results back through **+ → Assets → Generations**. Ask Agent builds a local prompt, image and video sequence.
- **Voiceover** previews device voices when available and opens the script in Audio Studio. **Change Voice** adjusts speed and pitch together and renders a WAV block locally. **Translate** uses the browser's translator where supported. Edited translations can feed a connected Voiceover block.
- Boards and chat are stored in this browser under the current account or guest profile. **Share → Download board** includes the media and chat in a portable JSON file. Use **Import board** to open a separate copy. Live co-editing is unavailable.
- **Image → Inpaint** goes to Edit Image. Older direct links to Layers tools still work. The swap toolbar switches between Face Swap and Character Swap. Use the main Image menu for Upscale and Inpaint.

**Image → Face Swap** opens `/image/face-swap`. Choose a target photo and a face, or switch to **Character Swap** for a character and a scene. Switching tabs keeps the two images. Pick uploads or assets, drop files directly, or open a saved Layers project from **More options → Face Swap**. The manual overlay remains available in Layers.

Use **Model** below the swap button to choose Nano Banana Pro, Seedream 5.5 or another Studio model that accepts two separate references. Both tabs remember your choice in this browser. Switching models requests a fresh quote using only reference metadata. Live generation requires the pilot account and the selected supplier's credentials. Review the price and supplier and confirm permission before sending the two images. After a reload, **Check status** resumes tracking without resubmitting. Download the result or open it as a new Layers project with the same model.

**Video → Effects** opens `/video/effects`. Open **More presets** to browse the examples, search or filter by category. Choose a character image or pause a video and use its current frame. Add an optional location and up to three products. Each preset adds motion instructions to the Seedance prompt. Review the settings and references before sending a paid request to fal. For local color filters on a video, choose FFmpeg. See [preview credits](public/effects/credits.md).

**Video → Upscale** opens a dedicated workspace at `/video/upscale`. Drop a video, pick one from Assets or choose **Use source** in My generations. Select a model and resolution. FLUX.3 offers Precise or Creative enhancement and an optional prompt. Review paid requests before sending them to fal or choose local FFmpeg to export an MP4. Results appear in My generations and **My renders → Enhanced**. Video previews and the Upscale tool in Edit Video open this same workspace.

Create Video and Video Upscale share the same shot details panel. Toggle **Shot details** in the player to hide or show it. Built-in clips are marked **Esquisse · Sample shot** and appear under **Sample videos** in the filter.

**Image → Upscale** opens `/upscale`. Drop files, use Upload Media to pick from your library or try the sample. Choose a thumbnail to switch sources. Reset restores the default settings. Compare the image with the original using the divider, download the result or find it in **My renders → Enhanced**.

- Upscale runs in this browser. Model names identify simulated profiles. No vendor model runs and no credits are spent. Image processing uses resampling, local sharpening and noise reduction. Face controls use a skin-tone heuristic. PNG output is limited to 8192 pixels per side and 32 megapixels.
- Video export uses browser playback and WebM recording with colour filters, up to 3840 pixels on the long edge. Keep the tab visible during export. The frame rate is a capture target and depends on playback performance. There is no AI frame interpolation.

**Image → Edit Image** opens Esquisse Layers. Choose a model before importing a PNG, JPEG or WebP, or use a sample. The prompt bar lets you change the model and review a provider quote before submitting. Esquisse Demo simulates edits for free. Prepare AI edit fills the prompt for review. Projects and favorites stay in this browser under the current account or guest profile.

- Layer Decomposition splits a layer or the visible image into 3–16 color groups (Standard) or brightness bands (Fast) at 1K, 1.5K or 2K. These local masks can include several objects sharing the same colors. Remove background uses a sampled color and tolerance.
- Detect text runs Tesseract locally in English and French. The worker and dictionaries load from the studio on first use. Local replacement paints over lines with sampled colors and works best on flat backgrounds. You can also add and edit text layers.
- Drag crop handles to trim or add transparent space. Angles gives a 2D perspective preview. Upscale profiles, skin enhancement, relighting, reference color matching and film effects use local filters. The named upscale profiles approximate the controls and do not call third-party engines. Local canvas output is limited to 4096 pixels per side.
- Use Select (V) to move a layer or Hand (H, or hold Space) to pan. Pen (D) and Shapes (R) draw on transparent layers. Eraser (E) masks the active layer. Click the tools to change colour, width or shape. Use Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z to undo and redo.
- Regional edit (M) and Lasso (L) select an area. Copy it to a layer or enter instructions. The editor sends the bounding rectangle for a model edit and clips the result to the selection locally. Escape clears the selection.
- The prompt's + opens Uploads, Image Generations and Liked. Attach up to three references beside the canvas. Demo and FLUX combine these into one input. To place an image directly on the canvas, use Layers → + → Choose asset.
- Layer actions include masks, duplication, renaming and PNG export. Download options include ZIP files with a PNG for each layer, including hidden layers, either trimmed to the visible pixels or positioned on the current canvas.

![Image Studio with its prompt composer, reference and element pickers, model settings and upfront quote](.github/image-studio-demo.png)

In Image Studio, **Filter** narrows the gallery by source, model, date range, favorites or downloads. Open **View** to switch between square tiles and masonry, group renders by date or adjust card size up to one image per row. The studio remembers your view settings in this browser.

Choose a model directly from **Video → Models** to open its Create Video draft controls. **More** appears only in columns with extra entries. **Less** keeps the menu open and leaves the other column unchanged.

Use **Create Video**, **Edit Video** and **Motion Control** to switch between the three video workspaces. Each keeps its own inputs and settings while you switch tabs. Reloading or leaving the video section clears unsaved drafts. Click the Motion Control banner to choose a model.

**Video → Create Video** opens the Happy Wan draft controls. Select the banner to change models. Use **References** for mixed media, **Frames** for the opening and closing images, **Edit** for changes to a source video or **Extend** to plan a continuation. The Community grid uses local Studio and Pexels examples. Open a clip to play, download or reuse it. **Preview draft** adds a local preview to **My generations** without sending a generation request. This tab sits first in all three video workspaces.

**Video → Motion Control** opens `/video?mode=motion`. Pick one of 12 built-in motions or add a playable 4–30 second MP4 or MOV up to 32 MB. The library combines Studio studies and [Pexels excerpts](public/motion/credits.md). Trending ranks local selections. Latest shows the newest additions to the collection.

Choose **Motion transfer** for a new scene based on the movement, or **Objects swap** to describe a specific replacement. Add images from Assets or drop multiple files (JPG, PNG or WebP, 5 MB each, 40 MB in total). Seedance 2.5 supports up to 30 images and 1080p here. Flash supports 10 images and 720p. Review the instructions and media before confirming a paid fal request with a configured pilot account. Results and replay inputs stay in the current browser. Find them in **My generations** or **My renders → Enhanced**.

**Video → Edit Video** opens `/video/edit`. Drop a clip, choose one from Assets with Upload, or try a sample. Use **Before** to compare an export with its source. Results stay in the current browser under **My renders → Enhanced**. Download a copy before clearing browser data.

In **My generations**, filter by model, date, likes or downloads and hide clips that failed to load. **View** changes the layout and card size. Select several clips to like them, add them to a folder, download a ZIP or move them to Trash. Favourites, folders and Trash are shared with **My renders**.

Use **…** or the arrow beside **Change Voice** to edit the selected clip. Local options adjust colour, overall lighting and pitch (requires FFmpeg with Rubber Band). AI voice conversion sends the extracted audio to ElevenLabs via fal and puts the returned track back on the video. Translation sends the video for dubbing. **Rerun** and **Regenerate** restore saved inputs for review when available. **Reuse** starts from the output.

**Share** can send a file through the system share sheet or download it if sharing is unavailable. A copied clip link only works in the same browser and account. **Publish** adds the clip to the signed-in profile’s local Shots after confirmation. It does not upload the clip publicly.

- Rendering is available on the local Studio server only. Install FFmpeg and ffprobe on its PATH with x264, x265, VP9, Opus and zscale support. Local input accepts MP4, MOV and WebM up to 150 MB, 10 minutes and 9 megapixels. Each render has a five-minute processing limit.
- Open a tool, then choose a video or click **Use source** on a gallery card. **All tools** keeps per-tool settings until you leave or reload. **Model → FFmpeg** opens local controls where available. Local tools support trimming, color, effects, freeze or loop, cropping, Lanczos scaling, color key, HDR conversion and frame interpolation. Color previews are approximate.
- Most local exports use MP4. Cutouts use transparent WebM. HDR offers 10-bit PQ in HEVC or ProRes MOV and a direct ZIP download of linear half-float EXR frames for short clips up to an estimated 160 MB. Device support for HEVC and ProRes varies.
- **Edit Video** starts with Seedance 2.5 Edit. Add images and WAV or MP3 audio, mention them with @ and use **Draw** to attach an annotated frame as a reference. Draw to Video and Effects use image references. Extend offers a sequel or a prompt-guided prequel. Prequel uses reference generation and may not join the first frame exactly.
- Other fal options include H3 Max Reframe for expansion, FLUX.3, Topaz and ByteDance for upscale, SAM 3 and BiRefNet for subject selection and Video Depth Anything for depth maps. Live calls require the configured pilot account and server-side `FAL_KEY`. **Generate** opens a paid confirmation before sending media. Clips are limited to 32 MB and references to 40 MB in total. Keep the tab open and check fal history before retrying an interrupted request.

**Audio → Text to Speech** offers a model picker, voice auditions, reference media and audio history. Generation calls the selected model through fal using the same server-side `FAL_KEY` and pilot-account access as the image studio. The public demo supports exploring the controls and voice previews. Recorded takes and settings are saved in the current browser.

The Audio panel can be resized with its right edge. Double-click to reset. Open a speech model from the Audio menu or Studio search.

- **Voice Change** opens a grid of playable ElevenLabs presets with age and gender filters. Choose **Create custom voice** to name a reference, upload an MP3 or WAV up to 11 MB or record for up to two minutes. Saving stores the recording in this browser under the current account. A confirmed conversion with that reference uses Chatterbox Speech to Speech. The second tile selects the original recording or video.
- **Translate** starts in English. Its language picker offers 18 targets for ElevenLabs and 30 for Seed Audio 1.5. Seed requires a 4–360 second MP4 or MOV with English or Chinese speech. The review dialog offers optional lip sync as a second paid request. If sync fails after dubbing, the Studio keeps the available dub.
- **SFX** starts with a video, an optional prompt, two sound effects and no music. Mirelo SFX 2.0 produces up to four variations, mixed with speech or with speech separate or excluded. The effect-only outputs are alternate soundtracks. Sonilo provides up to four background music options. Four music tracks use two requests. Each variation is billed separately. The source goes to fal storage after confirmation. **My projects** stores the video and generated tracks for synced playback, individual downloads and reuse.

The local Studio accepts files up to 32 MB. These three tools request confirmation before submitting to fal. The media picker shows uploads from this session and saved or liked video results from Audio in this browser. Language icons use [flag-icons](https://github.com/lipis/flag-icons) under its [MIT license](public/audio-flags/LICENSE).

**Models → Model Catalog** compares 29 variants using a dated [Artificial Analysis](https://artificialanalysis.ai/models) snapshot. Sort by Intelligence Index, AA-Briefcase Elo, AA-Omniscience hallucination rate, cost, time or output tokens per Index task, or output speed. Select two variants to preview the same prompt in Playground. A dash marks missing data for that variant and effort. Benchmark task costs are separate from Esquisse pricing.

The snapshot in `lib/aa-benchmarks.json` uses each catalog ID including reasoning effort. Match the exact release and effort on the linked AA model pages when refreshing. Keep one Index version across rows. Use the overall Briefcase Elo, the Omniscience hallucination fraction multiplied by 100, weighted total cost in USD, task seconds divided by 60, total output tokens including reasoning, and headline output speed in tokens per second. Preserve missing fields as null and round only for display. Token rates have their own reference date in `lib/language-models.ts`.

**Models → Playground** opens Agent chat with writing prompts and studio shortcuts. Classic chat offers a focused composer. Both modes support model selection, attachments and request previews. Use the toggle beside Playground to switch between the full sidebar and its icon rail. Under Folders, create a folder, then use the folder icon beside a discussion to move it. Folders and discussion history are available while the Playground page is open. Trying a catalog model opens Classic chat with that model selected.

**Agentic → Régie** opens the agent workspace. Use Projects to organize chats and Skills to add a workflow to your brief. Open Memory in the sidebar to save a note, import a TXT or Markdown file, or reuse a note in chat. Memories are stored in the current browser.

Under **Connectors**, explore the app catalog or save a custom MCP endpoint. My connectors distinguishes saved entries from authorized accounts. To enable account authorization, configure the server-side Pipedream settings in `.env.example`.

**MCP → CLI** provides a setup prompt for an existing MCP-enabled terminal agent. Copy it into the agent on the same computer as the local Studio. No separate Esquisse download is required. **MCP → Other** gives the Streamable HTTP URL at `/api/mcp` for manual configuration.

The stateless `create_draft` tool accepts a type (image, video, speech or music) and a prompt of up to 2,000 characters. It returns an editable Studio link containing the prompt. Anyone with the link can read the prompt. This tool has no account access and never submits a generation. A hosted deployment needs its own `ESQUISSE_PUBLIC_ORIGIN` set to the HTTPS origin. ChatGPT, Claude and Grok Bot need a reachable endpoint and permission to add a connector. Use **Try with a prompt** for a manual handoff from a local Studio.

**Playground → Battle** compares two models side by side. Type @ to choose each contender, send a shared prompt, then vote on the replies. Each follow-up includes that contender’s own earlier answers. The first live request prompts for an OpenRouter key. Both requests use your OpenRouter account. The key, conversation and votes stay in tab memory until you leave the Playground.

Choose **+ → Add files** for TXT, Markdown, CSV or JSON attachments up to 15 MB each. Choose Chat or Agent for the duel. The task menu offers Auto, Text, Code and Web Search, with **Model** beside it to edit either contender. The starters below the composer help you plan a mission, automate a task or compare answers to a question. Web Search runs a search for each contender through OpenRouter.

## Esquisse API

Open **API → Dashboard** to explore the catalog and start an integration. **For human** links to the guided setup. **For agent** provides a copyable prompt for the free simulator. The sidebar remembers its compact layout in this browser. Use **Search API** in either layout to find a page, model, provider or workflow. Press Enter to open the first result or use the arrow keys to select a result.

Open **API → API Keys** to issue or revoke a personal `esq_` key. Send it as a Bearer token to `POST /v1/images/generations`. Each logical request needs its own `Idempotency-Key`. The free `esquisse-demo` model works without a supplier account. The `nano-banana-pro` API uses Rendergrid and the server's supplier key. GetVibe White and Google Cloud are available in the local studio pilot. Image Studio uses the same generation endpoint with a browser session and its accepted quote.

The developer API accepts `prompt`, `aspect_ratio`, `resolution`, `output_format` and optional base64 `references`. Download the returned `image_url` with an active key belonging to the same account. Each account starts with zero API credit. A paid submission reserves its quoted price. A definitive rejection releases it, and an ambiguous delivery keeps it reserved to prevent duplicate spending. API credit is operator-issued, with no automatic top-ups or checkout.

After opening the API key panel, an operator can grant pilot credit with `node --env-file-if-exists=.env.local scripts/grant-api-credit.mjs ACCOUNT_ID USD_CENTS UNIQUE_REFERENCE`. Use a unique grant reference to make retries safe. The daily pilot quota is 100 new requests per account (UTC). Set `ESQUISSE_API_MARKUP_CENTS` for a fixed per-image developer fee. It defaults to zero. Pricing shows the fee and the total before tax. Public demo deployments keep paid submissions disabled.

### External providers

Sign in and open **API → Providers** to connect [WaveSpeed](https://wavespeed.ai/docs/check-balance), [fal](https://fal.ai/docs/platform-apis/v1/account/billing) or [OpenRouter](https://openrouter.ai/docs/api/api-reference/credits/get-remaining-credits). Connecting or refreshing reads provider credit. Use a fal key with `billing:usage:read`. For limited OpenRouter keys the panel may show the key allowance instead. Disconnecting removes the local connection and associated preferences. Revoke the original key at its provider if needed.

External credits stay separate. Open **Pricing → Compare prices with others** to connect a supported provider directly from a price column. Default and per-key API preferences are saved for preview. Generation still uses the existing gateway and does not apply the proposed 12.5% BYOK fee.

In **Régie → Settings → Provider routing**, choose Manual, Lowest cost, Highest quality or Availability. The composer can detect the task from a draft or use an explicit task. It previews a provider, model, unit and cost including the proposed fee. The choice is saved on this device. Only connected providers with a successful balance check within 24 hours and enough reported credit for the sample unit qualify. Availability uses the latest successful balance check as a proxy. It cannot verify inference permissions or live uptime. Quality uses resolution for media and benchmark scores for language models. Prices use the API comparison panel, including its 24-hour limit on image and video quotes. Language estimates use the dated OpenRouter snapshot for 1,000 input and 1,000 output tokens. No draft is sent to a provider.

Hosted deployments require a stable `ESQUISSE_PROVIDER_MASTER_KEY` containing 32 random bytes encoded in base64, stored separately from SQLite in a server secret manager. Loopback development without this variable generates a local `provider.key` in the data directory. Protect that directory and exclude the key from database backups. Losing or changing the secret requires reconnecting providers.

## Nano Banana Pro pilot

The other Nano Banana models (original, 2, 2 Lite and 2.1), Seedream 5.5 and GPT Image 2.5/2.6 (Flare and Sunburst) use fal in the local Image Studio. Set `FAL_KEY` in `.env.local` and use the same pilot account. Adding image references switches to the model’s edit endpoint. GPT Image, Nano Banana 2.1 and Nano Banana 2 Lite display “Usage-based” because the final charge depends on tokens. The pilot key holder pays fal directly.

Image Studio offers creation and editing with up to four references through GetVibe White, Rendergrid or Google Cloud (express mode). Select the supplier in the model menu. Pricing lists the supplier's rate and Esquisse's current markup. Each receipt records the selected supplier. The hosted demo keeps paid calls disabled.

For local use, set `ESQUISSE_NANO_PILOT_USER_ID` to the pilot's account ID and add the chosen supplier’s `GETVIBE_API_KEY`, `RENDERGRID_API_KEY` or `GOOGLE_CLOUD_EXPRESS_API_KEY` in `.env.local`. Restart the studio and sign in with that account. The server never reroutes a request to another supplier. Check the supplier account if delivery is unconfirmed.

The local studio database retains the [pilot supplier registry](lib/supplier-registry.ts) and the [v0.03 research snapshot](lib/supplier-research-v003.ts) in `image_supplier_offers`. The latter includes 48 rated offers and 10 watchlist entries. Its `image_supplier_scores` table gives resale rights a 40% weight and price, scale and value 20% each. Conditional scores apply only under a qualifying reseller agreement. The three pilot routes can accept studio requests.

## Project status

The hosted demo is free and runs in guest mode. Download any images you want to keep, as demo files expire when the service restarts. Open **Image** to start a prompt. Use **+** to import a reference or **@** to reuse a character, location or prop. Choose a model to see its aspect ratios and pixel dimensions. In Esquisse Demo, **Auto** follows the first reference or uses a square canvas when you start from text.

The simulator can render one to four variations with adjustable detail, resolution and background. **2K** and **4K** resize the demo photograph or reference to 2048 or 3840 pixels on its longest edge. **Transparent** exports the sample bottle as a cutout or frames your imported artwork on a clear canvas, preserving any existing transparency. Choose PNG or WebP for transparent output. The **Generate** button shows the provider price or **Free demo**. Download individual files and receipts from **My renders**. A local installation also supports FLUX with your own provider key. See the [developer setup](CONTRIBUTING.md#developer-setup).

In a local installation, choose **Sign in → Create an account** before generating. **My renders** retrieves your images and receipts when you sign back in from another browser. Email and password work out of the box. Google sign-in requires a configured OAuth client. [Account setup](CONTRIBUTING.md#accounts-and-saved-images)

This repository hosts the web app and website. Follow the [web roadmap](https://github.com/EsquisseHQ/studio/issues/14) for work in this repository or visit the [Esquisse project board](https://github.com/orgs/EsquisseHQ/projects/1) for the product overview.

## V0.1 design decisions

The current prototype runs on SQLite. The approved design for the shared alpha calls for a separate generation worker, PostgreSQL and private object storage.

- [Product](docs/v0.1/product.md) and [architecture](docs/v0.1/architecture.md)
- [Engineering stack](docs/v0.1/stack.md) and [infrastructure](docs/v0.1/infrastructure.md)
- [Quality and delivery](docs/v0.1/quality-and-delivery.md) and [security and operations](docs/v0.1/security-and-operations.md)

## Get involved

**What’s missing from your creative workflow?** Tell us about the last time you ran into that problem. A concrete example gives other people something to build on.

- [Share an idea](https://github.com/EsquisseHQ/studio/discussions) — Suggest a tool, describe a frustration, or weigh in on someone else’s proposal.
- [Find a task](https://github.com/EsquisseHQ/studio/issues) — Pick up an issue, test a change, or help reproduce a bug.
- [Join the Esquisse Discord](https://discord.gg/qd6CPEhAQ) — Share your work in **#creations**, suggest improvements in **#ideas-and-feedback**, or find other contributors in **#contribute**.

Developers can start with the [setup instructions](CONTRIBUTING.md#developer-setup). Coding agents can follow [AGENTS.md](AGENTS.md). For more on how the community shapes Esquisse, visit the [wiki](https://github.com/EsquisseHQ/studio/wiki).

## License

Esquisse's code is released under the [MIT License](LICENSE). Integrated models and provider APIs have their own terms.
