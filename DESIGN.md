# Vanilia website

The versioned `@peterszarvas94/docs` preset owns the shared design. Use its Starlight navigation, theme selector, search, code blocks, tabs and examples. Update the preset dependency for shared changes.

- Keep the blue accent and editor settings in `docs/src/brand.css`. Use the preset's neutral surfaces, sans-serif headings and OpenMono labels. The favicon is `static/favicon.svg`.
- Use the default reading column for guides and the shared `EditorHero` for the homepage. Pass `wide` to `LiveExample` for stack demos.
- Keep the live editor flush with the preview. `static/site.css` styles the external demo controls, including those inside the classic-script frame.
- Check the homepage, navigation, tables, editor and live forms in both themes at desktop and mobile widths.
