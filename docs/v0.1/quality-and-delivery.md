# Esquisse V0.1 quality and delivery

LO2 approved this plan on November 29, 2026.

## Current checks

For pull requests targeting `main` and pushes to that branch, the [GitHub Actions workflow](../../.github/workflows/studio.yml) installs dependencies from the lockfile, builds for production and runs Playwright on Chromium. At approval, the local suite contained 22 tests covering double-clicks, lost provider responses, references and downloads, among other cases. The test provider simulates FLUX. The [Render configuration](../../render.yaml) still points to the `prototype/image-studio` deployment branch.

## How to decide whether to ship

| Decision | Evidence to collect | When to proceed |
| --- | --- | --- |
| Merge a change | GitHub Actions builds and checks the candidate. Gradually add ESLint, formatting checks, Vitest coverage for quote rules and Playwright coverage for critical workflows. For UI changes, verify the browser workflow against its acceptance criteria and check keyboard controls, focus and error states. | Merge when the relevant checks pass and the change meets its acceptance criterion. For a regression fix, include a test that reproduces the defect when automation is appropriate. |
| Open the Image alpha | In isolated staging, a tester completes their own brief using a compatible key and an agreed budget. They explain the price before clicking, use their reference, recover the image after closing the studio, download the file and receipt, and reuse their element. They say whether they would keep the render and how many attempts it took. | Open the alpha once the workflow works end to end and proves useful on a real brief. Repeat the paid trial when a change to the provider, rate or handling of references warrants it. |
| Publish a release | Identify the commit verified in staging. Check migration compatibility with the web service, worker and in-flight jobs. Promote that commit. On the public domain, verify the deployed version, open Image and complete a free synthetic generation through download. | Record the release, the public check result and the compatible rollback version. If the check fails, pause the rollout and restore service before resuming. |

## Defects that block the affected release

- **Price or spending.** The job uses a different quote from the one accepted, the receipt is misleading, or the system submits a new paid request while the previous outcome is unknown. Count both provider calls and receipts in tests.
- **Media ownership.** A second account can read the first account's reference, render or receipt. Test that the server denies access.
- **Lost work.** Restarting the worker loses an accepted job, or the exported image or format differs from what was promised. Verify recovery under the same job ID and open the downloaded file.
- **Unusable workflow.** A creator cannot complete an essential action in the browser using a keyboard. Check reference selection, quote acceptance and download in particular. Supplement axe checks with a keyboard walkthrough.

## Responding to a faulty release

If pricing, access rights or a paid submission is affected, suspend the affected action. Roll back to the last compatible web and worker versions. Preserve quotes, receipts and provider IDs, then reconcile in-flight jobs before resuming. The rollback must preserve creators' legitimate writes.

## First delivery task after approval

When introducing the worker, automate this sequence in staging: accept a quote, close the browser, restart the worker and verify one render and one receipt. Record the number of submissions to the simulated provider. Before the first release from `main`, align the Render deployment branch and verify the commit actually served at `esquisse.top`.

[Approved product scope](product.md) · [Architecture](architecture.md) · [Infrastructure](infrastructure.md)
