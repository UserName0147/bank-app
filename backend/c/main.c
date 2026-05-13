#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <microhttpd.h>
#include <cjson/cJSON.h>
#include <openssl/sha.h>

#define MAX_USERS 100
#define MAX_CARDS 100
#define MAX_TRANS 1000
#define PORT 8003

typedef struct {
    char id[16], username[32], password[128], full_name[64], created_at[32];
} User;

typedef struct {
    char user_id[16], username[32], card_number[20], card_type[10], created_at[32];
    double balance;
} Card;

typedef struct {
    char id[16], from_card[20], to_card[20], comment[128], timestamp[32], from_user[32], to_user[32];
    double amount;
} Transaction;

User users[MAX_USERS]; int user_count = 0;
Card cards[MAX_CARDS]; int card_count = 0;
Transaction transactions[MAX_TRANS]; int trans_count = 0;

void sha256(const char *str, char *output) {
    unsigned char hash[SHA256_DIGEST_LENGTH];
    SHA256((unsigned char*)str, strlen(str), hash);
    for(int i=0; i<SHA256_DIGEST_LENGTH; i++)
        sprintf(output+i*2, "%02x", hash[i]);
}

void generate_card_number(char *out) {
    sprintf(out, "4276%04d%04d%04d", rand()%10000, rand()%10000, rand()%10000);
}

static enum MHD_Result handle_request(void *cls, struct MHD_Connection *conn,
    const char *url, const char *method, const char *version,
    const char *upload_data, size_t *upload_data_size, void **ptr) {

    const char *resp = "{\"message\":\"C Bank API OK\"}";
    struct MHD_Response *response = MHD_create_response_from_buffer(
        strlen(resp), (void*)resp, MHD_RESPMEM_PERSISTENT);
    MHD_add_response_header(response, "Access-Control-Allow-Origin", "*");
    MHD_add_response_header(response, "Content-Type", "application/json");
    int ret = MHD_queue_response(conn, MHD_HTTP_OK, response);
    MHD_destroy_response(response);
    return ret;
}

int main() {
    srand(time(NULL));
    printf("C Bank API running on :8003\n");
    
    struct MHD_Daemon *daemon = MHD_start_daemon(
        MHD_USE_AUTO | MHD_USE_INTERNAL_POLLING_THREAD,
        PORT, NULL, NULL, &handle_request, NULL,
        MHD_OPTION_END);
    
    if (!daemon) { printf("Server failed\n"); return 1; }
    printf("Press Enter to stop...\n");
    getchar();
    MHD_stop_daemon(daemon);
    return 0;
}