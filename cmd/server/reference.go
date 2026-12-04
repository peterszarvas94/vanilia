package main

import (
	"encoding/json"
	"fmt"
	"html"
	"html/template"
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

// The API reference pages render dist/custom-elements.json, which `npm run build`
// generates from the JSDoc in src/ (see custom-elements-manifest.config.js).

type cemType struct {
	Text string `json:"text"`
}

type cemParam struct {
	Name     string   `json:"name"`
	Type     *cemType `json:"type"`
	Optional bool     `json:"optional"`
}

type cemReturn struct {
	Type *cemType `json:"type"`
}

type cemMember struct {
	Kind        string     `json:"kind"`
	Name        string     `json:"name"`
	Description string     `json:"description"`
	Type        *cemType   `json:"type"`
	SetterType  string     `json:"setterType"`
	Default     string     `json:"default"`
	Readonly    bool       `json:"readonly"`
	Attribute   string     `json:"attribute"`
	Squire      bool       `json:"squire"`
	Parameters  []cemParam `json:"parameters"`
	Return      *cemReturn `json:"return"`
}

type cemAttribute struct {
	Name        string   `json:"name"`
	Description string   `json:"description"`
	Type        *cemType `json:"type"`
	Default     string   `json:"default"`
	FieldName   string   `json:"fieldName"`
}

type cemNamed struct {
	Name        string   `json:"name"`
	Description string   `json:"description"`
	Type        *cemType `json:"type"`
	Default     string   `json:"default"`
}

type cemDeclaration struct {
	cemMember
	TagName       string         `json:"tagName"`
	CustomElement bool           `json:"customElement"`
	Attributes    []cemAttribute `json:"attributes"`
	Members       []cemMember    `json:"members"`
	Events        []cemNamed     `json:"events"`
	CSSProperties []cemNamed     `json:"cssProperties"`
	PluginAPIs    []struct {
		Name    string      `json:"name"`
		Members []cemMember `json:"members"`
	} `json:"pluginApis"`
}

type cemManifest struct {
	Modules []struct {
		Declarations []cemDeclaration `json:"declarations"`
	} `json:"modules"`
}

// refRow is one row of a reference table.
type refRow struct {
	Name        string // attribute, property, signature, event or CSS property
	ID          string
	Guide       string // feature page and fragment, relative to /docs/
	Property    string // attribute rows: the property it maps to
	Attribute   string // property rows: the attribute it reflects
	Type        string
	SetterType  string
	Default     string
	Readonly    bool
	Squire      bool
	Description string // Markdown: `code` and [links](...)
}

// apiReference is what the reference pages show.
type apiReference struct {
	Tag string
	// Attributes, with the property each maps to
	Attributes []refRow
	Properties []refRow
	Methods    []refRow
	Events     []refRow
	CSSProps   []refRow
	Plugins    []pluginReference
	// The vanilia object: functions and values
	Functions []refRow
	Values    []refRow
	// Type names the package exports, from dist/vanilia-editor.d.ts
	Types []string
}

type pluginReference struct {
	Name    string
	Methods []refRow
}

// Feature guides own the examples. The generated indexes keep stable member
// anchors and point to the matching HTML or JavaScript section.
var attributeGuides = map[string]string{
	"placeholder":       "labels#placeholder",
	"disabled":          "forms#disabled-reset",
	"readonly":          "forms#disabled-reset",
	"required":          "forms#validation",
	"value":             "content#initial-content",
	"upload-url":        "uploads#upload-url",
	"toolbar":           "toolbar#layout",
	"bubble-menu":       "selection-menu#html",
	"shortcuts":         "shortcuts#html",
	"mobile-fullscreen": "mobile#html",
	"plugins":           "plugins#html",
	"theme":             "styling#dark-mode",
	"name":              "forms#submitting",
	"form":              "forms#form-owner",
}

var javascriptGuides = map[string]string{
	"prop-onImageUpload":          "uploads#upload-function",
	"prop-value":                  "content#reading",
	"prop-toolbar":                "toolbar#javascript",
	"prop-bubbleMenu":             "selection-menu#javascript",
	"prop-theme":                  "styling#theme-property",
	"prop-form":                   "forms#form-owner",
	"prop-name":                   "forms#form-javascript",
	"prop-disabled":               "forms#editing-javascript",
	"prop-required":               "forms#validation-javascript",
	"prop-readOnly":               "forms#editing-javascript",
	"prop-labels":                 "forms#submitting",
	"prop-willValidate":           "forms#validation",
	"prop-validity":               "forms#validation",
	"prop-validationMessage":      "forms#validation",
	"prop-squire":                 "squire",
	"method-setCustomValidity":    "forms#validation",
	"method-checkValidity":        "forms#validation",
	"method-reportValidity":       "forms#validation",
	"method-getHTML":              "content#reading",
	"method-getFormattedHTML":     "content#reading",
	"method-getText":              "content#reading",
	"method-setHTML":              "content#reading",
	"method-exec":                 "commands",
	"method-isActive":             "toolbar#custom-buttons",
	"method-setup":                "setup",
	"method-getShortcuts":         "shortcuts#javascript",
	"method-insertImage":          "uploads#editing",
	"method-insertHTML":           "content#inserting",
	"method-insertText":           "content#inserting",
	"method-getSelectedText":      "content#inserting",
	"method-getPlugin":            "plugins#custom",
	"method-getPlugins":           "plugins#custom",
	"plugin-image-setUpload":      "uploads#upload-function",
	"vanilia.setup":               "setup",
	"vanilia.definePlugin":        "plugins#custom",
	"vanilia.undefinePlugin":      "plugins#custom",
	"vanilia.getDefinedPlugins":   "plugins#custom",
	"vanilia.defaults.toolbar":    "toolbar#layout",
	"vanilia.defaults.bubbleMenu": "selection-menu",
	"vanilia.defaults.shortcuts":  "shortcuts#defaults",
	"vanilia.defaults.labels":     "labels#names",
	"vanilia.names.labels":        "labels#names",
	"vanilia.names.icons":         "icons",
	"vanilia.names.buttons":       "toolbar#buttons",
	"vanilia.names.themeTokens":   "styling#tokens",
	"vanilia.createTranslator":    "labels#javascript",
	"vanilia.formatShortcut":      "shortcuts#syntax",
	"vanilia.tokenVar":            "styling#javascript",
}

func referenceNav(base, current string) []navGroup {
	groups := make([]navGroup, 0, len(referenceIndex))
	for _, d := range referenceIndex {
		href := base + "/" + d.Slug
		groups = append(groups, navGroup{
			Page:  &navItem{Href: href, Title: d.Title, Current: d.Slug == current},
			Items: referenceSections(d.Slug, href),
		})
	}
	return groups
}

func referenceSections(slug, href string) []navItem {
	switch slug {
	case "attributes":
		links := make([]navItem, 0, len(reference.Attributes))
		for _, attribute := range reference.Attributes {
			links = append(links, navItem{Href: href + "#attr-" + attribute.Name, Title: attribute.Name})
		}
		return links
	case "api":
		return []navItem{
			{Href: href + "#properties", Title: "Editor properties"},
			{Href: href + "#methods", Title: "Editor methods"},
			{Href: href + "#events", Title: "Events"},
			{Href: href + "#vanilia", Title: "Package export"},
			{Href: href + "#plugin-apis", Title: "Built-in plugin APIs"},
		}
	case "commands":
		return []navItem{
			{Href: href + "#list", Title: "Command list"},
			{Href: href + "#running", Title: "Running commands"},
			{Href: href + "#shortcuts", Title: "Keyboard shortcuts"},
		}
	default:
		return nil
	}
}

var reference apiReference

func mustLoadReference(root string) {
	ref, err := loadReference(filepath.Join(root, "dist"))
	if err != nil {
		panic(err)
	}
	reference = ref
}

var dtsExport = regexp.MustCompile(`(?m)^export \{(.*)\};$`)
var dtsTypeName = regexp.MustCompile(`\btype (\w+)`)

// loadTypeNames lists the types in the declaration file's export statement.
func loadTypeNames(path string) ([]string, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read types (run npm run build): %w", err)
	}
	list := dtsExport.FindSubmatch(raw)
	if list == nil {
		return nil, fmt.Errorf("%s has no export statement", path)
	}
	var names []string
	for _, m := range dtsTypeName.FindAllSubmatch(list[1], -1) {
		names = append(names, string(m[1]))
	}
	return names, nil
}

// loadReference reads custom-elements.json, and the type names from vanilia-editor.d.ts, in dist.
func loadReference(dist string) (apiReference, error) {
	path := filepath.Join(dist, "custom-elements.json")
	raw, err := os.ReadFile(path)
	if err != nil {
		return apiReference{}, fmt.Errorf("read API reference (run npm run build): %w", err)
	}
	var m cemManifest
	if err := json.Unmarshal(raw, &m); err != nil {
		return apiReference{}, fmt.Errorf("parse %s: %w", path, err)
	}
	var ref apiReference
	for _, mod := range m.Modules {
		for _, d := range mod.Declarations {
			switch {
			case d.CustomElement:
				ref.addElement(d)
			case strings.HasPrefix(d.Name, "vanilia."):
				if d.Kind == "function" {
					ref.Functions = append(ref.Functions, methodRow("", d.cemMember))
				} else {
					ref.Values = append(ref.Values, refRow{ID: d.Name, Guide: javascriptGuides[d.Name], Name: d.Name, Type: typeText(d.Type), Description: d.Description})
				}
			}
		}
	}
	if ref.Tag == "" {
		return apiReference{}, fmt.Errorf("%s has no custom element", path)
	}
	if ref.Types, err = loadTypeNames(filepath.Join(dist, "vanilia-editor.d.ts")); err != nil {
		return apiReference{}, err
	}
	return ref, nil
}

func (ref *apiReference) addElement(d cemDeclaration) {
	ref.Tag = d.TagName
	fields := map[string]cemMember{}
	for _, m := range d.Members {
		if m.Kind == "field" {
			fields[m.Name] = m
		}
	}
	for _, a := range d.Attributes {
		row := refRow{Name: a.Name, Guide: attributeGuides[a.Name], Property: a.FieldName, Type: typeText(a.Type), Default: a.Default, Description: a.Description}
		if f, ok := fields[a.FieldName]; ok {
			if row.Description == "" {
				row.Description = f.Description
			}
		}
		ref.Attributes = append(ref.Attributes, row)
	}
	for _, m := range d.Members {
		switch {
		case m.Kind == "field":
			ref.Properties = append(ref.Properties, refRow{
				ID: "prop-" + m.Name, Guide: javascriptGuides["prop-"+m.Name], Name: m.Name, Attribute: m.Attribute,
				Type: typeText(m.Type), SetterType: m.SetterType, Default: m.Default,
				Readonly: m.Readonly, Squire: m.Squire, Description: m.Description,
			})
		case m.Kind == "method":
			ref.Methods = append(ref.Methods, methodRow("method-", m))
		}
	}
	for _, e := range d.Events {
		ref.Events = append(ref.Events, refRow{Name: e.Name, Type: typeText(e.Type), Description: e.Description})
	}
	for _, p := range d.CSSProperties {
		ref.CSSProps = append(ref.CSSProps, refRow{Name: p.Name, Default: p.Default, Description: p.Description})
	}
	for _, p := range d.PluginAPIs {
		plugin := pluginReference{Name: p.Name}
		for _, member := range p.Members {
			plugin.Methods = append(plugin.Methods, methodRow("plugin-"+p.Name+"-", member))
		}
		ref.Plugins = append(ref.Plugins, plugin)
	}
}

func methodRow(prefix string, m cemMember) refRow {
	id := prefix + m.Name
	return refRow{
		ID: id, Guide: javascriptGuides[id], Name: signature(m.Name, m.Parameters, m.Return),
		Squire: m.Squire, Description: m.Description,
	}
}

func typeText(t *cemType) string {
	if t == nil {
		return ""
	}
	return t.Text
}

// signature renders `name(a: A, b?: B): R`.
func signature(name string, params []cemParam, ret *cemReturn) string {
	parts := make([]string, len(params))
	for i, p := range params {
		parts[i] = p.Name
		if p.Optional {
			parts[i] += "?"
		}
		if p.Type != nil {
			parts[i] += ": " + p.Type.Text
		}
	}
	s := name + "(" + strings.Join(parts, ", ") + ")"
	if ret != nil && ret.Type != nil {
		s += ": " + ret.Type.Text
	}
	return s
}

var (
	mdCode = regexp.MustCompile("`([^`]+)`")
	mdLink = regexp.MustCompile(`\[([^\]]+)\]\(([^)\s]+)\)`)
)

// siteURL is the docs' own address in manifest links, which point at the live site so
// they work in IDEs; on this site they become local links.
const siteURL = "https://vanilia.peterszarvas.hu"

// refMarkdown renders a manifest description: `code` and [text](url) links, the rest escaped.
func refMarkdown(basePath, text string) template.HTML {
	s := html.EscapeString(text)
	s = mdCode.ReplaceAllString(s, "<code>$1</code>")
	s = mdLink.ReplaceAllStringFunc(s, func(m string) string {
		parts := mdLink.FindStringSubmatch(m)
		label, href := parts[1], html.UnescapeString(parts[2])
		if rest, ok := strings.CutPrefix(href, siteURL); ok {
			return `<a href="` + html.EscapeString(basePath+rest) + `">` + label + `</a>`
		}
		return `<a href="` + html.EscapeString(href) + `" target="_blank" rel="noopener noreferrer">` + label + `</a>`
	})
	return template.HTML(s) // escaped above; only code and link tags are added
}

var wbrAfter = strings.NewReplacer(".", ".<wbr>", "(", "(<wbr>", ", ", ", <wbr>")

// refBreakable escapes a name or signature and lets it wrap after `.`, `(` and `, `.
func refBreakable(s string) template.HTML {
	return template.HTML(wbrAfter.Replace(html.EscapeString(s))) // escaped; only <wbr> is added
}

// referenceFuncs are the template functions for the reference pages.
var referenceFuncs = template.FuncMap{
	"api": func() apiReference { return reference },
	"md":  refMarkdown,
	"wbr": refBreakable,
	"entry": func(basePath, guide, name string) any {
		return struct{ BasePath, Guide, Name string }{basePath, guide, name}
	},
	"callables": func(basePath, label, column string, rows []refRow) any {
		return struct {
			BasePath, Label, Column string
			Rows                    []refRow
		}{basePath, label, column, rows}
	},
}
