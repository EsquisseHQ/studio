# Architecture Esquisse V0.1

Architecture cible validée par LO2 le 29 novembre 2026, sur la base du [stack V0.1](stack.md). Une révision ultérieure pourra préciser le choix qui change, sa raison et son effet sur les utilisateurs et les données existantes.

## Découpage

Un seul dépôt contient un monolithe modulaire et deux programmes exécutables séparément. Le studio web et son API répondent aux créateurs. Un worker assure le suivi des générations jusqu’à la sauvegarde du résultat, y compris après la fermeture du navigateur.

| Module | Responsabilité |
| --- | --- |
| Studio web | Présenter les outils Image, Vidéo et Audio, les références et éléments, le devis, la progression et la galerie. |
| Catalogue | Déclarer les entrées, formats et réglages acceptés par chaque modèle. Ces capacités alimentent l’interface et la validation côté serveur. |
| Tarifs et devis | Calculer et conserver le prix proposé, la devise, les frais, la version du tarif, les réglages, les références et l’expiration. |
| Générations | Accepter un devis, identifier la tâche, gérer ses transitions et ses reprises, puis produire le reçu. Image, Vidéo et Audio partagent ce moteur. |
| Fournisseurs | Traduire la soumission, le suivi et la récupération du résultat pour chaque API fournisseur. |
| Médias et éléments | Gérer imports, éléments réutilisables et rendus. PostgreSQL porte les métadonnées et les relations. Le stockage objet privé conserve les fichiers partagés. |
| Identité et accès | Appliquer les mêmes règles de propriété et d’autorisation au site et aux clients MCP. |

## Parcours de référence

1. L’API vérifie les capacités du modèle et émet un devis lié aux réglages et aux versions des références. Une modification de ces entrées entraîne un nouveau devis.
2. L’acceptation du devis et la mise en file avec pg-boss sont enregistrées dans la même transaction PostgreSQL. Une acceptation répétée retrouve la même tâche.
3. Le worker soumet la demande, conserve l’identifiant fournisseur et poursuit le suivi indépendamment du navigateur. Si le fournisseur a pu accepter une commande payante dont l’état reste inconnu, la tâche passe à vérifier avant toute nouvelle soumission.
4. Le worker récupère le fichier et le sauvegarde dans le stockage privé. La galerie donne accès au média et au reçu après contrôle des droits. Le reçu distingue le devis accepté, le montant collecté par Esquisse et le coût fournisseur confirmé lorsqu’il est disponible.

## Ordre de réalisation et vérification

1. **Image avec fournisseur simulé.** Fermer l’onglet puis redémarrer le worker. Vérifier la livraison d’une image et d’un reçu pour la tâche initiale.
2. **Premier fournisseur réel.** Vérifier les références, le résultat téléchargé et le rapprochement du devis avec la facturation fournisseur.
3. **Deuxième fournisseur image.** Vérifier que le catalogue adapte les réglages et que le nouveau connecteur utilise le même parcours.
4. **Deuxième média puis MCP.** Faire passer un extrait audio par le moteur commun, puis exposer une première action MCP. La demande de devis est l’exemple proposé.

Mesurer séparément le délai d’affichage du devis, l’attente en file, le temps passé chez le fournisseur et le délai entre la disponibilité du résultat et son téléchargement. L’hébergement et le dimensionnement seront définis à l’étape infrastructure.
