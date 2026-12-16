package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
)

// versionPlaceholder is what code snippets write instead of a version.
const versionPlaceholder = "vanilia-editor@VERSION"

var semverPattern = regexp.MustCompile(`^(\d+)\.(\d+)\.(\d+)$`)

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

// cdnVersion is the major.minor range the CDN links use, e.g. "0.3".
func cdnVersion(pkgVersion string) string {
	m := semverPattern.FindStringSubmatch(pkgVersion)
	if m == nil {
		return pkgVersion
	}
	return m[1] + "." + m[2]
}
