package main

import (
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"
	"time"
)

func env(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func main() {
	secret := []byte(os.Getenv("JWT_SECRET"))
	if len(secret) == 0 {
		log.Fatal("JWT_SECRET is not set")
	}

	if len(secret) < 32 {
    log.Fatal("JWT_SECRET must be at least 32 bytes")
	}

	// Helper mode for creating a token: /proxy gen-token ali
	if len(os.Args) >= 3 && os.Args[1] == "gen-token" {
		fmt.Println(MakeToken(os.Args[2], secret, time.Hour))
		return
	}

	target, err := url.Parse(env("UPSTREAM_URL", "http://httpbin:8081"))
	if err != nil {
		log.Fatal("bad UPSTREAM_URL: ", err)
	}

	addr := env("LISTEN_ADDR", ":8080")
	server := &http.Server{
		Addr:              addr,
		Handler:           RequireJWT(NewProxy(target), secret),
		ReadHeaderTimeout: 5 * time.Second,
	}

	log.Printf("proxy listening on %s, forwarding to %s", addr, target)
	log.Fatal(server.ListenAndServe())
}