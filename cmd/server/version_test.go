package main

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

// A literal version like "vanilia-editor@0.3" (the placeholder is "@VERSION").
var hardcodedVersion = regexp.MustCompile(`vanilia-editor@\d`)

// Site pages link the CDN with the version from package.json.
func TestPagesUsePackageVersion(t *testing.T) {
	mustLoadTemplates("../../templates")
	mustLoadExamples("../../templates/examples")
	e := newServer("", newUploadStore())

	want := "https://cdn.jsdelivr.net/npm/vanilia-editor@" + cdnVersion() + "/dist/vanilia-editor.iife.js"
	for _, path := range []string{"/", "/docs/install"} {
		rec := httptest.NewRecorder()
		e.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, path, nil))
		body := rec.Body.String()
		if !strings.Contains(body, want) {
			t.Errorf("GET %s: missing %s", path, want)
		}
		if strings.Contains(body, versionPlaceholder) {
			t.Errorf("GET %s: unfilled %s", path, versionPlaceholder)
		}
	}

	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/docs/install", nil))
	if exact := "<code>@" + packageVersion() + "</code>"; !strings.Contains(rec.Body.String(), exact) {
		t.Errorf("GET /docs/install: missing %s", exact)
	}
}

// Templates never hard-code a version, so a bump can't leave one behind.
func TestTemplatesHaveNoHardcodedVersion(t *testing.T) {
	err := filepath.WalkDir("../../templates", func(path string, d os.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		raw, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		for _, m := range hardcodedVersion.FindAllString(string(raw), -1) {
			t.Errorf("%s: hard-coded %q, use %q", path, m, versionPlaceholder)
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
}

// README.md can't be templated: `npm run build` syncs it, this catches a miss.
func TestReadmeCDNVersion(t *testing.T) {
	version, err := readPackageVersion("../..")
	if err != nil {
		t.Fatal(err)
	}
	pkgVersion = version
	raw, err := os.ReadFile("../../README.md")
	if err != nil {
		t.Fatal(err)
	}
	links := regexp.MustCompile(`vanilia-editor@[\d.]+/`).FindAllString(string(raw), -1)
	if len(links) == 0 {
		t.Fatal("README.md has no CDN links")
	}
	for _, link := range links {
		if link != "vanilia-editor@"+cdnVersion()+"/" {
			t.Errorf("README.md links %s but package.json is %s: run npm run build", link, version)
		}
	}
}
