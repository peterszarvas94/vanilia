package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestPagesRender(t *testing.T) {
	mustLoadTemplates("../../templates")
	mustLoadExamples("../../templates/examples")
	e := newServer("", newUploadStore())

	pages := map[string]string{
		"/":                    "A rich text editor",
		"/docs/install":        `<h2 id="script-tag">Script tag</h2>`,
		"/docs/usage":          `<h1>First editor</h1>`,
		"/docs/content":        `<h2 id="reading">JavaScript: live content</h2>`,
		"/docs/toolbar":        `<h2 id="javascript">JavaScript</h2>`,
		"/docs/selection-menu": `<h2 id="html">HTML</h2>`,
		"/docs/labels":         `vanilia.setup()`,
		"/docs/api":            `<tr id="plugin-image-setUpload">`,
		"/docs/attributes":     `href="/docs/api#prop-toolbar"`,
		"/docs/events":         `<tr id="event-ve:update">`,
		"/docs/setup":          `<h2 id="precedence">Precedence</h2>`,
		"/examples/basic":      `id="basic"`,
		"/examples/toolbar":    `<h2 id="code">Code</h2>`,
		"/examples/labels":     `id=&#34;labels-editor&#34;`,
		"/examples/shortcuts":  `id=&#34;shortcuts-editor&#34;`,
		"/examples/headless":   `id=&#34;headless-editor&#34;`,
		"/demos/script-tag":    `<script src="/dist/vanilia-editor.iife.js?v=`,
		"/demos/datastar":      `data-panel="code"`,
		"/demos/htmx":          `import "htmx.org";`,
		"/demos/alpine":        `import "alpine";`,
		"/docs/shortcuts":      `editor.getShortcuts()`,
		"/docs/credits":        `href="/dist/SQUIRE-LICENSE.txt?v=`,
		"/docs/plugins":        `<h2 id="migrating">`,
		"/docs/sanitize":       `bluemonday.NewPolicy()`,
		"/docs/mobile":         `mobile-fullscreen`,
		"/docs/browsers":       `aria-current="page">Browser support`,
	}
	for path, want := range pages {
		rec := httptest.NewRecorder()
		e.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, path, nil))
		body := rec.Body.String()
		if rec.Code != http.StatusOK {
			t.Errorf("GET %s status = %d, want 200", path, rec.Code)
		}
		if !strings.Contains(body, want) || !strings.HasSuffix(strings.TrimSpace(body), "</html>") {
			t.Errorf("GET %s rendered incompletely (missing %q or </html>)", path, want)
		}
	}
}

func TestSectionIndexesRedirect(t *testing.T) {
	mustLoadTemplates("../../templates")
	mustLoadExamples("../../templates/examples")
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
