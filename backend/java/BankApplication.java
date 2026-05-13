import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpExchange;
import com.google.gson.Gson;
import java.io.*;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.*;

public class BankApplication {
    static Map<String, User> users = new ConcurrentHashMap<>();
    static Map<String, Card> cards = new ConcurrentHashMap<>();
    static List<Transaction> transactions = new CopyOnWriteArrayList<>();
    static Gson gson = new Gson();

    static class User {
        String id, username, password, full_name, created_at;
    }
    static class Card {
        String user_id, username, card_number, card_type, created_at;
        double balance;
    }
    static class Transaction {
        String id, from_card, to_card, comment, timestamp, from_user, to_user;
        double amount;
    }

    static String sha256(String s) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] hash = md.digest(s.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : hash) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(8002), 0);
        
        server.createContext("/api/", exchange -> {
            String resp = "{\"message\":\"Java Bank API OK\"}";
            exchange.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            byte[] bytes = resp.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        
        server.setExecutor(Executors.newFixedThreadPool(10));
        server.start();
        System.out.println("Java Bank API running on :8002");
    }
}