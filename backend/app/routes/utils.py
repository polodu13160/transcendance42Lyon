from typing import Annotated
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Users, Cards, Get_Exchanges
from app.models.base import get_db
from app.schemas.Cards import Card_schema
from app.routes.auth.auth import get_current_user

routerUtils = APIRouter(
    prefix="/utils",
    responses={404: {"page": "Not found"}},
)

@routerUtils.get(
    "/me/genres",
    summary="List authenticated user's card genres",
    response_model=list[str],
    description="""
Returns a deduplicated list of all game genres present across the cards owned by the authenticated user.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def my_genres(
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
    stmt = (
        select(Cards.genre)
        .join(Get_Exchanges, Get_Exchanges.id_card == Cards.id_card)
        .where(Get_Exchanges.id_user == current_user.id_user)
        .distinct()
    )
    genres_cards = session.scalars(stmt).all()
    
    genres: list[str] = []
    for genres_card in genres_cards:
        if genres_card is not None:
            for genre in genres_card:
                if genre not in genres:
                    genres.append(genre)
    return genres


@routerUtils.get(
    "/me/colors",
    response_model=list[int],
    summary="List authenticated user's card rarity colors",
    description="""
Returns the distinct rarity color IDs (`colors`) present across the cards owned by the authenticated user.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def my_colors(
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
    stmt = (
        select(Cards.colors)
        .join(Get_Exchanges, Get_Exchanges.id_card == Cards.id_card)
        .where(
            Get_Exchanges.id_user == current_user.id_user,
            Cards.colors.is_not(None),
        )
        .distinct()
    )
    return session.scalars(stmt).all()


@routerUtils.get(
    "/me/franchises",
    summary="List authenticated user's card franchises",
    response_model=list[str],
    description="""
Returns the distinct franchise names (`name_franchise`) present across the cards owned by the authenticated user.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def my_franchises(
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
    stmt = (
        select(Cards.name_franchise)
        .join(Get_Exchanges, Get_Exchanges.id_card == Cards.id_card)
        .where(
            Get_Exchanges.id_user == current_user.id_user,
            Cards.name_franchise.is_not(None),
        )
        .distinct()
    )
    return session.scalars(stmt).all()


@routerUtils.get(
    "/search/me/{name_card}",
    summary="Search authenticated user's cards by name",
    response_model=list[Card_schema],
    description="""
Searches the authenticated user's collection for cards whose name matches the given substring (case-insensitive).

### Path Parameters
- **name_card**: Substring to search for within card names.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def search_my_cards(
    name_card: str,
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
    stmt = (
        select(Cards)
        .join(Get_Exchanges, Get_Exchanges.id_card == Cards.id_card)
        .where(
            Get_Exchanges.id_user == current_user.id_user,
            Cards.name.ilike(f"%{name_card}%"),
        )
        .distinct() # Évite les doublons si l'utilisateur possède la carte en plusieurs exemplaires
    )
    return session.scalars(stmt).all()

@routerUtils.get(
    "/all/genres",
    summary="List all available card genres",
    response_model=list[str],
    description="""
Returns a deduplicated list of all game genres present across all cards in the database.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def all_genres(
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
    genres_cards = session.scalars(select(Cards.genre).distinct()).all()
    
    genres: list[str] = []
    for genres_card in genres_cards:
        if genres_card is not None:
            for genre in genres_card:
                if genre not in genres:
                    genres.append(genre)
    return genres


@routerUtils.get(
    "/all/colors",
    response_model=list[int],
    summary="List all available card rarity colors",
    description="""
Returns all distinct rarity color IDs (`colors`) present across all cards in the database.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def all_colors(
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
    stmt = select(Cards.colors).where(Cards.colors.is_not(None)).distinct()
    return session.scalars(stmt).all()


@routerUtils.get(
    "/all/franchises",
    summary="List all available card franchises",
    response_model=list[str],
    description="""
Returns all distinct franchise names (`name_franchise`) present across all cards in the database.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def all_franchises(
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
    stmt = select(Cards.name_franchise).where(Cards.name_franchise.is_not(None)).distinct()
    return session.scalars(stmt).all()


@routerUtils.get(
    "/search/all/{name_card}",
    summary="Search all cards by name",
    response_model=list[Card_schema],
    description="""
Searches the entire card catalog for cards whose name matches the given substring (case-insensitive).

### Path Parameters
- **name_card**: Substring to search for within card names.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def search_all_cards(
    name_card: str,
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
    stmt = select(Cards).where(Cards.name.ilike(f"%{name_card}%"))
    return session.scalars(stmt).all()