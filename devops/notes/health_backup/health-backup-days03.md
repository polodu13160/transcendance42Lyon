# Backups automatiques:

## Qu'est ce qu'on sauvegarde :

| Donnée | Où elle est | Sauvegardée ? | Comment / pourquoi pas |
|---|---|---|---|
| Données de l'appli (users, cartes…) | Dans la db | Oui | Dans un volume data dans le projet |
| Config (compose, nginx, prometheus, dashboards) | Sur le repo | oui | dans un volume dans mon dossier dev ops ou a la racine du projet |
| Données Grafana | dans un dossier sur ma machine | non | car pas forcement d'interet car ca va se recréer tous seul |
| Données de la status page | dans un dossier sur ma machine | non | pareil que pour grafana |
| Secrets (`.env`, mot de passe Postgres, webhooks) | dans un fichier sur ma machine | non | on sauvergarde pas des secrets, de plus on ne l'envoie pas dans le repo |
| Métriques Prometheus | dans un dossier sur la machine | non | car pas besoin des données des métrics vue que c'est scrape directement a chaque fois au'on lance prometheus |