from fastapi import APIRouter

routerProfile = APIRouter(
    prefix="/profile",
    responses={404: {"page": "Not found"}},
)




