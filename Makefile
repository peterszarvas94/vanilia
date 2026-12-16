SHELL := /bin/bash
PORT ?= 4351
API_PORT ?= 4352
PREVIEW_PORT ?= 4353
DOCS_HOST ?= $(shell hostname)
export BASE_PATH

.PHONY: docs docs-prepare docs-build docs-preview docs-check

docs/node_modules/.package-lock.json: docs/package.json docs/package-lock.json $(wildcard docs/vendor/*.tgz)
	npm ci --prefix docs

docs-prepare: docs/node_modules/.package-lock.json
	@mkdir -p .bin
	go run ./cmd/reference > .bin/reference.json
	@cmp -s .bin/reference.json docs/src/reference.json || cp .bin/reference.json docs/src/reference.json
	rm -rf docs/public
	mkdir -p docs/public
	cp -R dist static assets docs/public/
	cp docs/node_modules/@peterszarvas94/docs/src/fonts/OFL.txt docs/public/static/OpenMono-LICENSE.txt

docs: docs-prepare
	go build -o .bin/api ./cmd/server
	@set -e; \
	BIND=:$(API_PORT) .bin/api & api=$$!; \
	trap 'kill $$api 2>/dev/null || true' EXIT; \
	DOCS_HOST=$(DOCS_HOST) API_PORT=$(API_PORT) npm --prefix docs run dev -- --ignore-lock --port $(PORT)

docs-check: docs-prepare
	npm --prefix docs run check

docs-build: docs-prepare
	BASE_PATH=/__vanilia_base__ npm --prefix docs run build
	rm -rf cmd/server/webdist
	cp -R docs/dist cmd/server/webdist
	CGO_ENABLED=0 go build -tags embedded -trimpath -ldflags "-s -w -X main.defaultBasePath=$(BASE_PATH)" -o .bin/vanilia ./cmd/server

docs-preview: docs-build
	BIND=:$(PREVIEW_PORT) .bin/vanilia
