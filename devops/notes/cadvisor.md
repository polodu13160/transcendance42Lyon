# cAdvisor mise en place

### Docker-compose

Ajout de l'image officiel de cAdvisor dans le docker-compose.
On monte les volumes requis par la docs. On rajoute le flag `privileged = true`, il va en quelque sorte donner au container un privilege d'**host**, ce qui va lui permettre d'avoir la main mise sur les autres containers. Mais risque de sécurité : le conteneur a quasiment tous les droits du root de la machine.

on ajoute aussi le flags `docker_only=true` pour que cAdvisor surveille uniquement les container docker et pas tous les cgroups de la machine : les services système (systemd, sshd…)

`--store_container_labels=false`: do not convert container labels and environment variables into labels on prometheus metrics for each container.
Empeche de convertir les labels et les variables d'environnements en label dans les metrics de prometheus pour chaques container.

### Les metrics:

**% CPU dans chaques containers:**
`sum by (name) (rate(container_cpu_usage_seconds_total{name!=""}[5m])) * 100​`

**Consomation de Mo de mémoire de chaques containers:**
`sum by (name) (rate(container_memory_working_set_bytes{name!=""}[5m]) / 1000000)`
`container_memory_usage_bytes` inclut le cache fichier, que le noyau peut libérer à tout moment. Le chiffre est donc gonflé. `working_set` retire ce cache : c'est la mémoire réellement utilisée.

**Nombre de bytes/sec recu par le container:**
`sum by (name) (rate(container_network_receive_bytes_total{name!=""}[5m]))`

**Regarder combien consomme uniquement le back en mémoire:**
`sum by (name) (ontainer_memory_working_set_bytes{name="backend"} * 100) / scalar(node_memory_MemTotal_bytes)`

Pour diviser deux vecteurs, Prometheus associe les séries qui ont exactement les mêmes labels. À gauche il reste {name="backend"}, à droite {instance=..., job=...} : aucune paire, donc aucun résultat. scalar() transforme le côté droit en simple nombre, sans labels. Limite : ça ne marche que s'il n'y a qu'un seul node_exporter. Sinon, utiliser on() group_left.

**Combien de fois un container à redemarré en 15min:**
`sum by (name) (resets(container_cpu_usage_seconds_total{name=~"$container"}[15m]))`
On regarde combien de fois le container a eu un cpu usage qui est repartit de 0. Si c'est au dela de 3 on mets le treshold en rouge.

### Variable:

Pour ajouter une variable j'ai choisi d'en rajouter une par query.
Je l'ai appelé "container".
J'ai ensuite choisie de les afficher par value de label ("name" en l'occurence).
Bien penser a mettre **=~** dans les quiery de mes panels.

### Alerting

On rajoute une alerte (rules/cadvisor.yml) pour signifier si un des containers ne restart pas en boucle, dans ce cas la envoyer un message sur discord.

```yml
groups:
  - name: cAdvisor
    rules:
      - alert: ContainerRestart
        expr: sum by (name) (resets(container_cpu_usage_seconds_total{name!=""}[15m])) > 3
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "Container {{ $labels.name }} restarted {{ $value }} times in less then 15min !"
```