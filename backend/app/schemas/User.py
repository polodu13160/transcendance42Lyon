from pydantic import BaseModel, AwareDatetime, ConfigDict
from pydantic import BaseModel, EmailStr, Field, ConfigDict,TypeAdapter,PrivateAttr, ValidationError, model_validator
from typing import Annotated
from app.schemas import string_size100
from pydantic import AfterValidator
from app.schemas.Cards import Card_user_schema

import datetime


def setTimeTimezone0(value: AwareDatetime):
    return value.astimezone(datetime.timezone.utc)




Identifier= Annotated[str, Field(min_length=3, description="Email or nickname")]
Password= Annotated[str ,Field(min_length=3, description="password")]
no = Annotated[str, Field(pattern=r"^[^@]*$")]


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id_user: int
    nick_name: str
    address_wallet: str
    image_profile_url: str | None




class UserPost(BaseModel):
    id_user:int
    last_name:str
    first_name:str
    nick_name: str
    date_created:datetime.datetime
    address_wallet: str | None  
    date_free_pack: datetime.datetime
    address_wallet: str
    image_profile_url: str | None
    user_email: str
    model_config = ConfigDict(from_attributes=True)

class UserRegister(BaseModel):
    last_name:str
    first_name:str
    nick_name: Annotated[str, Field(min_length=3, description="Email or nickname")]
    user_email: EmailStr
    password: Password


class UserAuth(BaseModel):
      user: UserPost
      id_user: int
      access_token: str | None = None
      token_type: str = 'bearer'
      model_config = ConfigDict(from_attributes=True)

class Profile_schema(BaseModel):
    user: UserPost | UserPublic
    favorites_cards: list[Card_user_schema]
    is_your_profile: bool
    follow: bool | None = None
    is_not_passwd: bool = False
    model_config = ConfigDict(from_attributes=True)

    

class User_schema(BaseModel):
    id_user: int
    last_name: string_size100
    first_name: string_size100
    nick_name: string_size100
    date_created: Annotated[AwareDatetime, AfterValidator(setTimeTimezone0)]
    id_wallet: int
    amount_crypto: float
    date_free_pack: datetime.datetime

class Reset_password_body(BaseModel):
    lastpass: str
    new_pass_1: str
    new_pass_2: str


