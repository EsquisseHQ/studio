# Esquisse V0.1 infrastructure

LO2 approved this infrastructure plan on November 29, 2026 for the transition from the demo to a shared alpha. It follows the approved [stack](stack.md) and [architecture](architecture.md). At approval, `render.yaml` defined a free web service on the `prototype/image-studio` branch. The budget and instance sizes remain open.

## Where each component runs

| Component | Choice for the alpha | Purpose |
| --- | --- | --- |
| Studio and API | An always-on Render web service in Frankfurt | Serve Next.js at `esquisse.top`, check access, issue quotes and accept generation requests. Frankfurt is the initial choice for a European audience. |
| Generation | A Render background worker in the same region, built from the same commit as the web service | Read the pg-boss queue, call AI providers, resume tracking after interruptions and save results. Start with a CPU worker. Measure job age and memory use before increasing capacity. |
| Database and queue | A paid Render Postgres instance with point-in-time recovery | Store application data and host pg-boss. Connect the web service and worker over the internal network and restrict external access. |
| Media | A private Cloudflare R2 Standard bucket per environment, with EU jurisdiction for the European alpha | Store shared references and renders. After checking access, the API issues a short-lived signed URL for direct upload or download. The worker validates each uploaded file before use. Verify separately where each AI provider processes data. |
| AI execution | Official provider APIs initially, with local ComfyUI for trials | Measure cost per usable render and GPU time before deciding whether a dedicated GPU machine would help. |

Technical references include [Render regions](https://render.com/docs/regions), [background workers](https://render.com/docs/background-workers), [private networking](https://render.com/docs/private-network), [Postgres recovery](https://render.com/docs/postgresql-backups), [R2 data location](https://developers.cloudflare.com/r2/reference/data-location/) and [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/).

## From development to production

1. **Local development.** Run the web service and worker from the repository. Docker Compose supplies PostgreSQL, a local volume holds files, and a simulated provider lets developers work without AI charges. Verify real S3 operations in staging.
2. **Pull requests.** GitHub Actions builds the project, checks types and runs unit and Playwright tests with a temporary database and the simulated provider. A required test covers quoting, double-clicking Generate, closing the browser and restarting the worker.
3. **Staging.** Test a specific commit with its own database, bucket and secrets. Trigger live AI calls explicitly within an agreed budget. Start with a shared, on-demand environment.
4. **Production.** Define the web service, worker and database in the version-controlled Render Blueprint. Verify the current deployment before switching the deployment branch to `main`. Promote the tested commit, apply backward-compatible migrations once and verify a synthetic user journey. Keep the previous release available for rollback. It must be able to read data written after deployment. [Render deployments](https://render.com/docs/deploys)

## Operations and costs

- **Metrics.** Correlate web and worker logs by generation ID. Track quote latency, age of the oldest job, provider turnaround, failed saves and the number of paid attempts with uncertain status.
- **Access.** Give the worker the provider credentials it needs and limit storage permissions to its environment. Exclude keys, prompts, images and signed URLs from technical logs. Before inviting testers to an alpha that uses personal keys, define how to store and revoke them.
- **Recovery.** Test an isolated PostgreSQL restore and an independent copy of the media that must be retained. Verify that the render can be downloaded and matches its owner and receipt. Freeze paid calls during restoration, then reconcile in-flight jobs with provider IDs before restarting the queue.
- **Budget.** Include the always-on web service, worker, database, disk, backups and staging hours. Track R2 storage and operations, Render traffic and AI calls separately. Set an application-enforced usage cap per tester before live trials. Confirm the monthly budget and instance sizes using traffic measurements and early trial results. [Render pricing](https://render.com/pricing) · [R2 pricing](https://developers.cloudflare.com/r2/pricing/)

## Readiness for the alpha

In isolated staging, close the browser immediately after accepting a quote and restart the worker while it is tracking the job. Verify that the creator gets exactly one render and its receipt. Check that a second account cannot download the render and that the restored file still matches the receipt. Complete these checks with a first live generation on an explicitly approved budget.
