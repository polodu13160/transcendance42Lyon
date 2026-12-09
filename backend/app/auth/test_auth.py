from app.auth.auth import create_user, mailAuth, nicknameAuth
from app.auth.clear_session_user import clear_usersession_tab

import pytest

@pytest.fixture
def clean_users():
    clear_usersession_tab()
    yield
    clear_usersession_tab()

def test_create_valid_user(clean_users):
    res = create_user("Gautier", "Ducurtil", "gaducurt", "gaducurt@student.42lyon.fr", "password")
    assert res != None
    user, token = res
    assert user.user_email == "gaducurt@student.42lyon.fr"
    assert user.nick_name == "gaducurt"

def test_create_valids_users(clean_users):
    res = create_user("Gautier", "Ducurtil", "gaducurt", "gaducurt@student.42lyon.fr", "password")
    assert res != None
    user, token = res
    assert user.user_email == "gaducurt@student.42lyon.fr"
    assert user.nick_name == "gaducurt"
    assert token
    res = create_user("Gaut", "Ducu", "gaducurt", "gautier.ducurtil@gmail.com", "password")
    assert res != None
    user, token = res
    assert user.user_email == "gautier.ducurtil@gmail.com"
    assert user.nick_name == "gaducurt"
    assert token
    res = create_user("Paul", "De Petrinus", "pde-petr", "pde-petr@student.42lyon.fr", "password")
    assert res != None
    user, token = res
    assert user.user_email == "pde-petr@student.42lyon.fr"
    assert user.nick_name == "pde-petr"
    assert token
    res = create_user("Jocelyn", "Piquet", "jpiquet", "jpiquet@student.42lyon.fr", "password")
    assert res != None
    user, token = res
    assert user.user_email == "jpiquet@student.42lyon.fr"
    assert user.nick_name == "jpiquet"
    assert token
    res = create_user("Thais", "Ramirez", "karamire", "karamire@student.42lyon.fr", "password")
    assert res != None
    user, token = res
    assert user.user_email == "karamire@student.42lyon.fr"
    assert user.nick_name == "karamire"
    assert token
    res = create_user("Lucas", "Paysant", "lpaysant", "lpaysant@student.42lyon.fr", "password")
    assert res != None
    user, token = res
    assert user.user_email == "lpaysant@student.42lyon.fr"
    assert user.nick_name == "lpaysant"
    assert token

# def test_create_user_without_first():
#     create_user(" ", "Ducurtil", "gaducurt", "gaducurt@student.42lyon.fr", "password")

# def test_create_user_without_last():
#     create_user("Gautier", " ", "gaducurt", "gaducurt@student.42lyon.fr", "password")

# def test_create_user_without_nick():
#     create_user("Gautier", "Ducurtil", " ", "gaducurt@student.42lyon.fr", "password")

# def test_create_user_without_email():
#     create_user("Gautier", "Ducurtil", "gaducurt", " ", "password")

# def test_create_user_without_pw():
#     create_user("Gautier", "Ducurtil", "gaducurt", "gaducurt@student.42lyon.fr", " ")

# def test_create_user_invalid_email1():
#     create_user("Gautier", "Ducurtil", "gaducurt", "gaducurt@student42lyonfr", "password")

# def test_create_user_invalid_email1():
#     create_user("Gautier", "Ducurtil", "gaducurt", "gaducurtstudent42lyon.fr", "password")
#     create_user("Paul", "De Pertini", "gaducurt", "paul@student42lyonfr", "password")

# def test_create_same_nick():
#     create_user("Gautier", "Ducurtil", "gaducurt", "gaducurt@student42lyonfr", "password")

# def test_create_same_email():
#     create_user("Gautier", "Ducurtil", "gaducurt", "gaducurt@student42lyonfr", "password")
#     create_user("Paul", "De Pertini", "pde-petr", "paul@student42lyonfr", "password")


# def test()-> None:
#     create_user("Gautier", "Ducurtil", "gaducurt", "gaducurt@student.42lyon.fr", "password")
#     create_user("Gaut", "Ducu", "gaducurt", "gautier.ducurtil@gmail.com", "password")
#     create_user("Paul", "De Petrinus", "pde-petr", "pde-petr@student.42lyon.fr", "password")
#     create_user("Jocelyn", "Piquet", "jpiquet", "jpiquet@student.42lyon.fr", "password")
#     create_user("Thais", "Ramirez", "karamire", "karamire@student.42lyon.fr", "password")
#     create_user("Lucas", "Paysant", "lpaysant", "lpaysant@student.42lyon.fr", "password")

#     tab_email = {
#         "gaducurt@student.42lyon.fr":"password",
#         "gautier.ducurtil@gmail.com":"password",
#         "pde-petr": "password",
#         "pde-petr@student.42lyon.fr": "poule",
#         "Gaducurt@student.42lyon.fr": "password",
#         "paul-scam-350@arnaque.ru": "password",
#         "alcool-faible@neuneu.be": "yellow_zal"
#     }
#     tab_nick = {
#         "gaducurt":"password",
#         "gducurti":"password",
#         "pde-petr": "password",
#         "pde-pet": "poule",
#         "Gaducurt": "password",
#         "paul": "password",
#         "alcool-faible": "yellow_zal"
#     }

#     print("-----login with enail-----")
#     for k, v in tab_email.items():
#         try:
#             mailAuth(k, v)
#             print(k, ": Authentification succes")
#         except:
#             print(k, ": Error")

#     print("\n-----login with nickname-----")
#     for k, v in tab_nick.items():
#         try:
#             nicknameAuth(k, v)
#             print(k, ": Authentification succes")
#         except:
#             print(k, ": Error")


# test()
