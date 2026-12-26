# Image Studio feature inventory

The reference for this review is [491afa2](https://github.com/EsquisseAI/esquisse/commit/491afa2). The active catalog changed after that commit. Model selection, provider selection and price comparison are separate controls.

## How routing works

| Selection | Expected behavior | Regression coverage |
| --- | --- | --- |
| Auto with Esquisse alone | Uses the free Bloom simulator. The prompt stays in the composer. | [Muse switching](../tests/muse.spec.ts) |
| Auto with multiple providers | Applies the chosen provider priority to eligible models. Changing models keeps the selected providers. | [Routing](../tests/studio-provider.spec.ts) |
| Cheapest | Compares the total for a matching format and batch, including any external service fee. | [Routing](../tests/studio-provider.spec.ts) |
| Fastest | Uses available timing data. When timings are missing, the preview explains that it shows price only. | [Muse preview](../tests/muse.spec.ts) |
| Quality | Available in the provider panel with multiple providers selected. For images the routing score uses resolution. | [Routing](../tests/studio-provider.spec.ts) |
| Specific model | Restricts the comparison to that model. A comparison or a fallback preview never submits a generation. | [Routing](../tests/studio-provider.spec.ts) |

The image composer opens on Muse Image 2.0. A live submission requires a configured local pilot, Muse selected explicitly, Esquisse as the only provider and confirmation of the USD amount. The preview shows the configured supplier's rate without a key. ToAPIs and Meta are mutually exclusive. Sample timings and prices in **Try demo** are illustrative.

## Other controls to preserve when changing the catalog

| Surface | User-visible behavior | Checks |
| --- | --- | --- |
| Navigation and search | Image shortcuts, keyboard access, model deep links, Popular models and search. More and Less appear once the menu exceeds five models. | [Shortcuts](../tests/image-links.spec.ts), [search](../tests/image-simulators.spec.ts) |
| Composer | Prompt, ordered references, model-specific sizes, aspect ratios and batch count. The simulators also expose quality, transparency and file format. | [Muse](../tests/muse.spec.ts), [settings](../tests/image-settings.spec.ts) |
| Gallery | Filter by source, model, date, favorites and downloads. Archived models appears only when there are retired-model receipts. Reusing an unavailable model falls back to a simulator. | [Gallery](../tests/gallery-filters.spec.ts) |
| Pricing | Expand each model for its supported resolutions. Inspect supplier cost and fees, compare equal units, vary quantity and rank prices. The display currency follows the account preference and keeps a USD reference. | [Rates](../tests/image-simulators.spec.ts), [comparison](../tests/price-tools.spec.ts), [currency](../tests/display-currency.spec.ts) |
| Layers | Import, favorites, save and reopen, compare original, undo, redo, export, review a supplier quote, cancel and resume a pending request without submitting twice. | [Layers](../tests/layers.spec.ts) |
| Face and Character Swap | Keep the image roles in order, check consent, review a quote, cancel, check status and open a result in Layers. | [Swap](../tests/swap.spec.ts) |

## Scope of the catalog change

- Bloom, Grain and Ink share the free local renderer. Layers and both swap tools currently simulate model operations. Supplier confirmations are tested with mock quotes.
- Muse is available in Create Image only. The developer generation API accepts the three simulators and the previous free alias. Retired paid IDs cannot start new jobs. Original receipts and provider adapters are retained.
- The previous supplier-specific prices and availability are no longer applicable. The comparison UI can display matching provider offers when they exist. A missing market rate should remain unpublished.
- The browser tests use isolated data and provider doubles. They cannot establish live delivery or the quality of an image.

## Repeat the checks

After a production build, run these from the repository root with the project's browser installed.

~~~sh
pnpm exec playwright test tests/image-links.spec.ts tests/image-simulators.spec.ts tests/image-settings.spec.ts tests/muse.spec.ts tests/gallery-filters.spec.ts tests/display-currency.spec.ts tests/price-tools.spec.ts tests/layers.spec.ts tests/swap.spec.ts --output=test-results/image-studio
pnpm exec playwright test tests/studio-provider.spec.ts --grep "image|Esquisse Bloom|Cheapest shortcut follows" --output=test-results/image-routing
~~~
