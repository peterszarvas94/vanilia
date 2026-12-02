/**
 * Typed access to the `--ve-*` CSS custom properties. CSS stays the source of
 * truth: `setTheme()` / `unsetTheme()` only write or remove those properties.
 */

/** Theme tokens, camelCased: `accentContrast` is `--ve-accent-contrast`. */
export const THEME_TOKENS = Object.freeze([
  "accent",
  "accentContrast",
  "accentSoft",
  "accentRing",
  "accentBorder",
  "accentHover",
  "danger",
  "dangerSoft",
  "bg",
  "surfaceBg",
  "chromeBg",
  "popoverBg",
  "hoverBg",
  "codeBg",
  "shadow",
  "border",
  "borderStrong",
  "text",
  "textMuted",
  "radius",
  "radiusSm",
  "minHeight",
  "maxHeight",
  "paddingX",
  "paddingY",
  "fontSize",
  "lineHeight",
  "fontSans",
  "fontMono",
  "highlightBg",
  "highlightActiveBg",
  "highlightActiveText",
  "iconSize",
  "iconSizeSm",
  "iconStroke",
  "h1Size",
  "h2Size",
  "h3Size",
  "h1Weight",
  "h2Weight",
  "h3Weight",
  "blockGap",
  "listIndent",
  "itemGap",
  "linkColor",
] as const);

/** Name of a theme token. */
export type ThemeToken = (typeof THEME_TOKENS)[number];

/** Token values (any CSS value). Use `unsetTheme()` to remove tokens. */
export type ThemeTokens = Partial<Record<ThemeToken, string | number>>;

/** Color scheme for the `theme` attribute and `setColorScheme()`. */
export type ColorScheme = "light" | "dark" | "auto";

const TOKEN_SET = new Set<string>(THEME_TOKENS);

/** The CSS custom property of a token: `tokenVar("accentSoft")` is `"--ve-accent-soft"`. */
export function tokenVar(token: ThemeToken): string {
  return `--ve-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
}

/** Set token properties on an element's inline style. */
export function applyTokens(style: CSSStyleDeclaration, tokens: ThemeTokens): void {
  for (const [token, value] of Object.entries(tokens)) {
    if (!TOKEN_SET.has(token)) {
      console.warn(`[vanilia-editor] unknown theme token "${token}"`);
      continue;
    }
    if (value == null || value === "") {
      throw new TypeError(`Theme token "${token}" must be a value. Use unsetTheme() to reset.`);
    }
    style.setProperty(tokenVar(token as ThemeToken), String(value));
  }
}

/** Remove named token properties from an element's inline style, or all tokens when empty. */
export function removeTokens(style: CSSStyleDeclaration, tokens: readonly ThemeToken[]): void {
  const list = tokens.length ? tokens : THEME_TOKENS;
  for (const token of list) {
    if (!TOKEN_SET.has(token)) {
      console.warn(`[vanilia-editor] unknown theme token "${token}"`);
      continue;
    }
    style.removeProperty(tokenVar(token));
  }
}

/** Read currently set token properties from an inline style. */
export function readTokens(style: CSSStyleDeclaration): Partial<Record<ThemeToken, string>> {
  const out: Partial<Record<ThemeToken, string>> = {};
  for (const token of THEME_TOKENS) {
    const val = style.getPropertyValue(tokenVar(token)).trim();
    if (val) out[token] = val;
  }
  return out;
}

let globalRule: CSSStyleRule | null = null;

function ensureGlobalRule(): CSSStyleRule | null {
  if (typeof document === "undefined") return null;
  if (!globalRule) {
    const style = document.createElement("style");
    style.dataset.vaniliaTheme = "";
    style.textContent = ":root {}";
    document.head.append(style);
    globalRule = style.sheet!.cssRules[0] as CSSStyleRule;
  }
  return globalRule;
}

/**
 * Set tokens for every editor on the page. Writes one unlayered `:root` rule, so it
 * beats the built-in defaults but loses to per-editor CSS and `editor.setTheme()`.
 *
 *   setTheme({ accent: "#e11d48", radius: "8px" });
 */
export function setTheme(tokens: ThemeTokens): void {
  const rule = ensureGlobalRule();
  if (rule) applyTokens(rule.style, tokens);
}

/** Remove named global theme tokens, or all global tokens when called without names. */
export function unsetTheme(...tokens: ThemeToken[]): void {
  if (globalRule) removeTokens(globalRule.style, tokens);
}

/** Global theme tokens currently set with `setTheme()`. */
export function getTheme(): Partial<Record<ThemeToken, string>> {
  return globalRule ? readTokens(globalRule.style) : {};
}
