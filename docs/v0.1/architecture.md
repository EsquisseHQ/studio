# Esquisse V0.1 architecture

LO2 approved this target architecture on November 29, 2026, based on the [V0.1 stack](stack.md). Future revisions should identify the decision being changed, the reason and the effects on users and existing data.

## Components

One repository holds a modular monolith with two processes that can run independently. The web studio and its API serve creators. A worker tracks each generation until it saves the result, even after the creator closes the browser.

| Module | Responsibility |
| --- | --- |
| Web studio | Present the Image, Video and Audio tools, references and elements, quotes, progress and gallery. |
| Catalog | Declare the inputs, formats and settings each model supports. Use these capabilities in the interface and in server-side validation. |
| Pricing and quotes | Calculate and store the quoted price, currency, fees, rate version, settings, references and expiration time. |
| Generation | Accept a quote, identify the job, manage state transitions and recovery, and issue a receipt. Image, Video and Audio share this engine. |
| Providers | Adapt job submission, status tracking and result retrieval to each provider's API. |
| Media and elements | Manage uploads, reusable elements and renders. PostgreSQL stores metadata and relationships. Private object storage holds shared files. |
| Identity and access | Enforce the same ownership and authorization rules for the website and MCP clients. |

## Generation workflow

1. The API checks the model's capabilities and issues a quote tied to the settings and reference versions. Changing any of those inputs requires a new quote.
2. The API records quote acceptance and enqueues the job with pg-boss in one PostgreSQL transaction. Repeated acceptance returns the same job.
3. The worker submits the request, stores the provider's request ID and continues tracking it independently of the browser. If the provider may have accepted a paid request and its status is unknown, flag the job for review before any resubmission.
4. The worker retrieves the file and saves it in private storage. The gallery checks access before serving the media or receipt. The receipt shows the accepted quote, the amount Esquisse collected and the confirmed provider cost when available.

## Implementation and verification order

1. **Image with a simulated provider.** Close the tab and restart the worker. Verify that the original job delivers one image and one receipt.
2. **First live provider.** Verify the references and downloaded result, then reconcile the quote with the provider's bill.
3. **Second image provider.** Verify that the catalog adapts the available settings and that the new connector uses the same workflow.
4. **Second media type, then MCP.** Run an audio clip through the shared engine, then expose a first MCP action. Requesting a quote is the proposed example.

Measure quote display latency, queue wait time, time at the provider and the delay between result availability and download separately. Hosting and capacity are infrastructure decisions.
