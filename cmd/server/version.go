package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

// The package version lives only in package.json. Pages never hard-code it:
// code snippets write "vanilia-editor@VERSION" (replaced with the CDN version,
// e.g. "vanilia-editor@0.3") and prose uses the cdnVersion and packageVersion
// template functions. README.md can't be templated, so `npm run build` rewrites
// its CDN links (scripts/sync-cdn-version.sh) and TestReadmeCDNVersion guards it.

// versionPlaceholder is what code snippets write instead of a version.
const versionPlaceholder = "vanilia-editor@VERSION"

var semverPattern = regexp.MustCompile(`^(\d+)\.(\d+)\.(\d+)$`)

// pkgVersion is package.json's version, set by mustLoadTemplates.
var pkgVersion string

// readPackageVersion reads the version from root/package.json.
func readPackageVersion(root string) (string, error) {
	raw, err := os.ReadFile(filepath.Join(root, "package.json"))
	if err != nil {
		return "", err
	}
	var pkg struct {
		Version string `json:"version"`
	}
	if err := json.Unmarshal(raw, &pkg); err != nil {
		return "", fmt.Errorf("package.json: %w", err)
	}
	if !semverPattern.MatchString(pkg.Version) {
		return "", fmt.Errorf("package.json: version %q is not major.minor.patch", pkg.Version)
	}
	return pkg.Version, nil
}

// packageVersion is the exact published version, e.g. "0.3.0".
func packageVersion() string { return pkgVersion }

// cdnVersion is the major.minor range the CDN links use, e.g. "0.3".
func cdnVersion() string {
	m := semverPattern.FindStringSubmatch(pkgVersion)
	if m == nil {
		return pkgVersion
	}
	return m[1] + "." + m[2]
}

// withVersion fills the version placeholder in a code snippet.
func withVersion(source string) string {
	return strings.ReplaceAll(source, versionPlaceholder, "vanilia-editor@"+cdnVersion())
}
