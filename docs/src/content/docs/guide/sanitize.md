---
title: Sanitizing on the server
slug: docs/sanitize
sidebar:
  order: 25
---

## Browser and server [#why]

Rich imports use `Document.parseHTML()` with the browser’s defaults and an allowance for images.
Browsers without it load and paste plain text. Sanitize submissions on the server before storing or rendering them.

## Go with bluemonday [#go]

For Go, this is the
[bluemonday](https://github.com/microcosm-cc/bluemonday)
policy this site uses ([full source](https://github.com/peterszarvas94/vanilia/blob/master/cmd/server/utils.go)):

```go
p := bluemonday.NewPolicy()
p.AllowStandardURLs()
p.AllowRelativeURLs(true)
p.AllowElements("p", "div", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6",
  "blockquote", "pre", "code", "ul", "ol", "li",
  "b", "strong", "i", "em", "u", "s", "del", "sub", "sup", "mark", "span",
  "a", "img", "figure", "figcaption")
p.AllowAttrs("href", "title").OnElements("a")
p.AllowAttrs("src", "alt", "title").OnElements("img")
p.AllowAttrs("class").Matching(regexp.MustCompile(`^align-(left|center|right|justify)$`)).Globally()
// image size and alignment styles
p.AllowStyles("width", "max-width", "height").
  Matching(regexp.MustCompile(`^(auto|\d+(\.\d+)?(%|px))$`)).OnElements("img")
p.AllowStyles("display").Matching(regexp.MustCompile(`^(block|inline-block)$`)).OnElements("img")
p.AllowStyles("margin-left", "margin-right").Matching(regexp.MustCompile(`^(0(px)?|auto)$`)).OnElements("img")
p.AllowStyles("text-align").Matching(regexp.MustCompile(`^(left|center|right|justify)$`)).Globally()

clean := p.Sanitize(r.FormValue("body"))
```

## Other languages [#other-languages]

Use the Go example as a starting point for your server policy: the elements above, `href`/`title` on links,
`src`/`alt`/`title` on images, the `align-*` classes, and the image size and
alignment styles. For example [sanitize-html](https://github.com/apostrophecms/sanitize-html)
in Node, [nh3](https://github.com/messense/nh3) in Python or
[rails-html-sanitizer](https://github.com/rails/rails-html-sanitizer) in Ruby.
