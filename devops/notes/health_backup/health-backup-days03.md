# Backups automatiques:

## Qu'est ce qu'on sauvegarde :

| Donnée | Où elle est | Sauvegardée ? | Comment / pourquoi pas |
|---|---|---|---|
| Données de l'appli (users, cartes…) | Dans la principal_db | Oui | Dans un volume data dans le projet |
| Config (compose, nginx, prometheus, dashboards) | Sur le repo | oui | dans un volume dans mon dossier dev ops ou a la racine du projet |
| Données Grafana | dans un dossier sur ma machine | non | grace au provisioning on garde tous les dashboard on perdra seulement les comptes et mot de passe grafana |
| Données de la status page | dans un dossier sur ma machine | non | on perdra uniquement l'historique de disponibilité (comme la config est enregistré via yml tout n'est pas perdu comparé a si on avait utilisé 
Kuma) |
| Secrets (`.env`, mot de passe Postgres, webhooks) | dans un fichier sur ma machine | non | on sauvergarde pas des secrets, de plus on ne l'envoie pas dans le repo |
| Métriques Prometheus | dans un dossier sur la machine | non | on perdra l'historique mais la config est toujours la |

**Pourquoi Git est déjà un backup pour une partie de ce tableau ?**

Par ce qu'une partie de se tableau est deja sur le répo git donc recuperable en faisant un git clone par exemple.

**Les secrets ne sont pas dans Git (volontairement). Alors où doivent-ils être pour qu’on puisse tout reconstruire ?**

Dans un gestionnaire de secrets (HashiCorp Vault).

**Pourquoi ne pas simplement copier bdd/server/srcs/data/ pendant que Postgres tourne ?**

Les fichiers ne sont lisibles que par la même version majeure de Postgres. Un dump, lui, se restaure dans une version plus récente.
Le dossier contient toutes les bases et des fichiers internes. Le dump ne contient que principal_db.
Sur la taille, tu as raison : le dossier contient aussi les index et les journaux, alors que le dump ne stocke que les données (les index sont recréés à la restauration).

**Qu’apporte le format custom par rapport à un .sql ?**

Le custome format permet de restore des tables de manière selective. On est donc pas obligé de restore toutes les tables en même temps.
Il est compressé donc prend moins de place.
