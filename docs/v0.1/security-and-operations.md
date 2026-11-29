# Esquisse V0.1 security and operations

LO2 approved this plan on November 29, 2026.

## Priorities for the alpha

Protect creators' references, limit what a generation can cost them and recover their work after a failure. The local prototype uses a job ID to retrieve images and receipts. For the shared alpha, the first change is to associate resources with an identity and verify ownership on the server. The current public configuration runs the demo. [Studio API routes](../../app/api/studio/%5Baction%5D/route.ts)

| Area | Decision | Evidence required before opening the alpha |
| --- | --- | --- |
| Accounts and media | Enforce the same access checks on references, elements, quotes, jobs, renders and receipts through both the website and MCP. Keep storage private. Authorize each download before issuing a short-lived signed link. | With two staging accounts, verify that each can retrieve its own work. The server must deny both the other account and an anonymous session access to private data and the ability to obtain a signed link for it. Verify link expiration too. |
| Keys and administrative access | In a local trial, the tester keeps their key on the server side of their own machine. For the hosted alpha with personal keys, encrypt keys per account and environment. Only the authorized runtime role may decrypt a key for an accepted job. Give testers a way to remove their key and instructions for revoking it with the provider. Enable multifactor authentication on administrative accounts. | Remove a test key and verify that the system blocks new submissions. Use recognizable dummy values to check logs and receipts for leaks. |
| Spending | Reserve the estimated cost when a quote is accepted, including concurrent acceptances. Enforce a per-tester cap and an overall budget. Keep the provider request ID and support suspending new submissions through a connector. | With a simulated provider, two clicks on the same quote result in one submission. Two separate quotes that together exceed the budget cannot both be accepted. A lost response leaves the reservation pending reconciliation. |
| Uploads and data retention | Verify actual file type, size and dimensions on the server before processing. Tell creators which references go to the selected provider. Support media export and deletion, with an explicit backup retention period. | Verify that the server rejects a file outside the limits. After media removal, verify that it disappears from the gallery and can no longer be retrieved through the server. Document what happens to previously issued links and backups. |
| Monitoring | Correlate the web service, queue and worker by generation ID. Track quote latency, job age, provider errors, failed saves and spending pending reconciliation. Exclude keys, prompts, media and signed links from logs. | In staging, trigger alerts for a stopped worker and an uncertain charge. The responder should be able to identify the job and choose an action without opening the creator's content. |
| Recovery | Restore PostgreSQL and an independent copy of the media in an isolated environment with paid submissions paused. Reconcile in-flight jobs against provider IDs before restarting the queue. | Recover a downloadable file with the correct owner and matching receipt. Measure recovery time and the potential data-loss window. |

Anyone holding a signed R2 link can use it until it expires. If an operation requires an identity check on every read, serve the download through the authenticated API. [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) · [OWASP secrets management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)

## Incident response

For the alpha, LO2 decides when to suspend and resume service. Before opening the alpha, name the person who receives alerts and a backup who can act in their absence.

| Signal | First action | Recovery criteria |
| --- | --- | --- |
| Suspected access to another account's media | Suspend the affected downloads, determine which resources were exposed and identify links that still work. | Verify the fix with two accounts, address outstanding links and notify affected creators according to the confirmed impact. |
| Exposed key | Suspend the connector for the affected account, notify the key holder and revoke the key with the provider. | Review jobs and spending during the affected period, then test the replacement key. |
| A provider may have accepted a request before the connection dropped | Keep the job flagged for review. Preserve the quote, reservation and IDs, and check the provider's request history. | Attach the result to the original job or establish that it failed. If uncertainty remains, any new spending requires fresh acceptance. |
| Stalled queue or failed render save | Identify the failed step. Resume tracking or copy the existing result. | Verify that the media can be read, the receipt matches and jobs are moving through the queue again. |

For each incident, record the time, affected jobs, confirmed impact, decision to resume and a test to prevent recurrence. The repository provides a [private reporting channel](../../SECURITY.md).

## Decisions before the first shared paid trials

Confirm spending caps, media and backup retention periods, the alert channel, the maximum acceptable data loss and the recovery time target with LO2. Use early staging trials to verify that the team can meet those commitments.

[Product](product.md) · [Infrastructure](infrastructure.md) · [Quality and delivery](quality-and-delivery.md)
