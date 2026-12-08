from fastapi import APIRouter, Depends, Response
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.models.base import get_db

routerHealth = APIRouter()

# --- Liveness : ne touche à rien, répond toujours ---
@routerHealth.get("/health")
def liveness():
    return {"status": "ok"}

# --- Readiness : teste la base ---
@routerHealth.get("/health/ready")
def readiness(response: Response, db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))        # la requête SQL la plus légère possible
        return {"status": "ok", "database": "ok"}
    except Exception:
        response.status_code = 503     # le code HTTP "service indisponible"
        return {"status": "error", "database": "unreachable"}