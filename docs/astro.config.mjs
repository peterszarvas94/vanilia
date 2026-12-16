import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import starlight from "@astrojs/starlight";
import docs from "@peterszarvas94/docs";
import { visit } from "unist-util-visit";
import api from "./src/reference.json" with { type: "json" };

const mount = (process.env.BASE_PATH || "").trim().replace(/^\/+|\/+$/g, "");
const base = mount ? `/${mount}` : "";
const backend = `http://127.0.0.1:${process.env.API_PORT || 4352}`;

// Keep published fragments stable even when headings are renamed. Only
// rewrite Markdown links, never root-relative URLs in instructional code.
function vaniliaContent() {
  return (tree) => {
    visit(tree, (node) => {
      if (node.type === "heading") {
        const last = node.children.at(-1);
        const match = last?.value?.match(/ \[#([\w-]+)\]$/);
        if (match) {
          last.value = last.value.slice(0, -match[0].length);
          node.data = { hProperties: { id: match[1] } };
        }
      }
      if (node.type === "link" && /^\/[^/]/.test(node.url)) node.url = base + node.url;
      if (["code", "inlineCode", "text"].includes(node.type)) {
        node.value = node.value
          .replaceAll("vanilia-editor@VERSION", `vanilia-editor@${api.CDN}`)
          .replaceAll("CDN_VERSION", api.CDN)
          .replaceAll("PACKAGE_VERSION", api.Version);
      }
    });
  };
}

const pages = (directory) => ({ autogenerate: { directory } });
export default defineConfig({
  base: base || "/",
  devToolbar: { enabled: false },
  markdown: { processor: unified({ remarkPlugins: [vaniliaContent], smartypants: false }) },
  integrations: [
    starlight({
      title: "Vanilia",
      logo: { src: "./public/static/favicon.svg", alt: "" },
      favicon: "/static/favicon.svg",
      social: [
        { icon: "github", label: "GitHub", href: "https://github.com/peterszarvas94/vanilia" },
      ],
      plugins: [docs()],
      components: {
        SiteTitle: "@peterszarvas94/docs/StudioTitle.astro",
        Hero: "./src/components/EditorHero.astro",
      },
      // Preserve gofmt tabs in copied handler regions.
      expressiveCode: { tabWidth: 0, defaultProps: { wrap: true } },
      customCss: ["./src/brand.css"],
      head: [{ tag: "script", attrs: { type: "module", src: `${base}/static/site.js` } }],
      sidebar: [
        { label: "Guide", collapsed: true, items: [pages("guide")] },
        { label: "Reference", items: [pages("reference")] },
        {
          label: "Examples",
          items: [pages("examples"), { label: "Framework demos", items: [pages("demos")] }],
        },
      ],
    }),
  ],
  server: { host: "::", allowedHosts: process.env.DOCS_HOST ? [process.env.DOCS_HOST] : [] },
  vite: {
    optimizeDeps: { entries: ["src/pages/**/*.astro"] },
    server: {
      strictPort: true,
      fs: { allow: [".", "../cmd/server/integrations.go"] },
      // Astro strips the configured base before Vite proxies the request.
      proxy: {
        // Echo may reject Content-Length before Vite finishes streaming
        // the body, which otherwise turns its 413 into a proxy reset.
        "^/api/(format-html|datastar/save|htmx/save)(\\?|$)": {
          target: backend,
          bypass(req, res) {
            if (req.method === "POST" && Number(req.headers["content-length"]) > 256 * 1024) {
              res.writeHead(413, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ message: "Request Entity Too Large" }));
              return req.url;
            }
          },
        },
        "^/(api|uploads|dist|assets|static)/": backend,
        "^/(healthz|docs|reference|examples|demos?|docs/(element|exports|squire)|examples/(script-tag|datastar|htmx|alpine))/?(\\?|$)":
          backend,
      },
    },
  },
});
