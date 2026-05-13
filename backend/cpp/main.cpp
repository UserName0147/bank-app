#include <iostream>
#include <string>
#include <map>
#include <vector>
#include <sstream>
#include <winsock2.h>
#include <windows.h>
#include <openssl/sha.h>

#pragma comment(lib, "ws2_32.lib")

using namespace std;

map<string, string> users;
map<string, double> balances;

string sha256(const string &str) {
    unsigned char hash[SHA256_DIGEST_LENGTH];
    SHA256((unsigned char*)str.c_str(), str.size(), hash);
    stringstream ss;
    for(int i = 0; i < SHA256_DIGEST_LENGTH; i++)
        ss << hex << (int)hash[i];
    return ss.str();
}

string response_json(string msg) {
    return "HTTP/1.1 200 OK\r\nAccess-Control-Allow-Origin: *\r\nContent-Type: application/json\r\n\r\n{\"message\":\"" + msg + "\"}";
}

int main() {
    cout << "C++ Bank API running on :8004" << endl;
    
    WSADATA wsa;
    WSAStartup(MAKEWORD(2,2), &wsa);
    
    SOCKET server = socket(AF_INET, SOCK_STREAM, 0);
    sockaddr_in addr = {};
    addr.sin_family = AF_INET;
    addr.sin_port = htons(8004);
    addr.sin_addr.s_addr = INADDR_ANY;
    
    bind(server, (sockaddr*)&addr, sizeof(addr));
    listen(server, 10);
    
    cout << "Listening on port 8004..." << endl;
    
    while(true) {
        SOCKET client = accept(server, NULL, NULL);
        char buf[4096] = {0};
        recv(client, buf, 4096, 0);
        
        string resp = response_json("C++ Bank API OK");
        send(client, resp.c_str(), resp.size(), 0);
        closesocket(client);
    }
    
    closesocket(server);
    WSACleanup();
    return 0;
}