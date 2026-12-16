package main

import (
	"crypto/sha256"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
)

func TestAssetFingerprints(t *testing.T) {
	t.Chdir("../..")
	e := newServer("", newUploadStore())

	get := func(path string) *httptest.ResponseRecorder {
		rec := httptest.NewRecorder()
		e.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, path, nil))
		return rec
	}

	// Fingerprinted URLs are cached for good; plain and outdated ones are revalidated
	data, err := os.ReadFile("dist/vanilia-editor.js")
	if err != nil {
		t.Fatal(err)
	}
	v := fmt.Sprintf("%x", sha256.Sum256(data))[:12]
	for url, want := range map[string]string{
		"/dist/vanilia-editor.js?v=" + v:   "public, max-age=31536000, immutable",
		"/dist/vanilia-editor.js":          "no-cache",
		"/dist/vanilia-editor.js?v=stale1": "no-cache",
		"/static/favicon.svg":              "no-cache",
	} {
		rec := get(url)
		if rec.Code != http.StatusOK || rec.Header().Get("Cache-Control") != want {
			t.Errorf("GET %s = %d, Cache-Control %q, want %q", url, rec.Code, rec.Header().Get("Cache-Control"), want)
		}
	}
	if got := get("/dist/vanilia-editor.js").Header().Get("Access-Control-Allow-Origin"); got != "*" {
		t.Errorf("dist lost its CORS header: %q", got)
	}
}
