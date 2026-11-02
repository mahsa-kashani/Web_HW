package main

import (
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"
)

var secret = []byte("test-secret")

func TestValidToken(t *testing.T) {
	token := MakeToken("ali", secret, time.Hour)
	claims, err := CheckToken(token, secret)
	if err != nil {
		t.Fatalf("expected valid token, got error: %v", err)
	}
	if claims.Sub != "ali" {
		t.Errorf("expected sub ali, got %q", claims.Sub)
	}
}

func TestBadTokens(t *testing.T) {
	valid := MakeToken("ali", secret, time.Hour)
	noSignature := valid[:strings.LastIndex(valid, ".")+1]

	cases := map[string]string{
		"garbage":         "abc.def.ghi",
		"two parts":       "abc.def",
		"wrong secret":    MakeToken("ali", []byte("other"), time.Hour),
		"expired":         MakeToken("ali", secret, -time.Hour),
		"alg none":        "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJhbGkiLCJleHAiOjk5OTk5OTk5OTl9.",
		"empty signature": noSignature,
	}
	for name, token := range cases {
		if _, err := CheckToken(token, secret); err == nil {
			t.Errorf("%s: expected an error, got none", name)
		}
	}
}

// End-to-end test of the middleware with a fake backend service.
func TestProxy(t *testing.T) {
	backend := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Seen-User", r.Header.Get("X-Authenticated-User"))
		w.Header().Set("X-Seen-Auth", r.Header.Get("Authorization"))
	}))
	defer backend.Close()

	target, _ := url.Parse(backend.URL)
	front := httptest.NewServer(RequireJWT(NewProxy(target), secret))
	defer front.Close()

	get := func(token, spoofedUser string) *http.Response {
		req, _ := http.NewRequest("GET", front.URL+"/get", nil)
		if token != "" {
			req.Header.Set("Authorization", "Bearer "+token)
		}
		if spoofedUser != "" {
			req.Header.Set("X-Authenticated-User", spoofedUser)
		}
		resp, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		return resp
	}

	resp := get("", "")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("no token: expected 401, got %d", resp.StatusCode)
	}
	defer resp.Body.Close()

	resp = get(MakeToken("ali", secret, time.Hour), "admin")
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		t.Fatalf("valid token: expected 200, got %d", resp.StatusCode)
	}
	if got := resp.Header.Get("X-Seen-User"); got != "ali" {
		t.Errorf("backend should see user ali, got %q", got)
	}
	if got := resp.Header.Get("X-Seen-Auth"); got != "" {
		t.Errorf("backend should not see Authorization header, got %q", got)
	}
}