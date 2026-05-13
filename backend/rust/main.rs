use actix_web::{web, App, HttpServer, HttpResponse, middleware};
use actix_cors::Cors;
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use std::collections::HashMap;
use sha2::{Sha256, Digest};
use uuid::Uuid;
use chrono::Utc;

#[derive(Debug, Clone, Serialize)]
struct User {
    id: String,
    username: String,
    password: String,
    full_name: String,
    created_at: String,
}

#[derive(Debug, Clone, Serialize)]
struct Card {
    user_id: String,
    username: String,
    card_number: String,
    balance: f64,
    card_type: String,
    created_at: String,
}

#[derive(Debug, Clone, Serialize)]
struct Transaction {
    id: String,
    from_card: String,
    to_card: String,
    amount: f64,
    comment: String,
    timestamp: String,
    from_user: String,
    to_user: String,
}

#[derive(Deserialize)]
struct RegisterReq {
    username: String,
    password: String,
    full_name: String,
}

#[derive(Deserialize)]
struct LoginReq {
    username: String,
    password: String,
}

#[derive(Deserialize)]
struct TransferReq {
    from_card: String,
    to_card: String,
    amount: f64,
    comment: Option<String>,
}

struct AppState {
    users: Mutex<HashMap<String, User>>,
    cards: Mutex<HashMap<String, Card>>,
    transactions: Mutex<Vec<Transaction>>,
}

fn generate_card() -> String {
    let id = Uuid::new_v4().to_string().replace("-", "");
    format!("4276{}", &id[..12])
}

async fn register(data: web::Json<RegisterReq>, state: web::Data<AppState>) -> HttpResponse {
    let mut users = state.users.lock().unwrap();
    if users.contains_key(&data.username) {
        return HttpResponse::BadRequest().json(serde_json::json!({"detail":"User exists"}));
    }

    let mut hasher = Sha256::new();
    hasher.update(&data.password);
    let hash = format!("{:x}", hasher.finalize());

    let uid = &Uuid::new_v4().to_string()[..8];
    let user = User {
        id: uid.to_string(),
        username: data.username.clone(),
        password: hash,
        full_name: data.full_name.clone(),
        created_at: Utc::now().to_rfc3339(),
    };
    users.insert(data.username.clone(), user);

    let cn = generate_card();
    let card = Card {
        user_id: uid.to_string(),
        username: data.username.clone(),
        card_number: cn.clone(),
        balance: 0.0,
        card_type: "debit".to_string(),
        created_at: Utc::now().to_rfc3339(),
    };
    state.cards.lock().unwrap().insert(cn.clone(), card);

    HttpResponse::Ok().json(serde_json::json!({
        "message":"OK", "user_id":uid, "card_number":cn, "balance":0.0
    }))
}

async fn login(data: web::Json<LoginReq>, state: web::Data<AppState>) -> HttpResponse {
    let users = state.users.lock().unwrap();
    let user = match users.get(&data.username) {
        Some(u) => u,
        None => return HttpResponse::Unauthorized().json(serde_json::json!({"detail":"Invalid"})),
    };

    let mut hasher = Sha256::new();
    hasher.update(&data.password);
    if format!("{:x}", hasher.finalize()) != user.password {
        return HttpResponse::Unauthorized().json(serde_json::json!({"detail":"Invalid"}));
    }

    let cards_map = state.cards.lock().unwrap();
    let user_cards: Vec<Card> = cards_map.values()
        .filter(|c| c.username == data.username)
        .cloned()
        .collect();

    HttpResponse::Ok().json(serde_json::json!({
        "user": {"id":user.id, "username":user.username, "full_name":user.full_name},
        "cards": user_cards,
        "transactions": []
    }))
}

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    let state = web::Data::new(AppState {
        users: Mutex::new(HashMap::new()),
        cards: Mutex::new(HashMap::new()),
        transactions: Mutex::new(Vec::new()),
    });

    println!("Rust Bank API running on :8006");

    HttpServer::new(move || {
        let cors = Cors::permissive();
        App::new()
            .wrap(cors)
            .app_data(state.clone())
            .route("/api/register", web::post().to(register))
            .route("/api/login", web::post().to(login))
    })
    .bind("127.0.0.1:8006")?
    .run()
    .await
}