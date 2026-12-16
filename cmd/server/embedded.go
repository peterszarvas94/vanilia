//go:build embedded

package main

import (
	"embed"
	"io/fs"
)

//go:embed all:webdist
var output embed.FS

func init() {
	site, _ = fs.Sub(output, "webdist")
}
