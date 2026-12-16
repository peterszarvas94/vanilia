// Command reference exports the editor's public API for the docs build.
package main

import (
	"encoding/json"
	"log"
	"os"
)

func main() {
	version, err := readPackageVersion(".")
	if err != nil {
		log.Fatal(err)
	}
	ref, err := loadReference("dist")
	if err != nil {
		log.Fatal(err)
	}
	groups := [][]refRow{ref.Attributes, ref.Properties, ref.Methods, ref.Events, ref.CSSProps, ref.Functions, ref.Values}
	for _, plugin := range ref.Plugins {
		groups = append(groups, plugin.Methods)
	}
	for _, rows := range groups {
		if len(rows) == 0 {
			log.Fatal("empty API section; rebuild dist")
		}
		for i, row := range rows {
			if row.Description == "" {
				log.Fatalf("missing description for %s", row.ID)
			}
			rows[i].Description = refMarkdown("", row.Description)
		}
	}
	if err := json.NewEncoder(os.Stdout).Encode(struct {
		apiReference
		Version, CDN string
	}{ref, version, cdnVersion(version)}); err != nil {
		log.Fatal(err)
	}
}
