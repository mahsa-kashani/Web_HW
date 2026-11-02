package main

import (
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"
	"strings"
)

// NewProxy creates a reverse proxy that forwards requests to target.
func NewProxy(target *url.URL) *httputil.ReverseProxy {
	proxy := httputil.NewSingleHostReverseProxy(target)
	proxy.ErrorHandler = func(w http.ResponseWriter, r *http.Request, err error) {
		log.Printf("upstream error: %v", err)
		http.Error(w, "upstream is not reachable", http.StatusBadGateway)
	}
	return proxy
}

func deny(w http.ResponseWriter, message string) {
	w.Header().Set("WWW-Authenticate", `Bearer realm="legacy"`)
	http.Error(w, message, http.StatusUnauthorized)
}

// RequireJWT checks the request's token before it reaches next.
func RequireJWT(next http.Handler, secret []byte) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		auth := r.Header.Get("Authorization")
		parts := strings.Fields(auth)

		if len(parts) != 2 ||
			!strings.EqualFold(parts[0], "Bearer") {
			deny(w, "missing bearer token")
			return
		}

		claims, err := CheckToken(parts[1], secret)

		if err != nil {
			log.Printf("rejected %s %s: %v", r.Method, r.URL.Path, err)
			deny(w, "invalid token: "+err.Error())
			return
		}

		// The legacy service does not need the token and should not see it.
		r.Header.Del("Authorization")
		// Set overwrites any existing value, so a client cannot spoof this header.
		r.Header.Set("X-Authenticated-User", claims.Sub)

		log.Printf("allowed %s %s user=%s", r.Method, r.URL.Path, claims.Sub)
		next.ServeHTTP(w, r)
	})
}