import sample from "./_demo-content.html?raw";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

// Expand only site-owned URLs, using the same source for preview and copy.
export function prepare(client: string) {
  if (!sample.trim()) throw new Error("Missing editor sample");
  return client
    .replace(/^( *)<!-- demo-content -->/m, (_, indent) =>
      sample
        .trim()
        .split("\n")
        .map((line) => indent + line)
        .join("\n"),
    )
    .replace(/(["'])\/(api|assets|docs|dist|static)\//g, `$1${base}/$2/`);
}

export const draft = prepare(sample);
