from typing import Annotated
from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.models import Users, Cards, Get_Exchanges
from app.models.base import get_db
from app.schemas.Cards import Card_schema
from app.routes.auth.auth import get_current_user
from app.schemas.User import UserPublic

routerUtils = APIRouter(
    prefix="/utils",
    responses={404: {"page": "Not found"}},
)


def replace_for_research(string: str):
    escaped = (string.replace("\\", "\\\\")
               .replace("%", "\\%")
               .replace("_", "\\_"))
    return escaped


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
        )
        .order_by(Cards.name_franchise.asc())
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
    stmt = select(Cards.name_franchise).distinct().order_by(Cards.name_franchise.asc())
    return session.scalars(stmt).all()





@routerUtils.get(
    "/all/total_cards",
    summary="total int of all card",
    response_model=int,
    description="""

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def total_cards(
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
    stmt = select(func.count("*")).select_from(Cards)
    total = session.scalar(stmt)
    return total


@routerUtils.get(
    "/search/all/username/{user}",
    summary="Search username",
    response_model=list[UserPublic],
    description="""

### Path Parameters
- **user**: Substring to search for within  username.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def search_all_username(
    user: str,
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
    escaped = replace_for_research(user)
    stmt = select(Users).where(Users.nick_name.ilike(f"{escaped}%", escape="\\"))
    return [UserPublic.model_validate(u) for u in session.scalars(stmt).all()]


@routerUtils.get(
    "/me/total_cards",
    summary="total int of card user",
    response_model=int,
    description="""

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def total_cards_user(
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
    stmt = select(func.count("*")).select_from(Cards).join(Get_Exchanges, 
                                                           Get_Exchanges.id_card == Cards.id_card).filter(Get_Exchanges.id_user == current_user.id_user).where(Get_Exchanges.is_auction == False)
    total = session.scalar(stmt)
    return total

@routerUtils.get(
    "/me/duplicate_count",
    summary="total int of card user",
    response_model=int,
    description="""

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def total_duplicate_cards_user(
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
   stmt = (
    select(func.count(Get_Exchanges.id_card) - func.count(func.distinct(Get_Exchanges.id_card)))
    .where(Get_Exchanges.id_user == current_user.id_user)
    .where(Get_Exchanges.is_auction == False))
   total = session.scalar(stmt)
   return total

class color_and_shiny(BaseModel):
    grey: int  = 0
    green: int = 0
    blue: int = 0
    purple: int  = 0
    gold: int = 0
    shiny: int = 0



@routerUtils.get(
    "/me/color_and_shiny_count",
    summary="total int of card user",
    response_model=color_and_shiny,
    description="""

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def total_colors_and_shiny_user(
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
   stmt = (
    select(Cards.colors ,func.count().label("total")).join(Get_Exchanges, Get_Exchanges.id_card == Cards.id_card)
    .where(Get_Exchanges.id_user == current_user.id_user)
    .where(Get_Exchanges.is_auction == False).group_by(Cards.colors))
   total_color = session.execute(stmt).all()
   stmt = (
    select(func.count().label("total"))
    .select_from(Get_Exchanges)
    .where(Get_Exchanges.id_user == current_user.id_user)
    .where(Get_Exchanges.is_auction == False)
    .where(Get_Exchanges.is_shiny == True))
   total: color_and_shiny = color_and_shiny()
   total_shiny = session.scalar(stmt) or 0
   total.shiny = total_shiny
   for color,count in total_color:
        if color == 0:
           total.grey = count
        elif color == 1:
            total.green = count
        elif color == 2:
            total.blue = count
        elif color ==3 :
            total.purple = count
        elif color ==4 :
            total.gold = count
   return total



@routerUtils.get(
    "/me/color_and_shiny_count",
    summary="total int of card user",
    response_model=color_and_shiny,
    description="""

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def total_colors(
    current_user: Annotated[Users, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db)],
):
   stmt = (
    select(Cards.colors ,func.count().label("total")).join(Get_Exchanges, Get_Exchanges.id_card == Cards.id_card)
    .where(Get_Exchanges.id_user == current_user.id_user)
    .where(Get_Exchanges.is_auction == False).group_by(Cards.colors))
   total_color = session.execute(stmt).all()
   total: color_and_shiny = color_and_shiny()
   for color,count in total_color:
        if color == 0:
           total.grey = count
        elif color == 1:
            total.green = count
        elif color == 2:
            total.blue = count
        elif color ==3 :
            total.purple = count
        elif color ==4 :
            total.gold = count
   return total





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
    escaped = replace_for_research(name_card)
    stmt = select(Cards).where(Cards.name.ilike(f"%{escaped}%", escape="\\"))
    return session.scalars(stmt).all()