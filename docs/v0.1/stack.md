# Stack Esquisse V0.1

Validé par LO2 le 29 novembre 2026. Cette version sert de base à la conception de l’architecture. Les choix peuvent évoluer selon les essais, les performances mesurées et les besoins du studio. La validation porte sur le choix des outils. Leur installation et leur mise en service suivent l’avancement du produit.

| Compartiment | Choix retenus |
| --- | --- |
| Front-end | TypeScript strict, React, Next.js App Router, HTML natif et CSS avec variables. Conserver le CSS existant. Utiliser Radix UI pour les interactions complexes. |
| Design UI/UX | Penpot pour les maquettes et prototypes, variables partagées pour les couleurs, la typographie, les espacements et les états, Storybook pour examiner les composants implémentés. |
| Back-end | Node.js LTS, TypeScript, Route Handlers de Next.js, Zod et Sharp. Introduire pg-boss pour les tâches longues, Better Auth à l’ouverture des comptes et FFmpeg au premier besoin de traitement audio ou vidéo. |
| Data | PostgreSQL, Drizzle ORM et migrations SQL pour les données métier. Stockage objet compatible S3 pour les médias. IndexedDB pour les références locales du navigateur. |
| IA, modèles et fournisseurs | API officielles, un connecteur TypeScript par fournisseur, ComfyUI pour les workflows locaux et SDK MCP TypeScript pour l’accès depuis les agents. |
| Développement et tests | GitHub, pnpm, TypeScript strict, ESLint, Prettier, Vitest, Playwright et GitHub Actions. Utiliser axe pour les contrôles d’accessibilité et les Core Web Vitals pour mesurer l’expérience dans le navigateur. |

## Essais IA retenus

| Usage | Candidat ou point de comparaison |
| --- | --- |
| Image depuis du texte | Prendre le connecteur FLUX 1.1 [pro] existant comme point de comparaison et tester GPT Image 2.6 Sunburst sous réserve d’accès API. |
| Édition avec références | Tester MAI-Image-2.7 sous réserve d’accès API. Mesurer la fidélité au personnage, au produit ou au lieu, le délai et le coût par image retenue. |
| Vidéo | Tester l’API vidéo de Google sur un clip guidé par une image. |
| Voix | Tester ElevenLabs sur la voix française. Le choix du moteur musical reste ouvert. |
| Agents | Tester Claude sur la transformation d’un brief en appels d’outils. |

## Suite

L’étape suivante consiste à définir l’architecture, puis à choisir l’infrastructure adaptée. Une révision du stack pourra préciser le choix modifié et la raison du changement.
