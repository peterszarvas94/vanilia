package main

import (
	"os"
	"path/filepath"
	"regexp"
	"testing"
)

// A literal version like "vanilia-editor@0.3" (the placeholder is "@VERSION").
var hardcodedVersion = regexp.MustCompile(`vanilia-editor@\d`)

// Site sources never hard-code a version, so a bump can't leave one behind.
func TestSiteSourcesHaveNoHardcodedVersion(t *testing.T) {
	err := filepath.WalkDir("../../docs/src", func(path string, d os.DirEntry, err error) error {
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
	raw, err := os.ReadFile("../../README.md")
	if err != nil {
		t.Fatal(err)
	}
	links := regexp.MustCompile(`vanilia-editor@[\d.]+/`).FindAllString(string(raw), -1)
	if len(links) == 0 {
		t.Fatal("README.md has no CDN links")
	}
	for _, link := range links {
		if link != "vanilia-editor@"+cdnVersion(version)+"/" {
			t.Errorf("README.md links %s but package.json is %s: run npm run build", link, version)
		}
	}
}
