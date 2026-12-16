# Docker & Coolify Deployment

```sh
docker build -t vanilia .
docker run --rm -p 127.0.0.1:3000:3000 vanilia
```

- The build generates reference data from the committed editor `dist/`, installs the private docs project with `npm ci`, builds Starlight and Pagefind, then embeds the complete site into the Echo executable. The runtime has no Node or checkout.
- Runs as non-root UID/GID `10001:10001` on port `3000` (`GET /healthz` for health checks).
- The live site at `https://vanilia.peterszarvas.hu` uses the root. For a subpath, use `docker build --build-arg BASE_PATH=/manual ...` or set `BASE_PATH` at runtime. The runtime value overrides the build default. The server accepts prefixed requests directly and unprefixed requests from a proxy that strips the prefix. Use URL-safe path segments (letters, digits, dot, underscore, tilde or hyphen).
- Uploaded images are stored in bounded memory and reset on container restart. The save demos sanitize the submitted HTML and return it without persisting it.
