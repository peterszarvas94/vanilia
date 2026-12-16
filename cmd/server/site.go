package main

import (
	"bytes"
	"crypto/sha256"
	"fmt"
	"io/fs"
	"net/http"
	"os"
	"path"
	"strings"
	"time"

	"github.com/labstack/echo/v4"
)

var redirects = map[string]string{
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
}

// Without the embedded tag only serve the public editor assets and API.
var site fs.FS
var defaultBasePath string

func registerSite(e *echo.Echo, basePath string) {
	files := site
	if files == nil {
		files = os.DirFS(".")
	}
	serve := func(c echo.Context) error {
		name := strings.TrimPrefix(c.Request().URL.Path, "/")
		if site == nil && !strings.HasPrefix(name, "dist/") && !strings.HasPrefix(name, "assets/") && !strings.HasPrefix(name, "static/") {
			return echo.ErrNotFound
		}
		if name == "" || strings.HasSuffix(name, "/") {
			name += "index.html"
		}
		if !fs.ValidPath(name) {
			return echo.ErrNotFound
		}
		h := c.Response().Header()
		if strings.HasPrefix(name, "dist/") {
			h.Set("Access-Control-Allow-Origin", "*")
			h.Set("Cross-Origin-Resource-Policy", "cross-origin")
		}
		h.Set("Cache-Control", "no-cache")
		data, err := fs.ReadFile(files, name)
		if err != nil && site != nil && path.Ext(name) == "" {
			name += "/index.html"
			data, err = fs.ReadFile(files, name)
		}
		if err != nil {
			if site != nil && path.Ext(name) == ".html" {
				if page, err := fs.ReadFile(files, "404.html"); err == nil {
					return c.HTMLBlob(http.StatusNotFound, mount(page, basePath))
				}
			}
			return echo.ErrNotFound
		}
		switch path.Ext(name) {
		case ".html", ".js", ".css":
			data = mount(data, basePath)
		case ".ts":
			// Some systems associate .ts with media or translation files.
			h.Set("Content-Type", "text/plain; charset=utf-8")
		case ".pf_fragment", ".pf_index", ".pf_meta", ".pagefind":
			h.Set("Content-Type", "application/octet-stream")
		case ".wasm":
			h.Set("Content-Type", "application/wasm")
		}
		if v := c.QueryParam("v"); strings.HasPrefix(name, "_astro/") ||
			(v != "" && v == fmt.Sprintf("%x", sha256.Sum256(data))[:12]) {
			h.Set("Cache-Control", "public, max-age=31536000, immutable")
		}
		http.ServeContent(c.Response(), c.Request(), name, time.Time{}, bytes.NewReader(data))
		return nil
	}
	for _, prefix := range []string{"/dist/", "/static/", "/assets/"} {
		e.Match([]string{"GET", "HEAD"}, prefix+"*", serve)
	}
	if site != nil {
		e.Match([]string{"GET", "HEAD"}, "/*", serve)
	}
}

// Astro and Pagefind's loader bake the mount path into HTML and JS. Only
// embedded builds use a reserved base, so the same binary is relocatable.
func mount(data []byte, basePath string) []byte {
	const marker = "/__vanilia_base__"
	if !bytes.Contains(data, []byte(marker)) {
		return data
	}
	return bytes.ReplaceAll(data, []byte(marker), []byte(basePath))
}
