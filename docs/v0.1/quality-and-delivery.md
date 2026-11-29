# Qualité et livraison Esquisse V0.1

Pilier validé par LO2 le 29 novembre 2026.

## Ce qui existe

Le [workflow GitHub Actions](../../.github/workflows/studio.yml) prévoit une installation depuis le fichier de verrouillage, un build de production et Playwright sur Chromium pour les pull requests vers `main` et les envois sur cette branche. La suite locale contient 22 tests. Elle couvre notamment les doubles clics, une réponse fournisseur perdue, les références et le téléchargement. Le fournisseur de test simule FLUX. Le [fichier Render](../../render.yaml) désigne encore `prototype/image-studio` comme branche de déploiement.

## Trois décisions de livraison

| Moment | Preuve attendue | Décision |
| --- | --- | --- |
| Fusionner une modification | GitHub Actions compile et exécute les contrôles sur la version candidate. Ajouter progressivement ESLint, vérification du format, Vitest pour les règles de devis et Playwright pour les parcours critiques. Pour une modification d’interface, comparer le résultat attendu sur ordinateur et mobile et contrôler le clavier, le focus et les états d’erreur. | Fusionner lorsque les contrôles applicables passent et que le changement satisfait son critère d’acceptation. Une correction de régression inclut un test qui reproduit le défaut lorsque l’automatisation est pertinente. |
| Ouvrir l’alpha Image | En préproduction isolée, un testeur réalise son brief avec une clé compatible et un budget convenu. Il explique le prix avant le clic, utilise sa référence, retrouve son image après fermeture, télécharge le fichier et le reçu, puis réutilise son élément. Il indique s’il garderait le rendu et combien d’essais il lui a fallu. | Ouvrir l’alpha après preuve du parcours technique et de son utilité sur un brief réel. Refaire l’essai payant lorsqu’un changement de fournisseur, de tarif ou de transmission des références le justifie. |
| Publier une version | Identifier le commit vérifié en préproduction. Vérifier la compatibilité des migrations avec le web et le worker, y compris les tâches en cours. Promouvoir ce commit et vérifier sur le domaine public la version servie, l’ouverture d’Image et un parcours synthétique gratuit jusqu’au téléchargement. | Consigner la version, le résultat du contrôle public et la version de repli compatible. Si le contrôle échoue, suspendre la livraison et rétablir le service avant de reprendre. |

## Défauts qui bloquent la livraison concernée

- **Prix ou dépense.** Devis accepté différent de celui utilisé, reçu trompeur ou nouvelle soumission payante alors que le sort de la précédente reste inconnu. Vérifier en test le nombre d’appels fournisseur autant que le nombre de reçus.
- **Propriété des médias.** Un deuxième compte peut lire une référence, un rendu ou un reçu du premier. Tester le refus côté serveur.
- **Perte du travail.** Un redémarrage du worker fait disparaître une tâche acceptée, ou l’export ne contient pas l’image et le format annoncés. Vérifier la reprise sur le même identifiant et ouvrir le fichier téléchargé.
- **Parcours impraticable.** Le créateur ne peut pas effectuer une action indispensable au clavier ou sur mobile. Vérifier en particulier la sélection d’une référence, l’acceptation du devis et le téléchargement. Compléter axe par un essai au clavier.

## Réagir à une mauvaise version

Si le prix, les droits d’accès ou une soumission payante sont en cause, suspendre l’action touchée. Revenir au dernier web et worker compatibles, conserver devis, reçus et identifiants fournisseur, puis rapprocher les tâches en cours avant toute reprise. Un retour de code ne doit pas annuler les écritures légitimes des créateurs.

## Premier travail à réaliser après validation

À l’introduction du worker, automatiser en préproduction le scénario « devis accepté → fermeture du navigateur → redémarrage du worker → un rendu et un reçu ». Enregistrer le nombre de soumissions au fournisseur simulé. Avant la première publication issue de `main`, aligner la branche Render et vérifier le commit effectivement servi sur `esquisse.top`.

[Produit validé](product.md) · [Architecture](architecture.md) · [Infrastructure](infrastructure.md)
