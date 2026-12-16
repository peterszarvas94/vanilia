package main

import (
	"encoding/json"
	"os"
	"regexp"
	"slices"
	"strings"
	"testing"
)

// The built manifest documents everything the element observes and the vanilia object holds.
func TestReferenceCoversSource(t *testing.T) {
	ref, err := loadReference("../../dist")
	if err != nil {
		t.Fatal(err)
	}
	src, err := os.ReadFile("../../src/vanilia-editor.ts")
	if err != nil {
		t.Fatal(err)
	}
	observed := regexp.MustCompile(`(?s)static observedAttributes = \[(.*?)\];`).FindSubmatch(src)
	if observed == nil {
		t.Fatal("observedAttributes not found in src/vanilia-editor.ts")
	}
	var attrs []string
	for _, r := range ref.Attributes {
		attrs = append(attrs, r.Name)
	}
	for _, m := range regexp.MustCompile(`"([\w-]+)"`).FindAllSubmatch(observed[1], -1) {
		if !slices.Contains(attrs, string(m[1])) {
			t.Errorf("attribute %q is observed but not in the reference", m[1])
		}
	}

	index, err := os.ReadFile("../../src/index.ts")
	if err != nil {
		t.Fatal(err)
	}
	object := regexp.MustCompile(`(?s)const vanilia = Object\.freeze\(\{(.*)\n\}\);`).FindSubmatch(index)
	if object == nil {
		t.Fatal("the vanilia object was not found in src/index.ts")
	}
	var members []string
	for _, r := range append(ref.Functions, ref.Values...) {
		members = append(members, strings.SplitN(strings.TrimPrefix(r.Name, "vanilia."), "(", 2)[0])
	}
	for _, m := range regexp.MustCompile(`(?m)^  (\w+)[,:]`).FindAllSubmatch(object[1], -1) {
		name := string(m[1])
		if name == "defaults" || name == "names" {
			continue // nested objects: their members are listed one by one
		}
		if !slices.Contains(members, name) {
			t.Errorf("vanilia.%s is not in the reference", name)
		}
	}
	if !slices.Contains(ref.Types, "VaniliaSetup") {
		t.Errorf("types = %v, want VaniliaSetup among them", ref.Types)
	}
}

func TestReferenceLinksMatchHomepage(t *testing.T) {
	raw, err := os.ReadFile("../../package.json")
	if err != nil {
		t.Fatal(err)
	}
	var pkg struct{ Homepage string }
	if err := json.Unmarshal(raw, &pkg); err != nil {
		t.Fatal(err)
	}
	if pkg.Homepage != siteURL {
		t.Errorf("package.json homepage = %q, want %q (the manifest links to it)", pkg.Homepage, siteURL)
	}
}

func TestRefMarkdown(t *testing.T) {
	for in, want := range map[string]string{
		"A `<template>` child.":                        "A <code>&lt;template&gt;</code> child.",
		"See [Toolbar](" + siteURL + "/docs/toolbar).": `See <a href="/base/docs/toolbar">Toolbar</a>.`,
		"[Squire](https://github.com/fastmail/Squire)": `<a href="https://github.com/fastmail/Squire" target="_blank" rel="noopener noreferrer">Squire</a>`,
		"<script>alert(1)</script>":                    "&lt;script&gt;alert(1)&lt;/script&gt;",
	} {
		if got := string(refMarkdown("/base", in)); got != want {
			t.Errorf("refMarkdown(%q) = %q, want %q", in, got, want)
		}
	}
}
