# Health Backup

Mon healthcheck verifie uniquement la route metrics qui n'est pas relié a la DB donc si la DB est down mon health check ne le verra pas.

Un processus qui tourne est un processus qui est actif mais ca ne veut pas dire qu'il fonctionne.

### Ce que j'ai ajouté au back pour créer une route **health**

Dans main.py:
`app.include_router(router=routerHealth, tags=["health"])`

Dans un fichier health.py:

```python
# --- Liveness : ne touche à rien, répond toujours ---
@routerHealth.get("/health")
def liveness():
    return liveness

# --- Readiness : teste la base ---
@routerHealth.get("/health/ready")
def readiness(response: Response, db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))        # la requête SQL la plus légère possible
        return readiness
    except Exception:
        response.status_code = 503     # le code HTTP "service indisponible"
        return readiness
```

On exclu aussi ces routes de métrics pour éviter que lorsqu'elles sont appelés par docker, ca ne fausse pas les metrics de requetes:
```python
Instrumentator(
    excluded_handlers=["/health", "/health/ready"] # on exclu la route /health
).instrument(app).expose(app)
```

Pour les health checks de prometheus, grafana, backend et cadvisor j'ai fait un wget des routes health qui sont déja dispomible.
Pour nginx j'ai du creer une location "/health"dans le fichier de config pour pouvoir verifier si nginx repond bien.

```
    location /health {
        access_log off;
        add_header 'Content-Type' 'text/plain';
        return 200 "healthy\n";
    }
```

Lorsque je mets un mauvais url dans le healthcheck, le container passe par l'etat de started, il ne redemarre pas et est declaré unhealthy.
Start period est un delai au demerrage, les tests tournes deja mais les echec ne compte pas.
Non docker ne redemarre pas le container unhealthy, il le laisse comme ca.
