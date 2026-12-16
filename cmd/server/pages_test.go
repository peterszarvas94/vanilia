package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestSectionIndexesRedirect(t *testing.T) {
	e := newServer("", newUploadStore())

	for path, want := range map[string]string{
		"/docs":                "/docs/install",
		"/reference":           "/docs/attributes",
		"/docs/element":        "/docs/api",
		"/docs/exports":        "/docs/api",
		"/docs/squire":         "/docs/credits",
		"/examples":            "/examples/basic",
		"/examples/datastar":   "/demos/datastar",
		"/examples/htmx":       "/demos/htmx",
		"/examples/alpine":     "/demos/alpine",
		"/examples/script-tag": "/demos/script-tag",
		"/demos":               "/demos/script-tag",
		"/demo":                "/demos",
	} {
		rec := httptest.NewRecorder()
		e.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, path, nil))
		if rec.Code != http.StatusFound || rec.Header().Get("Location") != want {
			t.Errorf("GET %s = %d %q, want redirect to %s", path, rec.Code, rec.Header().Get("Location"), want)
		}
	}
	for _, path := range []string{"/docs/nope", "/examples/nope", "/demos/nope", "/demos/basic", "/demos/playground"} {
		rec := httptest.NewRecorder()
		e.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, path, nil))
		if rec.Code != http.StatusNotFound {
			t.Errorf("GET %s = %d, want 404", path, rec.Code)
		}
	}
}
