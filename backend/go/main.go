package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"math/rand"
	"net/http"
	"strings"
	"sync"
	"time"
)

type User struct {
	ID        string `json:"id"`
	Username  string `json:"username"`
	Password  string `json:"password"`
	FullName  string `json:"full_name"`
	CreatedAt string `json:"created_at"`
}

type Card struct {
	UserID     string  `json:"user_id"`
	Username   string  `json:"username"`
	CardNumber string  `json:"card_number"`
	Balance    float64 `json:"balance"`
	CardType   string  `json:"card_type"`
	CreatedAt  string  `json:"created_at"`
}

type Transaction struct {
	ID        string  `json:"id"`
	FromCard  string  `json:"from_card"`
	ToCard    string  `json:"to_card"`
	Amount    float64 `json:"amount"`
	Comment   string  `json:"comment"`
	Timestamp string  `json:"timestamp"`
	FromUser  string  `json:"from_user"`
	ToUser    string  `json:"to_user"`
}

var (
	users        = make(map[string]User)
	cards        = make(map[string]Card)
	transactions []Transaction
	mu           sync.Mutex
)

func generateCardNumber() string {
	n := rand.Int63()
	return fmt.Sprintf("4276%04d%04d%04d", (n>>24)&0xFFFF, (n>>12)&0xFFFF, n&0xFFFF)
}

func enableCORS(w http.ResponseWriter) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "*")
	w.Header().Set("Access-Control-Allow-Headers", "*")
}

func main() {
	rand.Seed(time.Now().UnixNano())

	http.HandleFunc("/api/register", handleRegister)
	http.HandleFunc("/api/login", handleLogin)
	http.HandleFunc("/api/balance/", handleBalance)
	http.HandleFunc("/api/transfer", handleTransfer)
	http.HandleFunc("/api/deposit/", handleDeposit)

	fmt.Println("Go Bank API running on :8001")
	http.ListenAndServe(":8001", nil)
}

func sha256hash(s string) string {
	h := sha256.Sum256([]byte(s))
	return hex.EncodeToString(h[:])
}

func handleRegister(w http.ResponseWriter, r *http.Request) {
	enableCORS(w)
	if r.Method == "OPTIONS" { return }

	var u User
	json.NewDecoder(r.Body).Decode(&u)

	mu.Lock()
	defer mu.Unlock()

	if _, ok := users[u.Username]; ok {
		http.Error(w, `{"detail":"User exists"}`, 400)
		return
	}

	u.ID = fmt.Sprintf("%08d", rand.Intn(100000000))
	u.Password = sha256hash(u.Password)
	u.CreatedAt = time.Now().Format(time.RFC3339)
	users[u.Username] = u

	cn := generateCardNumber()
	card := Card{
		UserID: u.ID, Username: u.Username,
		CardNumber: cn, Balance: 0, CardType: "debit",
		CreatedAt: time.Now().Format(time.RFC3339),
	}
	cards[cn] = card

	json.NewEncoder(w).Encode(map[string]interface{}{
		"message": "OK", "user_id": u.ID,
		"card_number": cn, "balance": 0,
	})
}

func handleLogin(w http.ResponseWriter, r *http.Request) {
	enableCORS(w)
	if r.Method == "OPTIONS" { return }

	var u User
	json.NewDecoder(r.Body).Decode(&u)

	mu.Lock()
	defer mu.Unlock()

	user, ok := users[u.Username]
	if !ok || user.Password != sha256hash(u.Password) {
		http.Error(w, `{"detail":"Invalid credentials"}`, 401)
		return
	}

	var userCards []Card
	for _, c := range cards {
		if c.Username == u.Username {
			userCards = append(userCards, c)
		}
	}

	var userTrans []Transaction
	for _, t := range transactions {
		for _, c := range userCards {
			if t.FromCard == c.CardNumber || t.ToCard == c.CardNumber {
				userTrans = append(userTrans, t)
				break
			}
		}
	}

	json.NewEncoder(w).Encode(map[string]interface{}{
		"user":         map[string]string{"id": user.ID, "username": user.Username, "full_name": user.FullName},
		"cards":        userCards,
		"transactions": userTrans,
	})
}

func handleBalance(w http.ResponseWriter, r *http.Request) {
	enableCORS(w)
	cn := strings.TrimPrefix(r.URL.Path, "/api/balance/")
	mu.Lock()
	c, ok := cards[cn]
	mu.Unlock()
	if !ok {
		http.Error(w, `{"detail":"Not found"}`, 404)
		return
	}
	json.NewEncoder(w).Encode(map[string]interface{}{"card_number": cn, "balance": c.Balance})
}

func handleTransfer(w http.ResponseWriter, r *http.Request) {
	enableCORS(w)
	if r.Method == "OPTIONS" { return }

	var t struct {
		FromCard string  `json:"from_card"`
		ToCard   string  `json:"to_card"`
		Amount   float64 `json:"amount"`
		Comment  string  `json:"comment"`
	}
	json.NewDecoder(r.Body).Decode(&t)

	mu.Lock()
	defer mu.Unlock()

	from, ok1 := cards[t.FromCard]
	to, ok2 := cards[t.ToCard]
	if !ok1 || !ok2 {
		http.Error(w, `{"detail":"Card not found"}`, 404)
		return
	}
	if from.Balance < t.Amount {
		http.Error(w, `{"detail":"Insufficient funds"}`, 400)
		return
	}

	from.Balance -= t.Amount
	to.Balance += t.Amount
	cards[t.FromCard] = from
	cards[t.ToCard] = to

	tr := Transaction{
		ID: fmt.Sprintf("%08d", rand.Intn(100000000)),
		FromCard: t.FromCard, ToCard: t.ToCard,
		Amount: t.Amount, Comment: t.Comment,
		Timestamp: time.Now().Format(time.RFC3339),
		FromUser: from.Username, ToUser: to.Username,
	}
	transactions = append(transactions, tr)

	json.NewEncoder(w).Encode(map[string]interface{}{
		"message": "OK", "transaction": tr, "new_balance": from.Balance,
	})
}

func handleDeposit(w http.ResponseWriter, r *http.Request) {
	enableCORS(w)
	cn := strings.TrimPrefix(r.URL.Path, "/api/deposit/")

	mu.Lock()
	defer mu.Unlock()

	c, ok := cards[cn]
	if !ok {
		http.Error(w, `{"detail":"Not found"}`, 404)
		return
	}
	c.Balance += 1000
	cards[cn] = c

	tr := Transaction{
		ID: fmt.Sprintf("%08d", rand.Intn(100000000)),
		FromCard: "BANK", ToCard: cn,
		Amount: 1000, Comment: "Deposit",
		Timestamp: time.Now().Format(time.RFC3339),
		FromUser: "MyBank", ToUser: c.Username,
	}
	transactions = append(transactions, tr)

	json.NewEncoder(w).Encode(map[string]interface{}{
		"message": "Deposited 1000", "new_balance": c.Balance,
	})
}