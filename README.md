<p align="center"><img src="./esquisse-logo.png" alt="Esquisse" width="112"></p>

# Esquisse

**[Join the Esquisse Discord](https://discord.gg/qd6CPEhAQ)** · [Try the demo](https://esquisse.top/image) · [Get involved](#get-involved)

[22 December 2026 · Studio update and provider routing walkthrough](docs/releases/2026-12-22.md)

We’re building Esquisse with the creators and developers who use it. You can try the demo, share what’s missing from your workflow, and help decide which tools we build next.

Esquisse is an open-source creative studio for generative media. The [web studio](https://esquisse.top) is available today. The [desktop](apps/desktop) and [mobile](apps/mobile) apps are in planning. Before you generate, you should be able to see what the model provider charges, what Esquisse keeps, and how much you’ll pay.

Read our commitments on pricing, billing, cancellation and fair compensation in the [business principles](BUSINESS_PRINCIPLES.md).

Open **Account → Help Center** to browse the studio guides in a new tab. Agents can fetch `/creator-hub/help-center/llms.txt` from the studio origin for a list of public Markdown articles. Search and the Ask AI preview use the local guides without sending queries to a model.

**Account → View profile** shows projects, Shots and achievements. Select the location row below **Achievements** to edit it in place. Press Enter to save or Escape to cancel. Use **Add social links** to enter a handle or profile URL, a Discord username or a website. Clear a field and save to remove it. Social links and portfolio selections stay in this browser under the signed-in account. Use the eye button to preview the profile. Discussions stay in the Forum.

**Account → Language** lets you choose English, French, Spanish, Japanese, Korean, German, Simplified Chinese or Brazilian Portuguese. The setting applies across tabs on the same origin. The Creator Hub includes 50 searchable guides in all eight languages. Some Studio labels still appear in English. Changing the language leaves your prompts, model names and payment currency unchanged.

For a localized guide index, append a language code to the Markdown index URL, for example `/creator-hub/help-center/llms.txt?lang=ja`. The available codes are `en`, `fr`, `es`, `ja`, `ko`, `de`, `zh-CN` and `pt-BR`. The index links to each guide in the requested language.

**Account → Customize interface (WIP)** changes the current page immediately and remembers your choices across the site in this browser. Place the navigation at the top, bottom, left or right. The bottom bar floats above the screen edge. The left sidebar shows labels and the floating right toolbar starts with icons only. The logo and account controls move with the bar. Use the panel icon after Search to switch between labels and clickable icons. Each edge remembers its mode independently. On smaller screens, sidebars start as icons and expand over the page until you tap outside. Ctrl/⌘ K opens search in either mode. Themes change the accent, background, typography, spacing and corners while keeping your navigation and content width. The logo follows the accent. Minimize the panel to inspect the page. Undo changes restores the appearance from when you opened the panel. Restore default appearance returns to Esquisse.

**Edit & save layouts** opens the optional [full appearance page](/appearance) in another tab. Preview Home, Affiliate program, Help Center, Image, Video, Audio or Community at desktop and mobile sizes. Expand the preview or choose **Structure** to jump from a diagram of the current style to a setting. Open **Section order** to drag the ten sections, use the arrow keys, or select a section and move it one step at a time. Home and Search stay at the ends. Toggle **Icons only** independently for all four edges. Named layouts include these choices. Choose from nine typography options, including six locally hosted Fontsource families. Choose one of six theme cards or set the accent, background and text separately. Each accepts three or six hex digits, a color picker and, in supported browsers, a screen eyedropper. Adaptive text follows the background. If a custom combination has low contrast, use the suggested adjustment to return to adaptive text. The editor keeps its controls legible while you experiment. **Content width** keeps the page’s own width on Auto, centers it at up to 1,040 px on Focused, or lets you set a limit from 960 to 1,800 px.

Both views apply changes immediately in this browser. **My layouts** saves named snapshots separately. Reapply saved layouts from the quick panel. In the full editor, select a layout to reuse it, rename it, replace it with the current settings or remove it. Replacement and removal ask for confirmation. Undo and Reset affect the active appearance only. Layouts stay in local browser storage on this origin and are lost if you clear site data.

**Top up** opens `/top-up` (formerly `/upgrade`). The pay-as-you-go preview shows non-expiring funds, one-time USD amounts and optional automatic top-ups. Checkout is simulated and never issues credit. Managed image quotes use a 35% default markup. Developer API fees round up to whole cents and respect the configured minimum.

**Account → Earn with Esquisse** opens the affiliate preview at `/affiliate`. Community and the home and Help Center footers link to **Affiliate Program**. The application and dashboard show a sample referral link. Bronze, Silver and Gold pay 50%, 60% and 70% of positive profit after direct costs. **Create tracking link** adds an optional campaign source until reload. Use `/r/lumen` to preview the After Hours pack. The 12-month calculator uses eligible profit after costs, assumes immediate qualification and full retention, and preserves each referral’s entry rate. The BYOK example counts only the 12.5% service fee. The application stays in memory and sends no data.

**Preview dashboard** opens `/affiliate/dashboard` with a fictional December 2026 partner account. Inspect monthly statements, export sample CSVs, preview a tier change, or try the opt-in leaderboard. The sample ledger assumes a monthly cutoff, uses USD cents and allocates 4% of net revenue to shared costs for illustration only. Each monthly statement rounds BYOK fees and commissions to the nearest cent, with half cents rounded up. Eligibility, discounts, deductions, payout timing and refund handling are provisional. Links and coupons do not attribute visits, and the preview neither enrolls partners nor pays commissions. See [the calculation functions](app/affiliate/offer.ts) and [the sample ledger](app/affiliate/dashboard/sample.ts).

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

Use **Model** below the swap button to choose Bloom, Grain or Ink. Both tabs remember your choice in this browser. The simulator previews the workflow without performing a real swap.

**Video → Effects** opens `/video/effects`. Open **More presets** to browse the examples, search or filter by category. Choose a character image or pause a video and use its current frame. Add an optional location and up to three products. Each preset adds motion instructions to the Seedance prompt. Review the settings and references before sending a paid request to fal. For local color filters on a video, choose FFmpeg. See [preview credits](public/effects/credits.md).

**Video → Upscale** opens a dedicated workspace at `/video/upscale`. Drop a video, pick one from Assets or choose **Use source** in My generations. Select a model and resolution. FLUX.3 offers Precise or Creative enhancement and an optional prompt. Review paid requests before sending them to fal or choose local FFmpeg to export an MP4. Results appear in My generations and **My renders → Enhanced**. Video previews and the Upscale tool in Edit Video open this same workspace.

Create Video and Video Upscale share the same shot details panel. Toggle **Shot details** in the player to hide or show it. Built-in clips are marked **Esquisse · Sample shot** and appear under **Sample videos** in the filter.

**Image → Upscale** opens `/upscale`. Drop files, use Upload Media to pick from your library or try the sample. Choose a thumbnail to switch sources. Reset restores the default settings. Compare the image with the original using the divider, download the result or find it in **My renders → Enhanced**.

- Upscale runs in this browser. Model names identify simulated profiles. No vendor model runs and no credits are spent. Image processing uses resampling, local sharpening and noise reduction. Face controls use a skin-tone heuristic. PNG output is limited to 8192 pixels per side and 32 megapixels.
- Video export uses browser playback and WebM recording with colour filters, up to 3840 pixels on the long edge. Keep the tab visible during export. The frame rate is a capture target and depends on playback performance. There is no AI frame interpolation.

**Image → Edit Image** opens Esquisse Layers. Choose a model before importing a PNG, JPEG or WebP, or use a sample. The prompt bar lets you change the model and preview edits for free. Prepare AI edit fills the prompt for review. Projects and favorites stay in this browser under the current account or guest profile.

- Layer Decomposition splits a layer or the visible image into 3–16 color groups (Standard) or brightness bands (Fast) at 1K, 1.5K or 2K. These local masks can include several objects sharing the same colors. Remove background uses a sampled color and tolerance.
- Detect text runs Tesseract locally in English and French. The worker and dictionaries load from the studio on first use. Local replacement paints over lines with sampled colors and works best on flat backgrounds. You can also add and edit text layers.
- Drag crop handles to trim or add transparent space. Angles gives a 2D perspective preview. Upscale profiles, skin enhancement, relighting, reference color matching and film effects use local filters. The named upscale profiles approximate the controls and do not call third-party engines. Local canvas output is limited to 4096 pixels per side.
- Use Select (V) to move a layer or Hand (H, or hold Space) to pan. Pen (D) and Shapes (R) draw on transparent layers. Eraser (E) masks the active layer. Click the tools to change colour, width or shape. Use Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z to undo and redo.
- Regional edit (M) and Lasso (L) select an area. Copy it to a layer or enter instructions. The editor sends the bounding rectangle for a model edit and clips the result to the selection locally. Escape clears the selection.
- The prompt's + opens Uploads, Image Generations and Liked. Attach up to three references beside the canvas. The simulator combines these into one input. To place an image directly on the canvas, use Layers → + → Choose asset.
- Layer actions include masks, duplication, renaming and PNG export. Download options include ZIP files with a PNG for each layer, including hidden layers, either trimmed to the visible pixels or positioned on the current canvas.

![Image Studio with its prompt composer, reference and element pickers, model settings and upfront quote](.github/image-studio-demo.png)

In Image Studio, **Filter** narrows the gallery by source, model, date range, favorites or downloads. Open **View** to switch between square tiles and masonry, group renders by date or adjust card size up to one image per row. The studio remembers your view settings in this browser.

Choose a model directly from **Video → Models** to open its Create Video draft controls. **More** appears only in columns with extra entries. **Less** keeps the menu open and leaves the other column unchanged.

Use **Create Video**, **Edit Video** and **Motion Control** to switch between the three video workspaces. Each keeps its own inputs and settings while you switch tabs. Reloading or leaving the video section clears unsaved drafts. Click the Motion Control banner to choose a model.

**Video → Create Video** opens the Happy Wan draft controls. Select the banner to change models. Use **References** for mixed media, **Frames** for the opening and closing images, **Edit** for changes to a source video or **Extend** to plan a continuation. The Community grid uses local Studio and Pexels examples. Open a clip to play, download or reuse it. **Preview draft** adds a local preview to **My generations** without sending a generation request. This tab sits first in all three video workspaces.

**Video → Motion Control** opens `/video?mode=motion`. Pick one of 12 built-in motions or add a playable 4–30 second MP4 or MOV up to 32 MB. The library combines Studio studies and [Pexels excerpts](public/motion/credits.md). Trending ranks local selections. Latest shows the newest additions to the collection.

Choose **Motion transfer** for a new scene based on the movement, or **Objects swap** to describe a specific replacement. Add images from Assets or drop multiple files (JPG, PNG or WebP, 5 MB each, 40 MB in total). Seedance 2.5 supports up to 30 images and 1080p here. Flash supports 10 images and 720p. Review the instructions and media before confirming a paid fal request with a configured pilot account. Results and replay inputs stay in the current browser. Find them in **My generations** or **My renders → Enhanced**.

**Video → Edit Video** opens `/video/edit`. Drop a clip, choose one from Assets with Upload, or try a sample. Use **Before** to compare an export with its source. Results stay in the current browser under **My renders → Enhanced**. Download a copy before clearing browser data.

In **My renders**, press `/` to search names, prompts, models and local dates. **Filter** combines type, one or more models, date range and liked status. Remove individual filters above the results. **View** remembers Square or Masonry, card size and grouping by date. Square cards can fit the full preview or crop it to fill the card. Saved music tracks appear alongside other audio in this browser.

In **My generations**, filter by model, date, likes or downloads and hide clips that failed to load. **View** changes the layout and card size. Select several clips to like them, add them to a folder, download a ZIP or move them to Trash. Favourites, folders and Trash are shared with **My renders**.

Use **…** or the arrow beside **Change Voice** to edit the selected clip. Local options adjust colour, overall lighting and pitch (requires FFmpeg with Rubber Band). AI voice conversion sends the extracted audio to ElevenLabs via fal and puts the returned track back on the video. Translation sends the video for dubbing. **Rerun** and **Regenerate** restore saved inputs for review when available. **Reuse** starts from the output.

**Share** can send a file through the system share sheet or download it if sharing is unavailable. A copied clip link only works in the same browser and account. **Publish** adds the clip to the signed-in profile’s local Shots after confirmation. It does not upload the clip publicly.

**Community → Discord** opens a channel guide with example conversations and the server invite. **Community → Discovery** goes straight to the existing feed at `/community#discovery`.

**Community → Packs (WIP)** opens the public catalog at `/packs`. Guests can preview packs and compose drafts. All accounts can create, import, follow creators and save favorites. Trending ranks imports and favorites over seven days. The separate Library also opens from My renders and the partner dashboard. The catalog includes eight examples. Image, Video, Audio, Agentic and Mixed currently filter the catalog. Dedicated editors and cross-tool workflows are deferred.

Combine up to 16 resources with up to six optional public Shots. Resources include Image, Video, Music and Régie prompts, guides and HTTPS links. Write `{{product}}` to add an editable field. Drafts open without submitting a job. Audio samples come from the studio collection. Private uploads, custom LoRAs and executable workflows are excluded. Creators can allow remixes of public packs. A remix starts private and credits its source.

New packs default to an unlisted link. Publishing lists a pack in Community Packs. Private mode blocks new imports and keeps existing copies accessible. Old links stay unlisted. The public alias is a display label. Following uses the actual account. Affiliate simulation is optional and off by default. On an enabled pack such as `/r/lumen`, new accounts created after an import click can be associated with the creator on first import in the same tab within one hour. No balance or commission is paid.

**Community → Shots** opens the gallery. Use **Discovery** to browse one shot at a time by scrolling, swiping or using the arrow keys. Search, filter by orientation or source and sort by title. Select a thumbnail for the full media, references, prompt and file details. Use the left and right arrow keys to browse the filtered set. Escape returns to the grid. **Recreate** opens an editable draft in Image or Video without submitting a job. Sample clips have suggested prompts. Original prompts and settings are reused when available. **Upscale** opens the selected media in the local enlargement tool. Public samples have shareable links and comments. Only signed-in users can comment or delete their own comments. **My Favorites** saves hearts locally for each account or guest browser. **Publish shot** opens the profile selection on this device. These shots are private. The gallery also includes the Studio studies, [motion samples](public/motion/credits.md) and [effects previews](public/effects/credits.md).

**Community → Forum** shows the 100 latest discussions across public communities. Use **Explore** or a community name to enter a dedicated feed. **New post** appears only there. Signed-in creators can post, attach a public gallery shot, reply, vote and delete their own messages. The server requires a valid community in the request URL for posts. Joining is optional. Public posts use a generated alias. Deleting a post also deletes its replies and votes. Each post accepts up to 200 replies.

**Start a community** creates a public community and adds its creator as owner. The owner can edit the description and rules. Signed-in memberships persist on the server. Guest follows, recent communities, saved posts and custom feeds are local to this browser. Home sorts by recent activity, Popular by vote score and New by posting time. The social account menu links to the creator profile and filters the latest discussions by your posts and replies.

**Community → Our GitHub** or **More → GitHub** opens the [open-source project page](/more/github). Explore the roadmap, compare the 1K and 4K example quotes, inspect the pricing code and copy the local setup commands. The example runs without sending a generation request. **More** also features Documentation in a new tab, with shortcuts to Pricing, Status, Affiliate Program and Enterprise. The affiliate preview is also available in Community.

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

Open **API → API Keys** to issue or revoke a personal `esq_` key. Send it as a Bearer token to `POST /v1/images/generations`. Each logical request needs its own `Idempotency-Key`. Choose `esquisse-bloom`, `esquisse-grain` or `esquisse-ink`. The previous `esquisse-demo` ID remains an alias for Bloom. Image Studio uses the same generation endpoint with a browser session and its accepted quote.

The developer API accepts `prompt`, `aspect_ratio`, `resolution`, `output_format` and optional base64 `references`. Download the returned `image_url` with an active key belonging to the same account. Each account starts with zero API credit. The account ring shows the available balance relative to the balance immediately after the most recent credit grant, including any funds carried over. **Account → Display currency** sets the estimated display unit for the Studio, model rates, spending reports, affiliate previews and top-up estimates. The browser remembers the choice and shares it across tabs. USD is the default. Historical amounts use the current display rate. Hover over a converted price for its USD value and rate date. The last complete quote, or the bundled dated quote when offline, is used if a refresh fails. Payment methods, settlement, qualification thresholds and CSV exports remain independent of this preference. Select **Top up balance** to preview the balance after a top-up. Choose a preset, move the slider or enter a custom amount, then select **Continue** to review a simulated checkout. Hover over the avatar to preview the account menu. Click, tap or press Enter to keep it open. Hover over or tap the info icon beside Balance to see the last top-up reference and exact USD balance. Other display currencies are estimates. A paid submission reserves its quoted price. A definitive rejection releases it, and an ambiguous delivery keeps it reserved to prevent duplicate spending. API credit is operator-issued, with no automatic top-ups or checkout.

After opening the API key panel, an operator can grant pilot credit with `node --env-file-if-exists=.env.local scripts/grant-api-credit.mjs ACCOUNT_ID USD_CENTS UNIQUE_REFERENCE`. Use a unique grant reference to make retries safe. The daily pilot quota is 100 new requests per account (UTC). Simulator requests do not consume credit.

### External providers

Sign in and open **API → Providers** to connect [WaveSpeed](https://wavespeed.ai/docs/check-balance), [fal](https://fal.ai/docs/platform-apis/v1/account/billing) or [OpenRouter](https://openrouter.ai/docs/api/api-reference/credits/get-remaining-credits). Connecting or refreshing reads provider credit. Use a fal key with `billing:usage:read`. For limited OpenRouter keys the panel may show the key allowance instead. Disconnecting removes the local connection and associated preferences. Revoke the original key at its provider if needed.

External credits stay separate. Open **Pricing → Compare prices with others** to connect a supported provider directly from a price column. Default and per-key API preferences are saved for preview. Generation still uses the existing gateway and does not apply the proposed 12.5% BYOK fee.

**Providers** starts with Esquisse selected. Check another provider to show the selected priority and provider logos. Choose **Cheapest**, **Fastest** or **Quality**. Leave just one selected to skip provider ranking. **Connect provider** opens the account page. The Battle tool uses its direct OpenRouter connection. Régie saves its provider list and priority on this device and only considers language models.

Use **Auto** for the studio default, pick a specific model to restrict comparisons, or choose **Cheapest** or **Fastest** from the model menu to compare compatible models. Only providers with eligible rates and recent sufficient reported external credit can win a BYOK comparison. Esquisse image references use Studio prices. External estimates include the proposed 12.5% service fee. Check the displayed comparison unit. **Fastest** requires timing data, which is currently available only for sample offers. Routing previews do not generate or debit a balance. With only Esquisse selected, **Auto** uses the free Bloom simulator. To submit a real Muse job, select Muse Image 2.0 explicitly, use Esquisse alone and confirm the supplier charge.

In **Image**, **Video** and **Audio**, selecting multiple providers shows the chosen provider and estimated total inside the same control. **Generate** immediately previews the route locally without opening a dialog. Video also adds a local draft. Only the price opens the optional comparison and fee details. Video uses a reference clip. Text to Speech uses 1,000 characters per take, regardless of script length. The reference total includes the whole batch. Music, Voice Change, Translate and SFX use sample prices in demo mode only.

In **Models** and **Agentic**, selecting multiple providers adds the provider and reference cost to the send control. The estimate uses 1,000 input and 1,000 output tokens per model and includes both models in a comparison. The composer shows **I** (input), **O** (output) and **C** (cache read) rates per million tokens next to the send button. Hover over each rate for its full label. Auto shows estimated rates until a model is selected. Click the price for route details. The arrow and keyboard shortcuts still create a local request preview. With no eligible quote, **View routing** opens the provider settings.

If no provider has timing data, Fastest shows the lowest available price as a reference and leaves the speed ranking unresolved. **Change providers** returns to the checklist without sending your prompt. With one provider, there is no extra routing dialog. Native controls such as **Preview draft** work as usual. Preview-only media routes keep generation disabled.

The price detail compares the selected offer against the least expensive other eligible provider for the same model, unit and batch. It includes fees and reports any additional cost. When refreshed availability, credit or expiry makes a selected offer ineligible, the preview switches to another checked provider for the same configuration. If none qualifies, the preview reports the missing route. This never resubmits a paid job.

**API → Analytics → Routing savings** shows 30 UTC days of local comparisons, separated into estimates and demos. Opening a price detail or previewing a media or chat request records the comparison when an alternative exists. Identical quotes count once per day per browser and account. The history contains model names, units, providers and prices only, without prompts, attachments or keys. Net savings subtract extra costs. These estimates are separate from billed API spend.

Hosted deployments require a stable `ESQUISSE_PROVIDER_MASTER_KEY` containing 32 random bytes encoded in base64, stored separately from SQLite in a server secret manager. Loopback development without this variable generates a local `provider.key` in the data directory. Protect that directory and exclude the key from database backups. Losing or changing the secret requires reconnecting providers.

## Accounts, image storage and private ERP

For the [prepaid Muse trial](docs/prepaid-muse.md), configure the local wallet, create a separate account, add test funds at `/top-up` and try Muse in `/image`. A local trial produces simulated images. The original pilot keeps its direct supplier path.

The test wallet also supports [Stancer hosted checkout](docs/prepaid-muse.md#stancer-test-checkout) in USD. Only test keys are supported for Stancer.

The local ERP at `/admin` includes the activity dashboard, searchable accounts and generation history, CSV exports, Muse provider costs, a manual USD expense journal and task management.

Use **Sign in → Create an account** before generating to keep images in the account gallery across sessions. Email and password work locally. Guest renders stay separate. See [Studio data and backups](docs/studio-data.md) for storage, recovery, deployment requirements and the private local `/admin` dashboard.

## Image models

[Image Studio feature inventory and regression checks](docs/image-studio.md)

**Muse Image 2.0** has one active supplier in the local Image Studio. Open **Set up Muse** and sign in to the local pilot account. If there is no pilot yet, copy the displayed `ESQUISSE_MUSE_PILOT_USER_ID` line into `.env.local`. The existing local Nano pilot is used when the Muse ID is omitted. Keep keys on the server. Hosted demos and developer API keys cannot submit Muse jobs.

Choose a supplier in `.env.local` and restart the dev server or rebuild for production. Only the supplier name is public.

- Set `NEXT_PUBLIC_MUSE_SUPPLIER=toapis` and add a server-side `TOAPIS_API_KEY` from [ToAPIs](https://toapis.com/dashboard/tokens). [Published prices](https://toapis.com/model-guide/muse-image-2) are $0.0048 per 1K image and $0.0072 per 2K image. Each output is a separate task. References are uploaded once per batch to ToAPIs and are accessible to anyone with their links. Auto selects the aspect ratio within the selected resolution.
- Set `NEXT_PUBLIC_MUSE_SUPPLIER=meta` (default) and add a server-side `META_MODEL_API_KEY` from [Meta](https://dev.meta.ai/api-keys). The [Meta price](https://dev.meta.ai/docs/pricing-rate-limits) is $0.01 per returned image. Auto lets Meta choose the size.

Confirm the batch total before sending the prompt and up to four ordered references. Use @Image1, @Image2 and so on. The Studio stores one to four PNG files. The supplier bills its account holder directly. Studio collects no fee for this pilot. Check the supplier dashboard for incomplete batches before retrying. The Studio never automatically resubmits an uncertain delivery or switches suppliers.

Esquisse Bloom, Esquisse Grain and Esquisse Ink are fictional models backed by the same local simulator. Studio prices and wallet estimates are illustrative. These three simulators incur no charges. Existing receipts retain their original model names. The legacy supplier adapters and research data remain in the repository, outside the active image catalog.

## Project status

The hosted demo is free and runs in guest mode. Download any images you want to keep, as demo files expire when the service restarts. Open **Image** to start a prompt. Use **+** to import a reference or **@** to reuse a character, location or prop. Choose a model to see its aspect ratios and pixel dimensions. In the simulator, **Auto** follows the first reference or uses a square canvas when you start from text.

The simulator can render one to four variations with adjustable detail, resolution and background. **2K** and **4K** resize the demo photograph or reference to 2048 or 3840 pixels on its longest edge. **Transparent** exports the sample bottle as a cutout or frames your imported artwork on a clear canvas, preserving any existing transparency. Choose PNG or WebP for transparent output. The **Generate** button shows the provider price or **Free demo**. Download individual files and receipts from **My renders**.

In a local installation, choose **Sign in → Create an account** before generating. **My renders** retrieves your images and receipts when you sign back in from another browser. Email and password work out of the box. Google sign-in requires a configured OAuth client. [Account setup](CONTRIBUTING.md#accounts-and-saved-images)

The web application lives at the repository root. The [desktop roadmap](apps/desktop) and [mobile roadmap](apps/mobile) share this repository and its issue tracker. Follow the [web roadmap](https://github.com/EsquisseHQ/esquisse/issues/14) for work in this repository or visit the [Esquisse project board](https://github.com/orgs/EsquisseHQ/projects/1) for the product overview.

## V0.1 design decisions

The current prototype runs on SQLite. The approved design for the shared alpha calls for a separate generation worker, PostgreSQL and private object storage.

- [Product](docs/v0.1/product.md) and [architecture](docs/v0.1/architecture.md)
- [Engineering stack](docs/v0.1/stack.md) and [infrastructure](docs/v0.1/infrastructure.md)
- [Quality and delivery](docs/v0.1/quality-and-delivery.md) and [security and operations](docs/v0.1/security-and-operations.md)

## Get involved

**What’s missing from your creative workflow?** Tell us about the last time you ran into that problem. A concrete example gives other people something to build on.

- [Share an idea](https://github.com/EsquisseHQ/esquisse/discussions) — Suggest a tool, describe a frustration, or weigh in on someone else’s proposal.
- [Find a task](https://github.com/EsquisseHQ/esquisse/issues) — Pick up an issue, test a change, or help reproduce a bug.
- [Join the Esquisse Discord](https://discord.gg/qd6CPEhAQ) — Share your work in **#creations**, suggest improvements in **#ideas-and-feedback**, or find other contributors in **#contribute**.

Developers can start with the [setup instructions](CONTRIBUTING.md#developer-setup). Coding agents can follow [AGENTS.md](AGENTS.md). For more on how the community shapes Esquisse, visit the [wiki](https://github.com/EsquisseHQ/esquisse/wiki).

## License

Esquisse's code is released under the [MIT License](LICENSE). Integrated models and provider APIs have their own terms.
