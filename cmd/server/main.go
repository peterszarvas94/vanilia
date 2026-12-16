package main

import (
	"net/http"
	"os"
	"strings"

	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"
)

func main() {
	basePath := defaultBasePath
	if value, ok := os.LookupEnv("BASE_PATH"); ok {
		basePath = value
	}
	basePath = normalizeBasePath(basePath)
	port := os.Getenv("PORT")
	if port == "" {
		port = "3000"
	}
	bind := os.Getenv("BIND")
	if bind == "" {
		bind = ":" + port
	}

	uploads := newUploadStore()

	e := newServer(basePath, uploads)
	e.Logger.Fatal(e.Start(bind))
}

func newServer(basePath string, uploads *uploadStore) *echo.Echo {
	e := echo.New()
	e.HideBanner = true
	// Support both direct mounting and reverse proxies that strip the prefix.
	if basePath != "" {
		e.Pre(func(next echo.HandlerFunc) echo.HandlerFunc {
			return func(c echo.Context) error {
				u := c.Request().URL
				if basePath == "/vanilia" && c.Request().Host == "vanilia.peterszarvas.hu" {
					return c.Redirect(http.StatusPermanentRedirect, "https://hypernova.studio"+basePath+u.RequestURI())
				}
				if u.Path == basePath || strings.HasPrefix(u.Path, basePath+"/") {
					u.Path = strings.TrimPrefix(u.Path, basePath)
					if u.Path == "" {
						u.Path = "/"
					}
					u.RawPath = ""
				}
				return next(c)
			}
		})
	}
	for from, to := range redirects {
		handler := func(c echo.Context) error {
			target := basePath + to
			if q := c.QueryString(); q != "" {
				target += "?" + q
			}
			return c.Redirect(http.StatusFound, target)
		}
		e.GET(from, handler)
		e.GET(from+"/", handler)
	}

	e.GET("/healthz", func(c echo.Context) error {
		return c.String(http.StatusOK, "ok")
	})

	e.POST("/api/upload", handleImageUpload(basePath, uploads))
	e.POST("/api/format-html", formatHTMLPost, middleware.BodyLimit("256K"))
	e.POST("/api/datastar/save", saveDatastarPost, middleware.BodyLimit("256K"))
	e.POST("/api/htmx/save", saveHtmxPost, middleware.BodyLimit("256K"))
	e.GET("/uploads/:id", handleServeUpload(uploads))

	registerSite(e, basePath)
	return e
}
