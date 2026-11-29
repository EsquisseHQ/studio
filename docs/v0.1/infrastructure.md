# Infrastructure Esquisse V0.1

Infrastructure cible validée par LO2 le 29 novembre 2026 pour le passage de la démo à une alpha partagée. Elle s’appuie sur le [stack](stack.md) et l’[architecture](architecture.md) retenus. À la date de validation, le fichier `render.yaml` décrit un service web gratuit sur la branche `prototype/image-studio`. Le budget et la taille des instances restent à déterminer.

## Où tourne chaque brique

| Brique | Choix retenu pour l’alpha | Rôle |
| --- | --- | --- |
| Studio et API | Un service web Render en permanence, à Francfort | Servir Next.js sur `esquisse.top`, contrôler les accès, établir les devis et accepter les générations. Francfort est l’hypothèse de départ pour un premier public européen. |
| Génération | Un Background Worker Render dans la même région, issu du même commit que le web | Lire la file pg-boss, appeler les fournisseurs IA, reprendre le suivi après une interruption et conserver le résultat. Commencer avec un worker CPU. Mesurer l’âge des tâches et la mémoire consommée avant d’augmenter sa capacité. |
| Base et file | Une instance Render Postgres payante avec restauration à un instant donné | Héberger les données métier et pg-boss. Utiliser la connexion interne pour le web et le worker, et restreindre les accès externes. |
| Médias | Un bucket privé Cloudflare R2 Standard par environnement, avec juridiction UE pour l’alpha européenne | Conserver les références partagées et les rendus. Après vérification des droits, l’API émet une URL signée courte pour l’envoi ou le téléchargement direct. Le worker valide le fichier reçu avant utilisation. La localisation du traitement par les fournisseurs IA se vérifie séparément. |
| Exécution IA | API officielles au départ, ComfyUI en local pour les essais | Mesurer le coût par rendu exploitable et le temps GPU avant de décider si une machine GPU dédiée apporte un gain. |

Sources techniques : [régions Render](https://render.com/docs/regions), [workers](https://render.com/docs/background-workers), [réseau privé](https://render.com/docs/private-network), [restauration PostgreSQL](https://render.com/docs/postgresql-backups), [localisation R2](https://developers.cloudflare.com/r2/reference/data-location/), [URL signées R2](https://developers.cloudflare.com/r2/api/s3/presigned-urls/).

## Du développement à la production

1. **Local.** Lancer le web et le worker depuis le dépôt. Docker Compose fournit PostgreSQL, un volume local conserve les fichiers et un fournisseur simulé permet de développer sans frais IA. Valider les opérations S3 réelles en préproduction.
2. **Pull request.** GitHub Actions construit le projet, vérifie les types et exécute les tests unitaires et Playwright avec une base temporaire et le fournisseur simulé. Un parcours obligatoire couvre le devis, le double clic, la fermeture du navigateur et la reprise du worker.
3. **Préproduction.** Tester une version identifiée par son commit, avec sa propre base, son bucket et ses secrets. Les appels IA réels sont déclenchés explicitement dans une enveloppe définie. Commencer avec un environnement partagé à la demande.
4. **Production.** Décrire le web, le worker et la base dans le Blueprint Render versionné. Basculer la branche de publication vers `main` après vérification du déploiement actuel. Promouvoir le commit testé, appliquer les migrations rétrocompatibles une fois, vérifier un parcours synthétique, puis conserver la version précédente pour le retour arrière. Le retour du code à une ancienne version doit rester compatible avec les données écrites depuis le déploiement. [Déploiements Render](https://render.com/docs/deploys).

## Exploitation et coûts

- **Mesures.** Relier les journaux du web et du worker par l’identifiant de génération. Suivre la latence des devis, l’âge de la plus ancienne tâche, le délai fournisseur, les échecs de sauvegarde et le nombre de tentatives payantes au statut incertain.
- **Accès.** Donner au worker les secrets fournisseurs nécessaires et limiter les autorisations de stockage à son environnement. Exclure les clés, prompts, images et URL signées des journaux techniques. Pour une alpha avec clés personnelles, définir leur mode de conservation et de révocation avant d’accueillir des testeurs.
- **Reprise.** Tester une restauration PostgreSQL isolée et une copie indépendante des médias à conserver. Réussite du test : retrouver un rendu téléchargeable, le bon propriétaire et le reçu associé. Geler les appels payants pendant la restauration, puis rapprocher les tâches en cours avec les identifiants fournisseur avant de reprendre la file.
- **Budget.** Additionner web permanent, worker, base, disque, sauvegardes et heures de préproduction. Suivre séparément stockage et opérations R2, trafic Render et appels IA. Fixer un plafond d’usage applicatif par testeur avant les essais réels. Le budget mensuel et la taille des instances restent à valider selon le trafic et les premiers essais. [Tarifs Render](https://render.com/pricing) · [Tarifs R2](https://developers.cloudflare.com/r2/pricing/).

## Critère de passage à l’alpha

Sur la préproduction isolée, fermer le navigateur juste après l’acceptation d’un devis, redémarrer le worker pendant le suivi et retrouver un seul rendu et son reçu. Vérifier aussi qu’un second compte ne peut pas télécharger ce rendu et qu’un fichier restauré correspond encore au reçu. Une première génération réelle, explicitement budgétée, complète ces essais.
