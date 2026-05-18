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

  const API = 'https://bank-api-cdko.onrender.com';

  // *** РЕГИСТРАЦИЯ ***
  const handleRegister = async () => {
    if (!username || !password || !fullName) {
      setMessage('Заполните все поля');
      return;
    }
    try {
      const res = await fetch(`${API}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, full_name: fullName })
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(`Регистрация успешна! Карта: ${data.card_number}`);
        handleLogin();
      } else {
        setMessage(data.detail || 'Ошибка регистрации');
      }
    } catch (e) {
      setMessage('Ошибка соединения с сервером');
    }
  };

  // *** ВХОД ***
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
        setCards(data.cards || []);
        setTransactions(data.transactions || []);
        setPage('dashboard');
        setMessage('');
        setPassword('');
      } else {
        setMessage(data.detail || 'Ошибка входа');
      }
    } catch (e) {
      setMessage('Ошибка соединения с сервером');
    }
  };

  // *** ПЕРЕВОД ***
  const handleTransfer = async () => {
    if (!selectedCard) {
      setMessage('Выберите карту');
      return;
    }
    if (!transferTo || !transferAmount) {
      setMessage('Введите карту получателя и сумму');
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
        setMessage(`Перевод выполнен! Новый баланс: ${data.new_balance.toFixed(2)} ₽`);
        setTransferTo('');
        setTransferAmount('');
        setTransferComment('');
        refreshData();
      } else {
        setMessage(data.detail || 'Ошибка перевода');
      }
    } catch (e) {
      setMessage('Ошибка соединения с сервером');
    }
  };

  // *** ПОПОЛНЕНИЕ (демо) ***
  const handleDeposit = async (cardNumber) => {
    try {
      const res = await fetch(`${API}/api/deposit/${cardNumber}?amount=1000`, {
        method: 'POST'
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(data.message);
        refreshData();
      } else {
        setMessage(data.detail || 'Ошибка пополнения');
      }
    } catch (e) {
      setMessage('Ошибка соединения с сервером');
    }
  };

  // *** ОБНОВЛЕНИЕ ДАННЫХ ***
  const refreshData = async () => {
    try {
      const res = await fetch(`${API}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user.username, password: '' })
      });
      if (!res.ok) return;
      const data = await res.json();
      setCards(data.cards || []);
      setTransactions(data.transactions || []);
    } catch (e) {
      // игнорируем
    }
  };

  // *** ВЫХОД ***
  const handleLogout = () => {
    setUser(null);
    setCards([]);
    setTransactions([]);
    setSelectedCard(null);
    setTransferTo('');
    setTransferAmount('');
    setTransferComment('');
    setMessage('');
    setPage('login');
  };

  // ============================================================
  //   СТРАНИЦА ВХОДА
  // ============================================================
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
              onChange={e => setUsername(e.target.value)}
              autoFocus
            />
            <input
              type="password"
              placeholder="Пароль"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
            <input
              type="text"
              placeholder="ФИО (для регистрации)"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
            />

            <div className="auth-buttons">
              <button className="btn btn-primary" onClick={handleLogin}>
                Войти
              </button>
              <button className="btn btn-secondary" onClick={handleRegister}>
                Зарегистрироваться
              </button>
            </div>

            {message && <p className="message">{message}</p>}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  //   ДАШБОРД
  // ============================================================
  return (
    <div className="App">
      <div className="dashboard">
        {/* ШАПКА */}
        <header className="dashboard-header">
          <h1>🏦 MyBank</h1>
          <div className="user-info">
            <span>👤 {user?.full_name || user?.username}</span>
            <button className="btn btn-small btn-secondary" onClick={handleLogout}>
              Выйти
            </button>
          </div>
        </header>

        <div className="dashboard-content">
          {/* КАРТЫ */}
          <div className="cards-section">
            <h2>💳 Мои карты</h2>
            <div className="cards-list">
              {cards.map(card => (
                <div
                  key={card.card_number}
                  className={`card ${selectedCard?.card_number === card.card_number ? 'selected' : ''}`}
                  onClick={() => setSelectedCard(card)}
                >
                  <div className="card-number">
                    {card.card_number.match(/.{1,4}/g)?.join(' ') || card.card_number}
                  </div>
                  <div className="card-balance">{card.balance.toFixed(2)} ₽</div>
                  <div className="card-type">
                    {card.card_type === 'debit' ? '💳 Дебетовая' : '💎 Кредитная'}
                  </div>
                  <button
                    className="btn btn-small"
                    onClick={e => {
                      e.stopPropagation();
                      handleDeposit(card.card_number);
                    }}
                  >
                    +1000 ₽
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* ПЕРЕВОД */}
          {selectedCard && (
            <div className="transfer-section">
              <h2>💸 Перевод средств</h2>
              <p>
                С карты: <strong>
                  {selectedCard.card_number.match(/.{1,4}/g)?.join(' ') || selectedCard.card_number}
                </strong>
              </p>
              <input
                type="text"
                placeholder="Номер карты получателя"
                value={transferTo}
                onChange={e => setTransferTo(e.target.value)}
              />
              <input
                type="number"
                placeholder="Сумма"
                value={transferAmount}
                onChange={e => setTransferAmount(e.target.value)}
              />
              <input
                type="text"
                placeholder="Комментарий (необязательно)"
                value={transferComment}
                onChange={e => setTransferComment(e.target.value)}
              />
              <button className="btn btn-primary" onClick={handleTransfer}>
                Перевести
              </button>
              {message && <p className="message">{message}</p>}
            </div>
          )}

          {/* ТРАНЗАКЦИИ */}
          <div className="transactions-section">
            <h2>📊 История транзакций</h2>
            <div className="transactions-list">
              {transactions.length === 0 ? (
                <p className="empty">Нет транзакций</p>
              ) : (
                transactions.map(t => {
                  const isOut = t.from_card === selectedCard?.card_number;
                  return (
                    <div key={t.id} className="transaction">
                      <div className="transaction-icon">{isOut ? '📤' : '📥'}</div>
                      <div className="transaction-info">
                        <div
                          className="transaction-amount"
                          style={{ color: isOut ? '#f38ba8' : '#a6e3a1' }}
                        >
                          {isOut ? '−' : '+'}{t.amount} ₽
                        </div>
                        <div className="transaction-details">
                          {t.from_user} → {t.to_user}
                        </div>
                        {t.comment && (
                          <div className="transaction-comment">💬 {t.comment}</div>
                        )}
                        <div className="transaction-time">
                          {new Date(t.timestamp).toLocaleString('ru-RU')}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;