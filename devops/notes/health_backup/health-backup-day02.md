# La status page:

Exercice 01:

Grafana ne convient pas car la status page est destiné a etre montré au public donc etre accessible a tous chose que l'on ne veut pas forcement avec grafana.

Différence entre Uptime Kuma & Gatus:
- Comment se fait la configuration ? Peut-on la versionner dans Git ?

Kuma: via UI, non on ne peut pas la versionner.
Gatus: configuration avec .yml, oui on peut la versionnr.

- Où sont stockées les données ? Faudra-t-il les sauvegarder au jour 3 ?

Kuma: dans sa propre database.
Gatus: en memoire, il faudra configurer une database si on veut tout sauvegarder.

- Notifications Discord ? Moniteurs « push » (le service prévient lui-même) ?

Oui pour les 2.
Pour moniteurs push je vois que Gatus le fait mais je n'ai rien trouvé qui parle de ca pour Uptime Kuma.

Exercice 03:

Ici on utilise la readyness, ce n'est pas contrdictoir car cette fois ci on veut se mettre a la place du client, on regarde si il peut acceder a des routes qui vont a la db.

Exercice 05:

Seul Prometheus voit : un conteneur qui redémarre en boucle (ta règle cAdvisor), la latence qui grimpe, le taux d'erreurs 5xx, la mémoire qui sature… tant que /health répond encore 200.

Seule la status page voit : nginx qui renvoie des 502 à cause d'une mauvaise config alors que le backend va très bien. Ou Prometheus lui-même en panne : dans ce cas, plus aucune alerte n'est envoyée, et seul Gatus s'en rend compte.

L'interet en plus est si jamais prometheus ou alertmanager tombe je pourrais toujours etre informé si jamais le backend n'est plus healthy.