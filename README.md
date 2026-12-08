<p align="center"><img src="./esquisse-logo.png" alt="Esquisse" width="112"></p>

# Esquisse

**[Join the Esquisse Discord](https://discord.gg/qd6CPEhAQ)** · [Try the demo](https://esquisse.top/image) · [Get involved](#get-involved)

We’re building Esquisse with the creators and developers who use it. You can try the demo, share what’s missing from your workflow, and help decide which tools we build next.

Esquisse is an open-source web studio for generative media, starting with images. Before you generate, you should be able to see what the model provider charges, what Esquisse keeps, and how much you’ll pay.

Read our commitments on pricing, billing, cancellation and fair compensation in the [business principles](BUSINESS_PRINCIPLES.md).

**Pricing → Image and Video** compares Studio and API rates from seven selected platforms. Open a model configuration to see each source, billing unit and verification time. Each verified pay-per-use USD rate counts once in its channel for 24 hours. For supported subscriptions, the summary selects the individual annual plan with the lowest monthly commitment among those with a verified image or credit allowance for the configuration. Open the platform to compare the eligible tiers. Estimates assume full use of the allowance and stay outside the pay-per-use average. Video configurations compare five seconds at 16:9. Editing uses five seconds of source footage and five seconds of output. Draft prices cover the preview. Missing rates are marked “Price not found”.

Run `python scripts/collect-image-prices.py` from the repository root to refresh the local snapshot. The script reads public pricing documents and catalogs, writes verification records under `.esquisse/price-evidence/`, and preserves the previous timestamp when a source fails. The fal model pages publish resolution adjustments and token billing terms.

The **Image price panel** GitHub workflow schedules a collection every six hours and retains evidence artifacts for 90 days. To serve the feed after publication review, enable the repository variable `PUBLISH_IMAGE_PRICE_FEED=true` and set `ESQUISSE_IMAGE_PRICE_FEED=github` on the web service. The data branch is `image-prices`. Local previews read the snapshot from disk on each pricing request.

![Image Studio with its prompt composer, reference and element pickers, model settings and upfront quote](.github/image-studio-demo.png)

In Image Studio, **Filter** narrows the gallery by source, model, date range, favorites or downloads. Open **View** to switch between square tiles and masonry, group renders by date or adjust card size up to one image per row. The studio remembers your view settings in this browser.

**Video → Create Video** lets you prepare a shot with references or start and end frames, choose a model and preview a draft. The history supports filters and list, grid and masonry layouts. Video drafts last for the current session.

**Audio → Text to Speech** offers a model picker, voice auditions, reference media and audio history. Generation calls the selected model through fal using the same server-side `FAL_KEY` and pilot-account access as the image studio. The public demo supports exploring the controls and voice previews. Recorded takes and settings are saved in the current browser.

**Models → Model Catalog** compares the 29 featured variants from the Artificial Analysis Intelligence chart using the Artificial Analysis Intelligence Index and a dated snapshot of uncached input and output token rates. Adjust the token counts in the table header, inspect a price breakdown or select two variants to preview the same prompt. A dash indicates an unavailable estimate. Live language inference and Esquisse billing are pending.

**Models → Playground** opens Agent chat with writing prompts and studio shortcuts. Classic chat offers a focused composer. Both modes support model selection, attachments and request previews. Use the toggle beside Playground to switch between the full sidebar and its icon rail. Under Folders, create a folder, then use the folder icon beside a discussion to move it. Folders and discussion history are available while the Playground page is open. Trying a catalog model opens Classic chat with that model selected.

**Agentic → Régie** opens the agent workspace. Use Projects to organize chats and Skills to add a workflow to your brief. Open Memory in the sidebar to save a note, import a TXT or Markdown file, or reuse a note in chat. Memories are stored in the current browser.

Under **Connectors**, explore the app catalog or save a custom MCP endpoint. My connectors distinguishes saved entries from authorized accounts. To enable account authorization, configure the server-side Pipedream settings in `.env.example`.

**Playground → Battle** compares two models side by side. Type @ to choose each contender, send a shared prompt, then vote on the replies. Each follow-up includes that contender’s own earlier answers. The first live request prompts for an OpenRouter key. Both requests use your OpenRouter account. The key, conversation and votes stay in tab memory until you leave the Playground.

Choose **+ → Add files** for TXT, Markdown, CSV or JSON attachments up to 15 MB each. Choose Chat or Agent for the duel. The task menu offers Auto, Text, Code and Web Search, with **Model** beside it to edit either contender. The starters below the composer help you plan a mission, automate a task or compare answers to a question. Web Search runs a search for each contender through OpenRouter.

## Esquisse API

Open **More → API** to issue or revoke a personal `esq_` key. Send it as a Bearer token to `POST /v1/images/generations`. Each logical request needs its own `Idempotency-Key`. The free `esquisse-demo` model works without a supplier account. The `nano-banana-pro` API uses Rendergrid and the server's supplier key. GetVibe White and Google Cloud are available in the local studio pilot. Image Studio uses the same generation endpoint with a browser session and its accepted quote.

The developer API accepts `prompt`, `aspect_ratio`, `resolution`, `output_format` and optional base64 `references`. Download the returned `image_url` with an active key belonging to the same account. Each account starts with zero API credit. A paid submission reserves its quoted price. A definitive rejection releases it, and an ambiguous delivery keeps it reserved to prevent duplicate spending. API credit is operator-issued, with no automatic top-ups or checkout.

After opening the API key panel, an operator can grant pilot credit with `node --env-file-if-exists=.env.local scripts/grant-api-credit.mjs ACCOUNT_ID USD_CENTS UNIQUE_REFERENCE`. Use a unique grant reference to make retries safe. The daily pilot quota is 100 new requests per account (UTC). Set `ESQUISSE_API_MARKUP_CENTS` for a fixed per-image developer fee. It defaults to zero. Pricing shows the fee and the total before tax. Public demo deployments keep paid submissions disabled.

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
