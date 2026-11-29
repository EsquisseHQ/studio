# Sécurité et exploitation Esquisse V0.1

Pilier validé par LO2 le 29 novembre 2026.

## Priorité de l’alpha

Protéger les références du créateur, maîtriser ce qu’une génération peut lui coûter et retrouver son travail après une panne. Dans le prototype local, les lectures d’image et de reçu utilisent un identifiant de tâche. Pour l’alpha partagée, la première évolution est de relier les ressources à une identité et de contrôler leur propriétaire côté serveur. Le parcours public reste une démo dans la configuration actuelle. [Routes du studio](../../app/api/studio/%5Baction%5D/route.ts)

| Sujet | Décision retenue | Preuve avant l’ouverture de l’alpha |
| --- | --- | --- |
| Comptes et médias | Appliquer les mêmes contrôles d’accès aux références, éléments, devis, tâches, rendus et reçus depuis le site et MCP. Garder le stockage privé et autoriser chaque téléchargement avant d’émettre un lien signé de courte durée. | Sur deux comptes de préproduction, chacun retrouve son propre travail. Le serveur refuse à l’autre compte et à une session anonyme l’accès privé et l’émission d’un lien. Vérifier aussi l’expiration du lien. |
| Clés et accès administratifs | Pour l’essai local, le testeur garde sa clé côté serveur sur sa machine. Pour l’alpha hébergée avec clé personnelle, utiliser un stockage chiffré par compte et par environnement. Seul le rôle d’exécution autorisé peut déchiffrer la clé pour le travail accepté. Donner au testeur une commande pour la retirer et lui indiquer comment la révoquer chez le fournisseur. Activer l’authentification multifacteur sur les comptes d’administration. | Retirer la clé de test et vérifier qu’une nouvelle soumission est bloquée. Contrôler les journaux et les reçus avec des valeurs fictives reconnaissables. |
| Dépenses | Réserver le coût estimé au moment de l’acceptation du devis, y compris pour les tâches simultanées. Appliquer un plafond par testeur et une enveloppe globale. Conserver l’identifiant fournisseur et permettre de suspendre les nouvelles soumissions d’un connecteur. | Avec un fournisseur simulé, deux clics sur le même devis produisent une seule soumission. Deux devis distincts au-delà de l’enveloppe ne peuvent pas être acceptés ensemble. Une réponse perdue laisse la réservation en attente de rapprochement. |
| Imports et vie des données | Vérifier côté serveur le type réel, la taille et les dimensions avant traitement. Informer le créateur des références transmises au fournisseur choisi. Prévoir l’export et la suppression des médias, avec une durée de conservation explicite pour les copies de sauvegarde. | Vérifier le refus d’un fichier hors limites et le retrait d’un média de la galerie et de l’accès serveur. Documenter le sort des liens déjà émis et des sauvegardes. |
| Surveillance | Relier web, file et worker par l’identifiant de génération. Suivre le délai des devis, l’âge des tâches, les erreurs fournisseur, les échecs de sauvegarde et les dépenses en attente de rapprochement. Exclure des journaux les clés, prompts, médias et liens signés. | Déclencher en préproduction une alerte de worker arrêté et une alerte de dépense incertaine. Le responsable doit pouvoir identifier la tâche et choisir l’action sans ouvrir le contenu du créateur. |
| Reprise | Restaurer PostgreSQL et une copie indépendante des médias dans un environnement isolé, avec les soumissions payantes suspendues. Rapprocher les travaux en cours avec les identifiants fournisseur avant la reprise de la file. | Retrouver un fichier téléchargeable, le bon propriétaire et le reçu correspondant. Mesurer le temps de reprise et la fenêtre de données potentiellement perdues. |

Un lien R2 signé donne accès à son détenteur jusqu’à son expiration. Pour une opération qui exige la vérification de l’identité à chaque lecture, faire passer le téléchargement par l’API authentifiée. [Documentation R2](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) · [Gestion des secrets selon OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)

## Qui intervient quand un incident survient

Pour l’alpha, LO2 décide de la suspension et de la reprise. Désigner avant l’ouverture le destinataire des alertes et la personne qui peut agir en son absence.

| Signal | Première action | Condition de reprise |
| --- | --- | --- |
| Suspicion d’accès au média d’un autre compte | Suspendre les téléchargements concernés, déterminer les ressources exposées et identifier les liens encore utilisables. | Vérifier le correctif avec deux comptes, traiter les liens en circulation et informer les créateurs concernés selon l’impact établi. |
| Clé exposée | Suspendre le connecteur pour le compte touché, prévenir le titulaire et révoquer la clé chez le fournisseur. | Examiner les travaux et dépenses de la période concernée, puis tester le remplacement de la clé. |
| Fournisseur susceptible d’avoir accepté une demande avant la coupure | Conserver l’état « à vérifier », le devis, la réservation et les identifiants. Consulter l’historique du fournisseur. | Rattacher le résultat à la tâche d’origine ou établir son échec. Une nouvelle dépense requiert une nouvelle acceptation lorsqu’une incertitude subsiste. |
| File bloquée ou sauvegarde de rendu en échec | Identifier l’étape en panne. Reprendre le suivi ou la copie depuis le résultat existant. | Vérifier que le média est lisible, que le reçu correspond et que la file recommence à avancer. |

Consigner pour chaque incident l’heure, les tâches concernées, l’impact confirmé, la décision de reprise et le test qui évitera une récidive. Le dépôt prévoit un [canal privé de signalement](../../SECURITY.md).

## Paramètres à fixer avant les premiers essais payants partagés

Valider avec LO2 les plafonds de dépense, la durée de conservation des médias et des sauvegardes, le canal d’alerte, ainsi que les objectifs de perte de données et de délai de reprise. Les premiers essais en préproduction permettront de vérifier que l’équipe peut tenir ces engagements.

[Produit](product.md) · [Infrastructure](infrastructure.md) · [Qualité et livraison](quality-and-delivery.md)
