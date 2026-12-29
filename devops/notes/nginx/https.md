Note pour PR:

Passage de http en https.
J'ai changé la conf pour que nginx soit en https.
Rajout d'une redirection si l'utlisateur va sur le site en http.
Lorsqu'on fait make les certificats se creer dans le dossier devops/nginx/certs
Dans le compose j'ai exposé le port 443 et rajouté le volume pour la certif
Rajout de la variable d'environnement FORWARDED_ALLOW_IPS: "*" pour que le back renvoie du HTTPS et pas uniquement du HTTP. (C'est possible de faire ca uniquement parce que le back ne publie aucun port).

Modification de l'endpoint "Website" de gatus pour qu'il check le https et qu'il alerte en cas de certificat bientôt expiré.

J'ai merge le docker du server et le principal pour qu'il y est besoin d'un seul et pas de 2.
Le nginx.conf a aussi été merge avec celui du server.

