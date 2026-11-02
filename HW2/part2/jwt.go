package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"strings"
	"time"
)

// Claims holds the two fields this exercise needs:
// sub is the username and exp is the expiry time (Unix seconds).
type Claims struct {
	Sub string `json:"sub"`
	Exp int64  `json:"exp"`
}

func encode(data []byte) string {
	return base64.RawURLEncoding.EncodeToString(data)
}

// sign computes the HMAC-SHA256 signature of the "header.payload" text.
func sign(message string, secret []byte) string {
	mac := hmac.New(sha256.New, secret)
	mac.Write([]byte(message))
	return encode(mac.Sum(nil))
}

// MakeToken creates an HS256 token. It is only used for tests and demos.
func MakeToken(user string, secret []byte, ttl time.Duration) string {
	header := encode([]byte(`{"alg":"HS256","typ":"JWT"}`))
	payload, _ := json.Marshal(Claims{Sub: user, Exp: time.Now().Add(ttl).Unix()})
	unsigned := header + "." + encode(payload)
	return unsigned + "." + sign(unsigned, secret)
}

// CheckToken verifies the token's format, algorithm, signature and expiry time.
func CheckToken(token string, secret []byte) (*Claims, error) {
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return nil, errors.New("token format is wrong")
	}

	headerJSON, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return nil, errors.New("header is not valid base64")
	}
	var header struct {
		Alg string `json:"alg"`
	}
	if err := json.Unmarshal(headerJSON, &header); err != nil {
		return nil, errors.New("header is not valid json")
	}
	// Only HS256 is accepted, so the alg=none attack does not work.
	if header.Alg != "HS256" {
		return nil, errors.New("algorithm not allowed")
	}

	// The signature is recomputed and compared with hmac.Equal (a constant-time comparison).
	expected := sign(parts[0]+"."+parts[1], secret)
	if !hmac.Equal([]byte(expected), []byte(parts[2])) {
		return nil, errors.New("signature is wrong")
	}

	payloadJSON, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return nil, errors.New("payload is not valid base64")
	}
	var claims Claims
	if err := json.Unmarshal(payloadJSON, &claims); err != nil {
		return nil, errors.New("payload is not valid json")
	}
	if claims.Sub == "" {
		return nil, errors.New("sub is missing")
	}
	if claims.Exp == 0 || time.Now().Unix() >= claims.Exp {
		return nil, errors.New("token is expired")
	}
	return &claims, nil
}