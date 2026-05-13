import React, { useState } from 'react';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [cards, setCards] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selectedCard, setSelectedCard] = useState(null);
  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferComment, setTransferComment] = useState('');
  const [message, setMessage] = useState('');

  const API = 'http://localhost:8000';

  const handleRegister = async () => {
    try {
      const res = await fetch(`${API}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, full_name: fullName })
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(`Регистрация успешна! Ваша карта: ${data.card_number}`);
        loginAfterRegister();
      } else {
        setMessage(data.detail);
      }
    } catch (e) {
      setMessage('Ошибка соединения с сервером');
    }
  };

  const loginAfterRegister = async () => {
    const res = await fetch(`${API}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (res.ok) {
      setUser(data.user);
      setCards(data.cards);
      setTransactions(data.transactions);
      setPage('dashboard');
    }
  };

  const handleLogin = async () => {
    try {
      const res = await fetch(`${API}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
        setCards(data.cards);
        setTransactions(data.transactions);
        setPage('dashboard');
      } else {
        setMessage(data.detail);
      }
    } catch (e) {
      setMessage('Ошибка соединения с сервером');
    }
  };

  const handleTransfer = async () => {
    if (!selectedCard || !transferTo || !transferAmount) {
      setMessage('Заполните все поля');
      return;
    }
    try {
      const res = await fetch(`${API}/api/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from_card: selectedCard.card_number,
          to_card: transferTo,
          amount: parseFloat(transferAmount),
          comment: transferComment
        })
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(`Перевод выполнен! Новый баланс: ${data.new_balance} ₽`);
        refreshBalance();
      } else {
        setMessage(data.detail);
      }
    } catch (e) {
      setMessage('Ошибка перевода');
    }
  };

  const handleDeposit = async (cardNumber) => {
    try {
      const res = await fetch(`${API}/api/deposit/${cardNumber}?amount=1000`, {
        method: 'POST'
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(data.message);
        refreshBalance();
      }
    } catch (e) {
      setMessage('Ошибка пополнения');
    }
  };

  const refreshBalance = async () => {
    const res = await fetch(`${API}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    setCards(data.cards);
    setTransactions(data.transactions);
  };

  if (page === 'login') {
    return (
      <div className="App">
        <div className="bank-container">
          <h1>🏦 MyBank</h1>
          <p className="subtitle">Ваш надежный финансовый партнер</p>
          
          <div className="auth-form">
            <h2>Вход / Регистрация</h2>
            <input
              type="text"
              placeholder="Логин"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <input
              type="password"
              placeholder="Пароль"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <input
              type="text"
              placeholder="ФИО (для регистрации)"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <div className="auth-buttons">
              <button className="btn btn-primary" onClick={handleLogin}>Войти</button>
              <button className="btn btn-secondary" onClick={handleRegister}>Зарегистрироваться</button>
            </div>
            {message && <p className="message">{message}</p>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <div className="dashboard">
        <header className="dashboard-header">
          <h1>🏦 MyBank</h1>
          <div className="user-info">
            <span>👤 {user?.full_name}</span>
            <button className="btn btn-small" onClick={() => { setUser(null); setPage('login'); }}>Выйти</button>
          </div>
        </header>

        <div className="dashboard-content">
          <div className="cards-section">
            <h2>💳 Мои карты</h2>
            <div className="cards-list">
              {cards.map(card => (
                <div
                  key={card.card_number}
                  className={`card ${selectedCard?.card_number === card.card_number ? 'selected' : ''}`}
                  onClick={() => setSelectedCard(card)}
                >
                  <div className="card-number">{card.card_number.match(/.{1,4}/g).join(' ')}</div>
                  <div className="card-balance">{card.balance.toFixed(2)} ₽</div>
                  <div className="card-type">{card.card_type === 'debit' ? '💳 Дебетовая' : '💎 Кредитная'}</div>
                  {card.card_number === selectedCard?.card_number && (
                    <button className="btn btn-small" onClick={() => handleDeposit(card.card_number)}>
                      +1000 ₽
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {selectedCard && (
            <div className="transfer-section">
              <h2>💸 Перевод средств</h2>
              <p>С карты: {selectedCard.card_number.match(/.{1,4}/g).join(' ')}</p>
              <input
                type="text"
                placeholder="Номер карты получателя"
                value={transferTo}
                onChange={(e) => setTransferTo(e.target.value)}
              />
              <input
                type="number"
                placeholder="Сумма"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
              />
              <input
                type="text"
                placeholder="Комментарий"
                value={transferComment}
                onChange={(e) => setTransferComment(e.target.value)}
              />
              <button className="btn btn-primary" onClick={handleTransfer}>Перевести</button>
              {message && <p className="message">{message}</p>}
            </div>
          )}

          <div className="transactions-section">
            <h2>📊 История транзакций</h2>
            <div className="transactions-list">
              {transactions.length === 0 ? (
                <p className="empty">Нет транзакций</p>
              ) : (
                transactions.map(t => (
                  <div key={t.id} className="transaction">
                    <div className="transaction-icon">
                      {t.from_card === selectedCard?.card_number ? '📤' : '📥'}
                    </div>
                    <div className="transaction-info">
                      <div className="transaction-amount" style={{
                        color: t.from_card === selectedCard?.card_number ? '#f38ba8' : '#a6e3a1'
                      }}>
                        {t.from_card === selectedCard?.card_number ? '-' : '+'}{t.amount} ₽
                      </div>
                      <div className="transaction-details">
                        {t.from_user} → {t.to_user}
                      </div>
                      {t.comment && <div className="transaction-comment">💬 {t.comment}</div>}
                      <div className="transaction-time">{new Date(t.timestamp).toLocaleString('ru-RU')}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;