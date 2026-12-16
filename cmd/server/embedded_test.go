//go:build embedded

package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"golang.org/x/net/html"
)

// These page checks exercise the actual HTTP responses after make docs-build.
func embeddedPage(t *testing.T, path string) string {
	t.Helper()
	rec := httptest.NewRecorder()
	newServer("", newUploadStore()).ServeHTTP(rec, httptest.NewRequest(http.MethodGet, path, nil))
	body := rec.Body.String()
	if rec.Code != http.StatusOK || !strings.HasSuffix(strings.TrimSpace(body), "</html>") {
		t.Fatalf("GET %s: incomplete response (status %d)", path, rec.Code)
	}
	return body
}

func TestPagesRender(t *testing.T) {
	for path, want := range map[string]string{
		"/":                    "A rich text editor",
		"/docs/install":        `id="script-tag"`,
		"/docs/usage":          "First editor",
		"/docs/content":        `id="reading"`,
		"/docs/toolbar":        `id="javascript"`,
		"/docs/selection-menu": `id="html"`,
		"/docs/labels":         "vanilia.setup()",
		"/docs/api":            `id="plugin-image-setUpload"`,
		"/docs/attributes":     `href="/docs/api#prop-toolbar"`,
		"/docs/events":         `id="event-ve:update"`,
		"/docs/setup":          `id="precedence"`,
		"/examples/basic":      `id="basic"`,
		"/examples/toolbar":    `id="code"`,
		"/examples/labels":     "labels-editor",
		"/examples/shortcuts":  "shortcuts-editor",
		"/examples/headless":   "headless-editor",
		"/docs/shortcuts":      "editor.getShortcuts()",
		"/docs/credits":        `href="/dist/SQUIRE-LICENSE.txt"`,
		"/docs/plugins":        `id="migrating"`,
		"/docs/sanitize":       "bluemonday.NewPolicy()",
		"/docs/mobile":         "mobile-fullscreen",
		"/docs/browsers":       "Browser support",
	} {
		if !strings.Contains(embeddedPage(t, path), want) {
			t.Errorf("GET %s: missing %q", path, want)
		}
	}
}

func TestExamplesPageIntegrations(t *testing.T) {
	for _, slug := range []string{"basic", "form", "toolbar"} {
		body := embeddedPage(t, "/examples/"+slug)
		if !strings.Contains(body, `id="code"`) || !strings.Contains(body, "/demos/htmx") {
			t.Errorf("unexpected code-only response for %s", slug)
		}
		// Copy buttons also contain raw HTML in a data attribute.
		tokens := html.NewTokenizer(strings.NewReader(body))
		for kind := tokens.Next(); kind != html.ErrorToken; kind = tokens.Next() {
			if kind == html.StartTagToken && tokens.Token().Data == "vanilia-editor" {
				t.Errorf("unexpected live editor on /examples/%s", slug)
			}
		}
	}
	for slug, wants := range map[string][]string{
		"script-tag": {`srcdoc=`, `window.Vanilia`, `/dist/vanilia-editor.iife.js`},
		"datastar":   {`data-bind:body`, `func saveDatastarPost`, `/static/vendor/datastar.js`},
		"htmx":       {`hx-post`, `func saveHtmxPost`, `/static/vendor/htmx.esm.js`},
		"alpine":     {`x-model`, `/static/alpine.js`},
	} {
		body := embeddedPage(t, "/demos/"+slug)
		for _, want := range append(wants, `id="notes"`, `id="editor"`, `/examples/basic`) {
			if !strings.Contains(body, want) {
				t.Errorf("GET /demos/%s: missing %q", slug, want)
			}
		}
		if strings.Contains(body, "endregion") || (slug == "script-tag" && strings.Contains(body, "/dist/vanilia-editor.js")) {
			t.Errorf("unexpected demo source for %s", slug)
		}
	}
}

func TestPagesUsePackageVersion(t *testing.T) {
	raw, err := os.ReadFile("../../package.json")
	if err != nil {
		t.Fatal(err)
	}
	var pkg struct{ Version string }
	if err := json.Unmarshal(raw, &pkg); err != nil {
		t.Fatal(err)
	}
	cdn := pkg.Version[:strings.LastIndex(pkg.Version, ".")]
	want := "https://cdn.jsdelivr.net/npm/vanilia-editor@" + cdn + "/dist/vanilia-editor.iife.js"
	for _, path := range []string{"/", "/docs/install"} {
		body := embeddedPage(t, path)
		if !strings.Contains(body, want) || strings.Contains(body, "vanilia-editor@VERSION") {
			t.Errorf("GET %s: missing or stale CDN selector, expected %s", path, want)
		}
		if path == "/docs/install" && !strings.Contains(body, ">@"+pkg.Version+"</code>") {
			t.Errorf("GET %s: missing package version %s", path, pkg.Version)
		}
	}
}
