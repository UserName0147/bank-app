from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import hashlib
import uuid

app = FastAPI(title="MyBank API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ========== ХРАНИЛИЩЕ ==========
users_db = {}
accounts_db = {}
transactions_db = []
cards_db = {}

# ========== МОДЕЛИ ==========
class UserRegister(BaseModel):
    username: str
    password: str
    full_name: str

class UserLogin(BaseModel):
    username: str
    password: str

class TransferRequest(BaseModel):
    from_card: str
    to_card: str
    amount: float
    comment: Optional[str] = ""

# ========== УТИЛИТЫ ==========
def generate_card_number():
    return "4276" + "".join([str(uuid.uuid4().int)[:4] for _ in range(3)])

# ========== РЕГИСТРАЦИЯ ==========
@app.post("/api/register")
def register(user: UserRegister):
    if user.username in users_db:
        raise HTTPException(status_code=400, detail="Пользователь уже существует")

    user_id = str(uuid.uuid4())[:8]
    password_hash = hashlib.sha256(user.password.encode()).hexdigest()

    users_db[user.username] = {
        "id": user_id,
        "username": user.username,
        "password": password_hash,
        "full_name": user.full_name,
        "created_at": datetime.now().isoformat()
    }

    card_number = generate_card_number()
    account_data = {
        "user_id": user_id,
        "username": user.username,
        "card_number": card_number,
        "balance": 0.0,
        "card_type": "debit",
        "created_at": datetime.now().isoformat()
    }

    accounts_db[card_number] = account_data
    cards_db[card_number] = account_data

    return {
        "message": "Регистрация успешна",
        "user_id": user_id,
        "card_number": card_number,
        "balance": 0.0
    }

# ========== ВХОД ==========
@app.post("/api/login")
def login(user: UserLogin):
    if user.username not in users_db:
        raise HTTPException(status_code=401, detail="Неверный логин или пароль")

    password_hash = hashlib.sha256(user.password.encode()).hexdigest()
    if users_db[user.username]["password"] != password_hash:
        raise HTTPException(status_code=401, detail="Неверный логин или пароль")

    user_data = users_db[user.username]
    user_cards = {k: v for k, v in cards_db.items() if v["username"] == user.username}

    return {
        "message": "Вход выполнен",
        "user": {
            "id": user_data["id"],
            "username": user_data["username"],
            "full_name": user_data["full_name"]
        },
        "cards": list(user_cards.values()),
        "transactions": [
            t for t in transactions_db
            if t["from_card"] in user_cards or t["to_card"] in user_cards
        ]
    }

# ========== БАЛАНС ==========
@app.get("/api/balance/{card_number}")
def get_balance(card_number: str):
    if card_number not in cards_db:
        raise HTTPException(status_code=404, detail="Карта не найдена")
    return {"card_number": card_number, "balance": cards_db[card_number]["balance"]}

# ========== ПЕРЕВОД ==========
@app.post("/api/transfer")
def transfer_money(transfer: TransferRequest):
    if transfer.from_card not in cards_db:
        raise HTTPException(status_code=404, detail="Карта отправителя не найдена")
    if transfer.to_card not in cards_db:
        raise HTTPException(status_code=404, detail="Карта получателя не найдена")
    if transfer.amount <= 0:
        raise HTTPException(status_code=400, detail="Сумма должна быть положительной")

    from_card = cards_db[transfer.from_card]
    to_card = cards_db[transfer.to_card]

    if from_card["balance"] < transfer.amount:
        raise HTTPException(status_code=400, detail="Недостаточно средств")

    from_card["balance"] -= transfer.amount
    to_card["balance"] += transfer.amount

    transaction = {
        "id": str(uuid.uuid4())[:8],
        "from_card": transfer.from_card,
        "to_card": transfer.to_card,
        "amount": transfer.amount,
        "comment": transfer.comment,
        "timestamp": datetime.now().isoformat(),
        "from_user": from_card["username"],
        "to_user": to_card["username"]
    }

    transactions_db.append(transaction)

    return {
        "message": "Перевод выполнен успешно",
        "transaction": transaction,
        "new_balance": from_card["balance"]
    }

# ========== ИСТОРИЯ ==========
@app.get("/api/transactions/{card_number}")
def get_transactions(card_number: str):
    if card_number not in cards_db:
        raise HTTPException(status_code=404, detail="Карта не найдена")

    user_transactions = [
        t for t in transactions_db
        if t["from_card"] == card_number or t["to_card"] == card_number
    ]

    return {"transactions": user_transactions}

# ========== ПОПОЛНЕНИЕ (ДЕМО) ==========
@app.post("/api/deposit/{card_number}")
def deposit(card_number: str, amount: float = 1000):
    if card_number not in cards_db:
        raise HTTPException(status_code=404, detail="Карта не найдена")

    cards_db[card_number]["balance"] += amount

    transaction = {
        "id": str(uuid.uuid4())[:8],
        "from_card": "BANK",
        "to_card": card_number,
        "amount": amount,
        "comment": "Пополнение счета",
        "timestamp": datetime.now().isoformat(),
        "from_user": "MyBank",
        "to_user": cards_db[card_number]["username"]
    }
    transactions_db.append(transaction)

    return {
        "message": f"Баланс пополнен на {amount} ₽",
        "new_balance": cards_db[card_number]["balance"]
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)