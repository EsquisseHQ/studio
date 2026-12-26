# Studio data and backups

The Next.js server uses `ESQUISSE_DATA_DIR` (default `.esquisse`). Keep that directory private and outside the public web root. Git ignores the default location.

| Location | Data |
| --- | --- |
| `accounts.sqlite` | Better Auth users, credentials, sessions and the generated local session secret when one is needed |
| `studio.sqlite` | Quotes, ownership, prompts, attempts, image bytes, variants, receipts, supplier charges and API credit records |
| Browser | Local preferences, drafts, reference library and guest history pointers |
| ToAPIs | Confirmed live Muse submissions send the prompt and uploaded references to the supplier. Treat its reference URLs as public links. |

Sign in before generating. Anyone who knows a guest render ID can retrieve that render as a guest. Signing in does not claim old guest work. The server checks ownership on signed-in gallery, image, receipt, status and replay requests.

## Private ERP

The overview shows all-time counts and a UTC production chart for 7, 30 or 90 days. Accounts and Generations support search and CSV download of matching rows across pages. The finance and supplier tables export the latest 25 Muse batches. Prompts, emails, file URLs and credentials are excluded.

Use **Nouvelle tâche** to add work, then **Terminer** or **Rouvrir** to update its status. Under **Finances**, record non-generation expenses in USD with up to two decimals. Cancel or reinstate an entry to correct the running total. These actions update the private Studio database only. They never charge a card or alter customer balances. Avoid duplicating provider costs already included in the margin.

Set `ESQUISSE_ADMIN_USER_ID` in the local server environment to the intended Better Auth user ID. Restart and visit `/admin` on loopback while signed in. Hosted origins and all other accounts get a 404. The dashboard is in French. It counts all stored Studio images and shows the latest 25 Muse batches with pseudonymous account labels. The cost summary covers all ToAPIs Muse attempts. Merely viewing it makes no supplier call.

Each submitted slot has one cost record. The original batch receipt contributes the customer debit once. Confirmed charges use integer millionths of a US dollar from [ToAPIs billing](https://docs.toapis.com/docs/en/api-reference/tasks/image-status). A confirmed refund contributes zero. Missing amounts remain open even if the image arrived. The verification button only reads known pending task IDs. Investigate missing IDs directly with the supplier before retrying. Failed downloads can still incur costs.

Direct pilot customer debits are zero. The dashboard measures usage margin, including the nominal value of promotional provider credits. Finance shows live deposits less recorded refunds separately from usage. The margin excludes payment fees, taxes and infrastructure. Simulated prices and credit grants never count as sales.

## Recovery

1. Pause writes to both databases and wait for active jobs to finish. Run `pnpm backup:studio` from the Studio root. This manual command uses SQLite backup for each database, including committed WAL data, and checks database integrity and foreign keys. Only snapshots with a `COMPLETE` marker passed both checks.
2. Keep the printed directory private. It contains sensitive account and image data in plain SQLite files. Store an encrypted copy off the machine for disaster recovery. Protect the provider master key or local `provider.key` and environment secrets separately. The command excludes those files and browser data.
3. To restore, stop the server. Copy both database files from a complete snapshot to a fresh private directory and restore the matching secrets separately. Point `ESQUISSE_DATA_DIR` to it. Verify sign-in, gallery and downloads before resuming writes. Reconcile any provider requests since the snapshot to prevent duplicate work. Keep the old directory intact.

## Before opening to users

Use one always-on Node instance with HTTPS and a persistent volume. The existing demo deployment does not provision this storage. See [prepaid Muse](prepaid-muse.md) for the separate hosted configuration, email delivery, wallet modes, deletion scope and outstanding production checks. Schedule off-machine backups, test recovery and restrict guest access and uploads. Public Muse generation is disabled by default.
