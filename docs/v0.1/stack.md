# Esquisse V0.1 engineering stack

LO2 approved these technology choices on November 29, 2026 as the basis for the architecture. Adoption follows the product rollout. Tests, measured performance and the studio's needs will inform future revisions.

| Area | Technology choices |
| --- | --- |
| Frontend | Use strict TypeScript, React, Next.js App Router, native HTML and CSS custom properties. Keep the existing CSS. Use Radix UI for complex interactions. |
| UI and UX design | Use Penpot for mockups and prototypes. Share design tokens for colors, typography, spacing and interaction states. Review implemented components in Storybook. |
| Backend | Use Node.js LTS, TypeScript, Next.js Route Handlers, Zod and Sharp. Introduce pg-boss for long-running jobs, Better Auth when accounts launch, and FFmpeg when audio or video first needs processing. |
| Data | Use PostgreSQL, Drizzle ORM and SQL migrations for application data. Store media in S3-compatible object storage and local browser references in IndexedDB. |
| AI models and providers | Use official APIs with one TypeScript connector per provider, ComfyUI for local workflows and the TypeScript MCP SDK for agent access. |
| Development and testing | Use GitHub, pnpm, strict TypeScript, ESLint, Prettier, Vitest, Playwright and GitHub Actions. Check accessibility with axe and measure the browser experience with Core Web Vitals. |

## Planned model trials

| Use case | Candidate or baseline |
| --- | --- |
| Text to image | Use the existing FLUX 1.1 [pro] connector as the baseline. Test GPT Image 2.6 Sunburst if API access is available. |
| Reference-guided editing | Test MAI-Image-2.7 if API access is available. Measure character, product or location fidelity, turnaround time and cost per image the creator keeps. |
| Video | Test Google's video API on an image-guided clip. |
| Voice | Test ElevenLabs for French speech. The choice of music engine remains open. |
| Agents | Test how Claude translates a creative brief into tool calls. |

## Next steps

Use these choices to define the architecture, then select the infrastructure that supports it. Record what changes in each stack revision and why.
