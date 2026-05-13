using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Net;
using System.Net.Http;
using System.Threading.Tasks;

class Program
{
    static Dictionary<string, User> users = new();
    static Dictionary<string, Card> cards = new();
    static List<Transaction> transactions = new();

    class User
    {
        public string id { get; set; }
        public string username { get; set; }
        public string password { get; set; }
        public string full_name { get; set; }
        public string created_at { get; set; }
    }

    class Card
    {
        public string user_id { get; set; }
        public string username { get; set; }
        public string card_number { get; set; }
        public double balance { get; set; }
        public string card_type { get; set; }
        public string created_at { get; set; }
    }

    class Transaction
    {
        public string id { get; set; }
        public string from_card { get; set; }
        public string to_card { get; set; }
        public double amount { get; set; }
        public string comment { get; set; }
        public string timestamp { get; set; }
        public string from_user { get; set; }
        public string to_user { get; set; }
    }

    static string Sha256(string input)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(bytes).ToLower();
    }

    static string GenCard()
    {
        var r = new Random();
        return $"4276{r.Next(10000):D4}{r.Next(10000):D4}{r.Next(10000):D4}";
    }

    static async Task Main()
    {
        Console.WriteLine("C# Bank API running on :8005");
        
        var listener = new HttpListener();
        listener.Prefixes.Add("http://0.0.0.0:8005/");
        listener.Start();

        while (true)
        {
            var ctx = await listener.GetContextAsync();
            var resp = Encoding.UTF8.GetBytes("{\"message\":\"C# Bank API OK\"}");
            ctx.Response.Headers.Add("Access-Control-Allow-Origin", "*");
            ctx.Response.ContentType = "application/json";
            await ctx.Response.OutputStream.WriteAsync(resp);
            ctx.Response.Close();
        }
    }
}