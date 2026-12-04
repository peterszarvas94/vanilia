package main

import (
	"bytes"
	"html/template"
	"net/http"

	"github.com/labstack/echo/v4"
)

// doc is one page under /docs, rendered from the "doc/<slug>" template in
// templates/docs/<slug>.html.
type doc struct {
	Group          string
	Slug           string
	Title          string
	IncludesSquire bool
}

var docIndex = []doc{
	{Group: "Getting started", Slug: "install", Title: "Installation"},
	{Group: "Getting started", Slug: "usage", Title: "First editor"},
	{Group: "Getting started", Slug: "setup", Title: "Configuration"},
	{Group: "Features", Slug: "content", Title: "Content"},
	{Group: "Features", Slug: "forms", Title: "Forms & validation"},
	{Group: "Features", Slug: "toolbar", Title: "Toolbar"},
	{Group: "Features", Slug: "selection-menu", Title: "Selection menu"},
	{Group: "Features", Slug: "plugins", Title: "Plugins"},
	{Group: "Features", Slug: "shortcuts", Title: "Keyboard shortcuts", IncludesSquire: true},
	{Group: "Features", Slug: "uploads", Title: "Image uploads"},
	{Group: "Features", Slug: "mobile", Title: "Mobile editing"},
	{Group: "Features", Slug: "styling", Title: "Styling & themes"},
	{Group: "Features", Slug: "icons", Title: "Icons"},
	{Group: "Features", Slug: "labels", Title: "Labels & translation"},
	{Group: "Features", Slug: "events", Title: "Events"},
	{Group: "Integration", Slug: "sanitize", Title: "Sanitizing on the server"},
	{Group: "Integration", Slug: "typescript", Title: "TypeScript"},
	{Group: "Integration", Slug: "squire", Title: "Squire & Vanilia", IncludesSquire: true},
	{Group: "Integration", Slug: "browsers", Title: "Browser support"},
}

var referenceIndex = []doc{
	{Group: "Reference", Slug: "attributes", Title: "Attributes"},
	{Group: "Reference", Slug: "api", Title: "JavaScript API", IncludesSquire: true},
	{Group: "Reference", Slug: "commands", Title: "Commands", IncludesSquire: true},
}

// movedDocs are old docs pages and where their content lives now.
var movedDocs = map[string]string{
	"element": "api",
	"exports": "api",
}

// navItem is one sidebar link.
type navItem struct {
	Href    string
	Title   string
	Current bool
}

// navGroup is one sidebar category.
type navGroup struct {
	Name  string
	Page  *navItem
	Items []navItem
}

// navEntry is one page of a sidebar section, in reading order.
type navEntry struct {
	Group, Slug, Title string
}

// sectionNav builds the sidebar groups (in first-seen order) and the previous
// and next pages around current.

func sectionNav(base string, entries []navEntry, current string) (groups []navGroup, prev, next *navItem) {
	index := map[string]int{}
	for i, e := range entries {
		item := navItem{Href: base + "/" + e.Slug, Title: e.Title, Current: e.Slug == current}
		g, ok := index[e.Group]
		if !ok {
			g = len(groups)
			index[e.Group] = g
			groups = append(groups, navGroup{Name: e.Group})
		}
		groups[g].Items = append(groups[g].Items, item)
		if e.Slug == current {
			if i > 0 {
				p := entries[i-1]
				prev = &navItem{Href: base + "/" + p.Slug, Title: p.Title}
			}
			if i < len(entries)-1 {
				n := entries[i+1]
				next = &navItem{Href: base + "/" + n.Slug, Title: n.Title}
			}
		}
	}
	return groups, prev, next
}

func docsHandler(basePath string) echo.HandlerFunc {
	type docSection struct {
		Name, Active string
		Entries      []navEntry
	}
	sections := map[string]*docSection{}
	bySlug := map[string]doc{}
	for _, index := range []struct {
		Section *docSection
		Docs    []doc
	}{
		{Section: &docSection{Name: "Guide", Active: "guide"}, Docs: docIndex},
		{Section: &docSection{Name: "Reference", Active: "reference"}, Docs: referenceIndex},
	} {
		for _, d := range index.Docs {
			index.Section.Entries = append(index.Section.Entries, navEntry{d.Group, d.Slug, d.Title})
			sections[d.Slug] = index.Section
			bySlug[d.Slug] = d
		}
	}

	return func(c echo.Context) error {
		slug := c.Param("slug")
		d, ok := bySlug[slug]
		if to, moved := movedDocs[slug]; moved {
			return c.Redirect(http.StatusFound, basePath+"/docs/"+to)
		}
		if !ok {
			return echo.NewHTTPError(http.StatusNotFound)
		}
		section := sections[slug]
		data := pageData{BasePath: basePath, Active: section.Active, Title: d.Title + " · " + section.Name, Section: section.Name, Heading: d.Title, IncludesSquire: d.IncludesSquire}
		data.Nav, data.Prev, data.Next = sectionNav(basePath+"/docs", section.Entries, slug)
		if section.Active == "reference" {
			data.Nav = referenceNav(basePath+"/docs", slug)
		}
		var buf bytes.Buffer
		if err := templates.ExecuteTemplate(&buf, "doc/"+d.Slug, data); err != nil {
			return err
		}
		data.Content = template.HTML(buf.String()) // checked-in templates
		return renderTemplate(c, "docs", data)
	}
}

func examplesHandler(basePath string) echo.HandlerFunc {
	return func(c echo.Context) error {
		slug := c.Param("slug")
		var current *example
		for i := range examples {
			ex := &examples[i]
			if ex.Slug == slug {
				current = ex
			}
		}
		if current == nil {
			// Framework demos moved from /examples/<slug> to /demos/<slug>
			for i := range demos {
				if demos[i].Slug == slug {
					return c.Redirect(http.StatusFound, basePath+"/demos/"+slug)
				}
			}
			return echo.NewHTTPError(http.StatusNotFound)
		}
		data := pageData{BasePath: basePath, Active: "examples", Title: current.Title + " · Examples", Section: "Examples", Heading: current.Title, Example: current}
		data.Nav, data.Prev, data.Next = examplesNav(basePath, current.Slug, "")
		return renderTemplate(c, "examples", data)
	}
}

func examplesNav(basePath, exampleSlug, demoSlug string) ([]navGroup, *navItem, *navItem) {
	exampleEntries := make([]navEntry, 0, len(examples))
	for _, e := range examples {
		exampleEntries = append(exampleEntries, navEntry{e.Group, e.Slug, e.Title})
	}
	demoEntries := make([]navEntry, 0, len(demos))
	for _, d := range demos {
		demoEntries = append(demoEntries, navEntry{"Framework demos", d.Slug, d.Title})
	}
	groups, prev, next := sectionNav(basePath+"/examples", exampleEntries, exampleSlug)
	demoGroups, demoPrev, demoNext := sectionNav(basePath+"/demos", demoEntries, demoSlug)
	if demoSlug != "" {
		prev, next = demoPrev, demoNext
	}
	return append(groups, demoGroups...), prev, next
}

func demosHandler(basePath string) echo.HandlerFunc {
	return func(c echo.Context) error {
		var current *example
		for i := range demos {
			if demos[i].Slug == c.Param("slug") {
				current = &demos[i]
			}
		}
		if current == nil {
			return echo.NewHTTPError(http.StatusNotFound)
		}
		data := pageData{BasePath: basePath, Active: "examples", Title: current.Title + " · Demos", Section: "Examples", Heading: current.Title, Example: current, Modules: append([]string{"demos"}, current.Modules...), ClassicEditor: current.Classic}
		data.Nav, data.Prev, data.Next = examplesNav(basePath, "", current.Slug)
		return renderTemplate(c, "demos", data)
	}
}

// redirectTo sends a section's index to its first page. Browsers keep the
// request's #fragment across the redirect, so old /docs#sanitize links land on
// /docs/install#sanitize, where data-hash-redirect forwards them.
func redirectTo(path string) echo.HandlerFunc {
	return func(c echo.Context) error {
		return c.Redirect(http.StatusFound, path)
	}
}
