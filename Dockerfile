FROM golang:1.25-alpine AS reference
WORKDIR /src
COPY go.mod go.sum package.json ./
COPY cmd/reference/ cmd/reference/
COPY dist/ dist/
RUN go run ./cmd/reference > reference.json

FROM node:24-bookworm-slim AS web
WORKDIR /docs
COPY docs/package*.json ./
COPY docs/vendor/ vendor/
RUN npm ci
COPY docs/ ./
COPY cmd/server/integrations.go /cmd/server/integrations.go
COPY --from=reference /src/reference.json src/reference.json
COPY dist/ public/dist/
COPY static/ public/static/
COPY assets/ public/assets/
RUN cp node_modules/@peterszarvas94/docs/src/fonts/OFL.txt public/static/OpenMono-LICENSE.txt
RUN BASE_PATH=/__vanilia_base__ npm run build

FROM reference AS build
RUN go mod download
COPY cmd/server/ cmd/server/
COPY --from=web /docs/dist/ cmd/server/webdist/
ARG BASE_PATH
RUN CGO_ENABLED=0 go build -tags embedded -trimpath -ldflags="-s -w -X main.defaultBasePath=${BASE_PATH}" -o /out/app ./cmd/server

FROM alpine:3.22
RUN apk add --no-cache ca-certificates
WORKDIR /app
COPY --from=build /out/app ./app
USER 10001:10001
EXPOSE 3000
CMD ["./app"]
