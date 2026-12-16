/*! Vanilia
MIT License

Copyright (c) 2026 Peter Szarvas

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
/*! Squire
The MIT License (MIT)

Copyright © 2011–2023 by Neil Jenkins

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to
deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or
sell copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
IN THE SOFTWARE.

*/
/*! Lucide
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
var Vanilia = (function() {
	const always = () => true;
	var TreeIterator = class {
		root;
		currentNode;
		nodeType;
		filter;
		constructor(root, nodeType, filter) {
			this.root = root;
			this.currentNode = root;
			this.nodeType = nodeType;
			this.filter = filter || always;
		}
		isAcceptableNode(node) {
			const nodeType = node.nodeType;
			return !!((nodeType === Node.ELEMENT_NODE ? 1 : nodeType === Node.TEXT_NODE ? 4 : 0) & this.nodeType) && this.filter(node);
		}
		nextNode() {
			const root = this.root;
			let current = this.currentNode;
			let node;
			while (true) {
				node = current.firstChild;
				while (!node && current) {
					if (current === root) break;
					node = current.nextSibling;
					if (!node) current = current.parentNode;
				}
				if (!node) return null;
				if (this.isAcceptableNode(node)) {
					this.currentNode = node;
					return node;
				}
				current = node;
			}
		}
		previousNode() {
			const root = this.root;
			let current = this.currentNode;
			let node;
			while (true) {
				if (current === root) return null;
				node = current.previousSibling;
				if (node) while (current = node.lastChild) node = current;
				else node = current.parentNode;
				if (!node) return null;
				if (this.isAcceptableNode(node)) {
					this.currentNode = node;
					return node;
				}
				current = node;
			}
		}
		previousPONode() {
			const root = this.root;
			let current = this.currentNode;
			let node;
			while (true) {
				node = current.lastChild;
				while (!node && current) {
					if (current === root) break;
					node = current.previousSibling;
					if (!node) current = current.parentNode;
				}
				if (!node) return null;
				if (this.isAcceptableNode(node)) {
					this.currentNode = node;
					return node;
				}
				current = node;
			}
		}
	};
	// src/engine/upstream/Constants.ts
	const ua = globalThis.navigator?.userAgent ?? "";
	const isMac = /Mac OS X/.test(ua);
	const isWin = /Windows NT/.test(ua);
	const isIOS = /iP(?:ad|hone|od)/.test(ua) || isMac && !!navigator.maxTouchPoints;
	/Android/.test(ua);
	/Gecko\//.test(ua);
	const isWebKit = /WebKit\//.test(ua);
	const ctrlKey = isMac || isIOS ? "Meta-" : "Ctrl-";
	const cantFocusEmptyTextNodes = isWebKit;
	const supportsInputEvents = typeof document !== "undefined" && "onbeforeinput" in document && "inputType" in new InputEvent("input");
	const notWS = /[^ \t\r\n\u200B]/;
	// src/engine/upstream/node/Category.ts
	const inlineNodeNames = /^(?:#text|A(?:BBR|CRONYM)?|B(?:R|D[IO])?|C(?:ITE|ODE)|D(?:ATA|EL|FN)|EM|FONT|HR|I(?:FRAME|MG|NPUT|NS)?|KBD|Q|R(?:P|T|UBY)|S(?:AMP|MALL|PAN|TR(?:IKE|ONG)|U[BP])?|TIME|U|VAR|WBR)$/;
	const leafNodeNames = /* @__PURE__ */ new Set([
		"BR",
		"HR",
		"IFRAME",
		"IMG",
		"INPUT"
	]);
	const UNKNOWN = 0;
	const INLINE = 1;
	const BLOCK = 2;
	const CONTAINER = 3;
	let cache = /* @__PURE__ */ new WeakMap();
	const resetNodeCategoryCache = () => {
		cache = /* @__PURE__ */ new WeakMap();
	};
	const isLeaf = (node) => {
		return leafNodeNames.has(node.nodeName);
	};
	const getNodeCategory = (node) => {
		switch (node.nodeType) {
			case 8:
			case 3: return INLINE;
			case 1:
			case 11:
				if (cache.has(node)) return cache.get(node);
				break;
			default: return UNKNOWN;
		}
		let nodeCategory;
		if (!Array.from(node.childNodes).every(isInline)) nodeCategory = CONTAINER;
		else if (inlineNodeNames.test(node.nodeName)) nodeCategory = INLINE;
		else nodeCategory = BLOCK;
		cache.set(node, nodeCategory);
		return nodeCategory;
	};
	const isInline = (node) => {
		return getNodeCategory(node) === INLINE;
	};
	const isBlock = (node) => {
		return getNodeCategory(node) === BLOCK;
	};
	const isContainer = (node) => {
		return getNodeCategory(node) === CONTAINER;
	};
	// src/engine/upstream/node/Node.ts
	const createElement = (tag, props, children) => {
		const el = document.createElement(tag);
		if (props instanceof Array) {
			children = props;
			props = null;
		}
		if (props) for (const attr in props) {
			const value = props[attr];
			if (value !== void 0) el.setAttribute(attr, value);
		}
		if (children) children.forEach((node) => el.appendChild(node));
		return el;
	};
	const areAlike = (node, node2) => {
		if (isLeaf(node)) return false;
		if (node.nodeType !== node2.nodeType || node.nodeName !== node2.nodeName) return false;
		if (node instanceof HTMLElement && node2 instanceof HTMLElement) return node.nodeName !== "A" && node.className === node2.className && node.style.cssText === node2.style.cssText;
		return true;
	};
	const hasTagAttributes = (node, tag, attributes) => {
		if (node.nodeName !== tag) return false;
		for (const attr in attributes) if (!("getAttribute" in node) || node.getAttribute(attr) !== attributes[attr]) return false;
		return true;
	};
	const getNearest = (node, root, tag, attributes) => {
		while (node && node !== root) {
			if (hasTagAttributes(node, tag, attributes)) return node;
			node = node.parentNode;
		}
		return null;
	};
	const getNodeBeforeOffset = (node, offset) => {
		let children = node.childNodes;
		while (offset && node instanceof Element) {
			node = children[offset - 1];
			children = node.childNodes;
			offset = children.length;
		}
		return node;
	};
	const getNodeAfterOffset = (node, offset) => {
		let returnNode = node;
		if (returnNode instanceof Element) {
			const children = returnNode.childNodes;
			if (offset < children.length) returnNode = children[offset];
			else {
				while (returnNode && !returnNode.nextSibling) returnNode = returnNode.parentNode;
				if (returnNode) returnNode = returnNode.nextSibling;
			}
		}
		return returnNode;
	};
	const getLength = (node) => {
		return node instanceof Element || node instanceof DocumentFragment ? node.childNodes.length : node instanceof CharacterData ? node.length : 0;
	};
	const empty = (node) => {
		const frag = document.createDocumentFragment();
		let child = node.firstChild;
		while (child) {
			frag.appendChild(child);
			child = node.firstChild;
		}
		return frag;
	};
	const detach = (node) => {
		const parent = node.parentNode;
		if (parent) parent.removeChild(node);
		return node;
	};
	const replaceWith = (node, node2) => {
		const parent = node.parentNode;
		if (parent) parent.replaceChild(node2, node);
	};
	// src/engine/upstream/node/Whitespace.ts
	const notWSTextNode = (node) => {
		return node instanceof Element ? node.nodeName === "BR" : notWS.test(node.data);
	};
	const isLineBreak = (br, isLBIfEmptyBlock) => {
		let block = br.parentNode;
		while (isInline(block)) block = block.parentNode;
		const walker = new TreeIterator(block, 5, notWSTextNode);
		walker.currentNode = br;
		return !!walker.nextNode() || isLBIfEmptyBlock && !walker.previousNode();
	};
	const removeZWS = (root, keepNode) => {
		const walker = new TreeIterator(root, 4);
		let textNode;
		let index;
		while (textNode = walker.nextNode()) while ((index = textNode.data.indexOf("​")) > -1 && (!keepNode || textNode.parentNode !== keepNode)) if (textNode.length === 1) {
			let node = textNode;
			let parent = node.parentNode;
			while (parent) {
				parent.removeChild(node);
				walker.currentNode = parent;
				if (!isInline(parent) || getLength(parent)) break;
				node = parent;
				parent = node.parentNode;
			}
			break;
		} else textNode.deleteData(index, 1);
	};
	// src/engine/upstream/range/Boundaries.ts
	const START_TO_START = 0;
	const START_TO_END = 1;
	const END_TO_END = 2;
	const END_TO_START = 3;
	const isNodeContainedInRange = (range, node, partial) => {
		const nodeRange = document.createRange();
		nodeRange.selectNode(node);
		if (partial) {
			const nodeEndBeforeStart = range.compareBoundaryPoints(END_TO_START, nodeRange) > -1;
			const nodeStartAfterEnd = range.compareBoundaryPoints(START_TO_END, nodeRange) < 1;
			return !nodeEndBeforeStart && !nodeStartAfterEnd;
		} else {
			const nodeStartAfterStart = range.compareBoundaryPoints(START_TO_START, nodeRange) < 1;
			const nodeEndBeforeEnd = range.compareBoundaryPoints(END_TO_END, nodeRange) > -1;
			return nodeStartAfterStart && nodeEndBeforeEnd;
		}
	};
	const canDescendInto = (node) => node instanceof Text || node.nodeType === 1 && !isLeaf(node);
	/**
	* Moves the range to an equivalent position with the start/end as deep in
	* the tree as possible.
	*/
	const moveRangeBoundariesDownTree = (range) => {
		let { startContainer, startOffset, endContainer, endOffset } = range;
		while (!(startContainer instanceof Text)) {
			let child = startContainer.childNodes[startOffset];
			if (!child || !canDescendInto(child)) {
				if (startOffset) {
					child = startContainer.childNodes[startOffset - 1];
					if (child instanceof Text) {
						let textChild = child;
						let prev;
						while (!textChild.length && (prev = textChild.previousSibling) && prev instanceof Text) {
							textChild.remove();
							textChild = prev;
						}
						startContainer = textChild;
						startOffset = textChild.data.length;
					}
				}
				break;
			}
			startContainer = child;
			startOffset = 0;
		}
		if (endOffset) while (!(endContainer instanceof Text)) {
			const child = endContainer.childNodes[endOffset - 1];
			if (!child || !canDescendInto(child)) {
				if (child && child.nodeName === "BR" && !isLineBreak(child, false)) {
					endOffset -= 1;
					continue;
				}
				break;
			}
			endContainer = child;
			endOffset = getLength(endContainer);
		}
		else while (!(endContainer instanceof Text)) {
			const child = endContainer.firstChild;
			if (!child || !canDescendInto(child)) break;
			endContainer = child;
		}
		range.setStart(startContainer, startOffset);
		range.setEnd(endContainer, endOffset);
	};
	const moveRangeBoundariesUpTree = (range, startMax, endMax, root) => {
		let startContainer = range.startContainer;
		let startOffset = range.startOffset;
		let endContainer = range.endContainer;
		let endOffset = range.endOffset;
		let parent;
		if (!startMax) startMax = range.commonAncestorContainer;
		if (!endMax) endMax = startMax;
		while (!startOffset && startContainer !== startMax && startContainer !== root) {
			parent = startContainer.parentNode;
			startOffset = Array.from(parent.childNodes).indexOf(startContainer);
			startContainer = parent;
		}
		while (true) {
			if (endContainer === endMax || endContainer === root) break;
			if (endContainer.nodeType !== 3 && endContainer.childNodes[endOffset] && endContainer.childNodes[endOffset].nodeName === "BR" && !isLineBreak(endContainer.childNodes[endOffset], false)) endOffset += 1;
			if (endOffset !== getLength(endContainer)) break;
			parent = endContainer.parentNode;
			endOffset = Array.from(parent.childNodes).indexOf(endContainer) + 1;
			endContainer = parent;
		}
		range.setStart(startContainer, startOffset);
		range.setEnd(endContainer, endOffset);
	};
	const moveRangeBoundaryOutOf = (range, tag, root) => {
		let parent = getNearest(range.endContainer, root, tag);
		if (parent && (parent = parent.parentNode)) {
			const clone = range.cloneRange();
			moveRangeBoundariesUpTree(clone, parent, parent, root);
			if (clone.endContainer === parent) {
				range.setStart(clone.endContainer, clone.endOffset);
				range.setEnd(clone.endContainer, clone.endOffset);
			}
		}
		return range;
	};
	// src/engine/upstream/node/MergeSplit.ts
	const fixCursor = (node) => {
		let fixer = null;
		if (node instanceof Text) return node;
		if (isInline(node)) {
			let child = node.firstChild;
			if (cantFocusEmptyTextNodes) while (child && child instanceof Text && !child.data) {
				node.removeChild(child);
				child = node.firstChild;
			}
			if (!child) {
				if (cantFocusEmptyTextNodes) fixer = document.createTextNode("​");
				else fixer = document.createTextNode("");
			}
		} else if ((node instanceof Element || node instanceof DocumentFragment) && !node.querySelector("BR") && !notWS.test(node.textContent || "")) {
			fixer = createElement("BR");
			let parent = node;
			let child;
			while ((child = parent.lastElementChild) && !isInline(child)) parent = child;
			node = parent;
			if (node instanceof HTMLElement && node.contentEditable === "true") {
				node = createElement("DIV");
				parent.appendChild(node);
			}
		}
		if (fixer) try {
			node.appendChild(fixer);
		} catch {}
		return node;
	};
	const fixContainer = (container, root) => {
		let wrapper = null;
		if (/^(?:TABLE|TBODY|TR|TH|TD|P)/.test(container.nodeName)) return container;
		Array.from(container.childNodes).forEach((child) => {
			const isBR = child.nodeName === "BR";
			if (!isBR && isInline(child)) {
				if (!wrapper) wrapper = createElement("DIV");
				wrapper.appendChild(child);
			} else if (isBR || wrapper) {
				if (!wrapper) wrapper = createElement("DIV");
				fixCursor(wrapper);
				if (isBR) container.replaceChild(wrapper, child);
				else container.insertBefore(wrapper, child);
				wrapper = null;
			}
			if (isContainer(child)) fixContainer(child, root);
		});
		if (wrapper) container.appendChild(fixCursor(wrapper));
		return container;
	};
	const split = (node, offset, stopNode, root) => {
		if (!stopNode.contains(node)) throw new Error("split: stopNode does not contain node");
		if (node instanceof Text && node !== stopNode) {
			if (typeof offset !== "number") throw new Error("Offset must be a number to split text node!");
			if (!node.parentNode) throw new Error("Cannot split text node with no parent!");
			return split(node.parentNode, node.splitText(offset), stopNode, root);
		}
		let nodeAfterSplit = typeof offset === "number" ? offset < node.childNodes.length ? node.childNodes[offset] : null : offset;
		const parent = node.parentNode;
		if (!parent || node === stopNode || !(node instanceof Element)) return nodeAfterSplit;
		const clone = node.cloneNode(false);
		while (nodeAfterSplit) {
			const next = nodeAfterSplit.nextSibling;
			clone.appendChild(nodeAfterSplit);
			nodeAfterSplit = next;
		}
		if (node instanceof HTMLOListElement && getNearest(node, root, "BLOCKQUOTE")) clone.start = (+node.start || 1) + node.childNodes.length - 1;
		fixCursor(node);
		fixCursor(clone);
		parent.insertBefore(clone, node.nextSibling);
		return split(parent, clone, stopNode, root);
	};
	const _mergeInlines = (node, fakeRange) => {
		const children = node.childNodes;
		let l = children.length;
		const frags = [];
		while (l--) {
			const child = children[l];
			const prev = l ? children[l - 1] : null;
			if (prev && isInline(child) && areAlike(child, prev)) {
				if (fakeRange.startContainer === child) {
					fakeRange.startContainer = prev;
					fakeRange.startOffset += getLength(prev);
				}
				if (fakeRange.endContainer === child) {
					fakeRange.endContainer = prev;
					fakeRange.endOffset += getLength(prev);
				}
				if (fakeRange.startContainer === node) {
					if (fakeRange.startOffset > l) fakeRange.startOffset -= 1;
					else if (fakeRange.startOffset === l) {
						fakeRange.startContainer = prev;
						fakeRange.startOffset = getLength(prev);
					}
				}
				if (fakeRange.endContainer === node) {
					if (fakeRange.endOffset > l) fakeRange.endOffset -= 1;
					else if (fakeRange.endOffset === l) {
						fakeRange.endContainer = prev;
						fakeRange.endOffset = getLength(prev);
					}
				}
				detach(child);
				if (child instanceof Text) prev.appendData(child.data);
				else frags.push(empty(child));
			} else if (child instanceof Element) {
				let frag;
				while (frag = frags.pop()) child.appendChild(frag);
				_mergeInlines(child, fakeRange);
			}
		}
	};
	const mergeInlines = (node, range) => {
		const element = node instanceof Text ? node.parentNode : node;
		if (element instanceof Element) {
			const fakeRange = {
				startContainer: range.startContainer,
				startOffset: range.startOffset,
				endContainer: range.endContainer,
				endOffset: range.endOffset
			};
			_mergeInlines(element, fakeRange);
			range.setStart(fakeRange.startContainer, fakeRange.startOffset);
			range.setEnd(fakeRange.endContainer, fakeRange.endOffset);
		}
	};
	const mergeWithBlock = (block, next, range, root) => {
		let container = next;
		let parent;
		let offset;
		while ((parent = container.parentNode) && parent !== root && parent instanceof Element && parent.childNodes.length === 1) container = parent;
		detach(container);
		offset = block.childNodes.length;
		const last = block.lastChild;
		if (last && last.nodeName === "BR") {
			block.removeChild(last);
			offset -= 1;
		}
		block.appendChild(empty(next));
		range.setStart(block, offset);
		range.collapse(true);
		mergeInlines(block, range);
	};
	const mergeContainers = (node, root) => {
		const prev = node.previousSibling;
		const first = node.firstChild;
		const isListItem = node.nodeName === "LI";
		if (isListItem && (!first || !/^[OU]L$/.test(first.nodeName))) return;
		if (prev && areAlike(prev, node)) {
			if (!isContainer(prev)) {
				if (isListItem) {
					const block = createElement("DIV");
					block.appendChild(empty(prev));
					prev.appendChild(block);
				} else return;
			}
			detach(node);
			const needsFix = !isContainer(node);
			prev.appendChild(empty(node));
			if (needsFix) fixContainer(prev, root);
			if (first) mergeContainers(first, root);
		} else if (isListItem) {
			const block = createElement("DIV");
			node.insertBefore(block, first);
			fixCursor(block);
		}
	};
	// src/engine/upstream/Clean.ts
	const styleToSemantic = {
		"font-weight": {
			regexp: /^bold|^700/i,
			replace() {
				return createElement("B");
			}
		},
		"font-style": {
			regexp: /^italic/i,
			replace() {
				return createElement("I");
			}
		},
		"font-family": {
			regexp: notWS,
			replace(classNames, family) {
				const span = createElement("SPAN", { class: classNames.fontFamily });
				span.style.fontFamily = family;
				return span;
			}
		},
		"font-size": {
			regexp: notWS,
			replace(classNames, size) {
				const span = createElement("SPAN", { class: classNames.fontSize });
				span.style.fontSize = size;
				return span;
			}
		},
		"text-decoration": {
			regexp: /^underline/i,
			replace() {
				return createElement("U");
			}
		}
	};
	const replaceStyles = (node, _, config) => {
		const style = node.style;
		let newTreeBottom;
		let newTreeTop;
		for (const attr in styleToSemantic) {
			const converter = styleToSemantic[attr];
			const css = style.getPropertyValue(attr);
			if (css && converter.regexp.test(css)) {
				const el = converter.replace(config.classNames, css);
				if (el.nodeName === node.nodeName && el.className === node.className) continue;
				if (!newTreeTop) newTreeTop = el;
				if (newTreeBottom) newTreeBottom.appendChild(el);
				newTreeBottom = el;
				node.style.removeProperty(attr);
			}
		}
		if (newTreeTop && newTreeBottom) {
			newTreeBottom.appendChild(empty(node));
			if (node.style.cssText) node.appendChild(newTreeTop);
			else replaceWith(node, newTreeTop);
		}
		return newTreeBottom || node;
	};
	const replaceWithTag = (tag) => {
		return (node, parent) => {
			const el = createElement(tag);
			const attributes = node.attributes;
			for (let i = 0, l = attributes.length; i < l; i += 1) {
				const attribute = attributes[i];
				el.setAttribute(attribute.name, attribute.value);
			}
			parent.replaceChild(el, node);
			el.appendChild(empty(node));
			return el;
		};
	};
	const fontSizes = {
		"1": "10",
		"2": "13",
		"3": "16",
		"4": "18",
		"5": "24",
		"6": "32",
		"7": "48"
	};
	const stylesRewriters = {
		STRONG: replaceWithTag("B"),
		EM: replaceWithTag("I"),
		INS: replaceWithTag("U"),
		STRIKE: replaceWithTag("S"),
		SPAN: replaceStyles,
		FONT: (node, parent, config) => {
			const font = node;
			const face = font.face;
			const size = font.size;
			let color = font.color;
			const classNames = config.classNames;
			let fontSpan;
			let sizeSpan;
			let colorSpan;
			let newTreeBottom;
			let newTreeTop;
			if (face) {
				fontSpan = createElement("SPAN", { class: classNames.fontFamily });
				fontSpan.style.fontFamily = face;
				newTreeTop = fontSpan;
				newTreeBottom = fontSpan;
			}
			if (size) {
				sizeSpan = createElement("SPAN", { class: classNames.fontSize });
				sizeSpan.style.fontSize = fontSizes[size] + "px";
				if (!newTreeTop) newTreeTop = sizeSpan;
				if (newTreeBottom) newTreeBottom.appendChild(sizeSpan);
				newTreeBottom = sizeSpan;
			}
			if (color && /^#?([\dA-F]{3}){1,2}$/i.test(color)) {
				if (color.charAt(0) !== "#") color = "#" + color;
				colorSpan = createElement("SPAN", { class: classNames.color });
				colorSpan.style.color = color;
				if (!newTreeTop) newTreeTop = colorSpan;
				if (newTreeBottom) newTreeBottom.appendChild(colorSpan);
				newTreeBottom = colorSpan;
			}
			if (!newTreeTop || !newTreeBottom) newTreeTop = newTreeBottom = createElement("SPAN");
			parent.replaceChild(newTreeTop, font);
			newTreeBottom.appendChild(empty(font));
			return newTreeBottom;
		},
		TT: (node, parent, config) => {
			const el = createElement("SPAN", {
				class: config.classNames.fontFamily,
				style: "font-family:menlo,consolas,\"courier new\",monospace"
			});
			parent.replaceChild(el, node);
			el.appendChild(empty(node));
			return el;
		}
	};
	const allowedBlock = /^(?:A(?:DDRESS|RTICLE|SIDE|UDIO)?|BLOCKQUOTE|CAPTION|D(?:[DLT]|IV)|F(?:IGURE|IGCAPTION|OOTER)|H[1-6]|HEADER|L(?:ABEL|EGEND|I)|O(?:L|UTPUT)|P(?:RE)?|SECTION|T(?:ABLE|BODY|D|FOOT|H|HEAD|R)|COL(?:GROUP)?|UL)$/;
	const blacklist = /^(?:HEAD|META|STYLE)$/;
	const hasInlineContent = (walker, start, forwards, cache) => {
		const visited = [];
		let result = false;
		let cacheable = true;
		let node;
		walker.currentNode = start;
		while (node = forwards ? walker.nextNode() : walker.previousPONode()) {
			const cached = cache.get(node);
			if (cached !== void 0) {
				result = cached;
				break;
			}
			if (node.nodeName === "IMG" || node instanceof Text && notWS.test(node.data)) {
				result = true;
				break;
			}
			if (!isInline(node)) {
				cacheable = !forwards || allowedBlock.test(node.nodeName) && !stylesRewriters[node.nodeName];
				break;
			}
			visited.push(node);
		}
		if (cacheable) for (const visitedNode of visited) cache.set(visitedNode, result);
		return result;
	};
	const cleanTree = (node, config, preserveWS, wsCache = {
		before: /* @__PURE__ */ new WeakMap(),
		after: /* @__PURE__ */ new WeakMap()
	}) => {
		const children = node.childNodes;
		let nonInlineParent = node;
		while (isInline(nonInlineParent)) nonInlineParent = nonInlineParent.parentNode;
		const walker = new TreeIterator(nonInlineParent, 5);
		for (let i = 0, l = children.length; i < l; i += 1) {
			let child = children[i];
			const nodeName = child.nodeName;
			const rewriter = stylesRewriters[nodeName];
			if (child instanceof HTMLElement) {
				const childLength = child.childNodes.length;
				if (rewriter) child = rewriter(child, node, config);
				else if (blacklist.test(nodeName)) {
					node.removeChild(child);
					i -= 1;
					l -= 1;
					continue;
				} else if (!allowedBlock.test(nodeName) && !isInline(child)) {
					i -= 1;
					l += childLength - 1;
					node.replaceChild(empty(child), child);
					continue;
				}
				if (childLength) cleanTree(child, config, preserveWS || nodeName === "PRE", wsCache);
			} else {
				if (child instanceof Text) {
					let data = child.data;
					const startsWithWS = !notWS.test(data.charAt(0));
					const endsWithWS = !notWS.test(data.charAt(data.length - 1));
					if (preserveWS || !startsWithWS && !endsWithWS) continue;
					if (startsWithWS) data = data.replace(/^[ \t\r\n]+/g, hasInlineContent(walker, child, false, wsCache.before) ? " " : "");
					if (endsWithWS && data) data = data.replace(/[ \t\r\n]+$/g, hasInlineContent(walker, child, true, wsCache.after) ? " " : "");
					if (data) {
						child.data = data;
						continue;
					}
				}
				node.removeChild(child);
				i -= 1;
				l -= 1;
			}
		}
		return node;
	};
	const removeEmptyInlines = (node) => {
		const children = node.childNodes;
		let l = children.length;
		while (l--) {
			const child = children[l];
			if (child instanceof Element && !isLeaf(child)) {
				removeEmptyInlines(child);
				if (isInline(child) && !child.firstChild) node.removeChild(child);
			} else if (child instanceof Text && !child.data) node.removeChild(child);
		}
	};
	const cleanupBRs = (node, root, keepForBlankLine) => {
		const brs = node.querySelectorAll("BR");
		const brBreaksLine = [];
		let l = brs.length;
		for (let i = 0; i < l; i += 1) brBreaksLine[i] = isLineBreak(brs[i], keepForBlankLine);
		while (l--) {
			const br = brs[l];
			const parent = br.parentNode;
			if (!parent) continue;
			if (!brBreaksLine[l]) detach(br);
			else if (!isInline(parent)) fixContainer(parent, root);
		}
	};
	// src/engine/upstream/node/Block.ts
	const getBlockWalker = (node, root) => {
		const walker = new TreeIterator(root, 1, isBlock);
		walker.currentNode = node;
		return walker;
	};
	const getPreviousBlock = (node, root) => {
		const block = getBlockWalker(node, root).previousNode();
		return block !== root ? block : null;
	};
	const getNextBlock = (node, root) => {
		const block = getBlockWalker(node, root).nextNode();
		return block !== root ? block : null;
	};
	const isEmptyBlock = (block) => {
		return !block.textContent && !block.querySelector("IMG");
	};
	// src/engine/upstream/range/Block.ts
	const getStartBlockOfRange = (range, root) => {
		const container = range.startContainer;
		let block;
		if (isInline(container)) block = getPreviousBlock(container, root);
		else if (container !== root && container instanceof HTMLElement && isBlock(container)) block = container;
		else {
			const node = getNodeBeforeOffset(container, range.startOffset);
			block = getNextBlock(node, root);
		}
		return block && isNodeContainedInRange(range, block, true) ? block : null;
	};
	const getEndBlockOfRange = (range, root) => {
		const container = range.endContainer;
		let block;
		if (isInline(container)) block = getPreviousBlock(container, root);
		else if (container !== root && container instanceof HTMLElement && isBlock(container)) block = container;
		else {
			let node = getNodeAfterOffset(container, range.endOffset);
			if (!node || !root.contains(node)) {
				node = root;
				let child;
				while (child = node.lastChild) node = child;
			}
			block = getPreviousBlock(node, root);
		}
		return block && isNodeContainedInRange(range, block, true) ? block : null;
	};
	const isContent = (node) => {
		return node instanceof Text ? notWS.test(node.data) : node.nodeName === "IMG";
	};
	const rangeDoesStartAtBlockBoundary = (range, root) => {
		const startContainer = range.startContainer;
		const startOffset = range.startOffset;
		let nodeAfterCursor;
		if (startContainer instanceof Text) {
			const text = startContainer.data;
			for (let i = startOffset; i > 0; i -= 1) if (text.charAt(i - 1) !== "​") return false;
			nodeAfterCursor = startContainer;
		} else {
			nodeAfterCursor = getNodeAfterOffset(startContainer, startOffset);
			if (nodeAfterCursor && !root.contains(nodeAfterCursor)) nodeAfterCursor = null;
			if (!nodeAfterCursor) {
				nodeAfterCursor = getNodeBeforeOffset(startContainer, startOffset);
				if (nodeAfterCursor instanceof Text && nodeAfterCursor.length) return false;
			}
		}
		const block = getStartBlockOfRange(range, root);
		if (!block) return false;
		const contentWalker = new TreeIterator(block, 5, isContent);
		contentWalker.currentNode = nodeAfterCursor;
		return !contentWalker.previousNode();
	};
	const rangeDoesEndAtBlockBoundary = (range, root) => {
		const endContainer = range.endContainer;
		const endOffset = range.endOffset;
		let currentNode;
		if (endContainer instanceof Text) {
			const text = endContainer.data;
			const length = text.length;
			for (let i = endOffset; i < length; i += 1) if (text.charAt(i) !== "​") return false;
			currentNode = endContainer;
		} else currentNode = getNodeBeforeOffset(endContainer, endOffset);
		const block = getEndBlockOfRange(range, root);
		if (!block) return false;
		const contentWalker = new TreeIterator(block, 5, isContent);
		contentWalker.currentNode = currentNode;
		return !contentWalker.nextNode();
	};
	const expandRangeToBlockBoundaries = (range, root) => {
		const start = getStartBlockOfRange(range, root);
		const end = getEndBlockOfRange(range, root);
		let parent;
		if (start && end) {
			parent = start.parentNode;
			range.setStart(parent, Array.from(parent.childNodes).indexOf(start));
			parent = end.parentNode;
			range.setEnd(parent, Array.from(parent.childNodes).indexOf(end) + 1);
		}
	};
	// src/engine/upstream/range/InsertDelete.ts
	function createRange(startContainer, startOffset, endContainer, endOffset) {
		const range = document.createRange();
		range.setStart(startContainer, startOffset);
		if (endContainer && typeof endOffset === "number") range.setEnd(endContainer, endOffset);
		else range.setEnd(startContainer, startOffset);
		return range;
	}
	const insertNodeInRange = (range, node) => {
		let { startContainer, startOffset, endContainer, endOffset } = range;
		let children;
		if (startContainer instanceof Text) {
			const parent = startContainer.parentNode;
			children = parent.childNodes;
			if (startOffset === startContainer.length) {
				startOffset = Array.from(children).indexOf(startContainer) + 1;
				if (range.collapsed) {
					endContainer = parent;
					endOffset = startOffset;
				}
			} else {
				if (startOffset) {
					const afterSplit = startContainer.splitText(startOffset);
					if (endContainer === startContainer) {
						endOffset -= startOffset;
						endContainer = afterSplit;
					} else if (endContainer === parent) endOffset += 1;
					startContainer = afterSplit;
				}
				startOffset = Array.from(children).indexOf(startContainer);
			}
			startContainer = parent;
		} else children = startContainer.childNodes;
		const childCount = children.length;
		if (startOffset === childCount) startContainer.appendChild(node);
		else startContainer.insertBefore(node, children[startOffset]);
		if (startContainer === endContainer) endOffset += children.length - childCount;
		range.setStart(startContainer, startOffset);
		range.setEnd(endContainer, endOffset);
	};
	/**
	* Removes the contents of the range and returns it as a DocumentFragment.
	* The range at the end will be at the same position, with the edges just
	* before/after the split. If the start/end have the same parents, it will
	* be collapsed.
	*/
	const extractContentsOfRange = (range, common, root) => {
		const frag = document.createDocumentFragment();
		if (range.collapsed) return frag;
		if (!common) common = range.commonAncestorContainer;
		if (common instanceof Text) common = common.parentNode;
		const startContainer = range.startContainer;
		const startOffset = range.startOffset;
		let endContainer = split(range.endContainer, range.endOffset, common, root);
		let endOffset = 0;
		let node = split(startContainer, startOffset, common, root);
		while (node && node !== endContainer) {
			const next = node.nextSibling;
			frag.appendChild(node);
			node = next;
		}
		node = endContainer && endContainer.previousSibling;
		if (node && node instanceof Text && endContainer instanceof Text) {
			endOffset = node.length;
			node.appendData(endContainer.data);
			detach(endContainer);
			endContainer = node;
		}
		range.setStart(startContainer, startOffset);
		if (endContainer) range.setEnd(endContainer, endOffset);
		else range.setEnd(common, common.childNodes.length);
		fixCursor(common);
		return frag;
	};
	/**
	* Returns the next/prev node that's part of the same inline content.
	*/
	const getAdjacentInlineNode = (iterator, method, node) => {
		iterator.currentNode = node;
		let nextNode;
		while (nextNode = iterator[method]()) {
			if (nextNode instanceof Text || isLeaf(nextNode)) return nextNode;
			if (!isInline(nextNode)) return null;
		}
		return null;
	};
	const deleteContentsOfRange = (range, root) => {
		const startBlock = getStartBlockOfRange(range, root);
		let endBlock = getEndBlockOfRange(range, root);
		const needsMerge = startBlock !== endBlock;
		if (startBlock && endBlock) {
			moveRangeBoundariesDownTree(range);
			moveRangeBoundariesUpTree(range, startBlock, endBlock, root);
		}
		const frag = extractContentsOfRange(range, null, root);
		moveRangeBoundariesDownTree(range);
		if (needsMerge) {
			endBlock = getEndBlockOfRange(range, root);
			if (startBlock && endBlock && startBlock !== endBlock) mergeWithBlock(startBlock, endBlock, range, root);
		}
		if (startBlock) fixCursor(startBlock);
		const child = root.firstChild;
		if (!child || child.nodeName === "BR") {
			fixCursor(root);
			if (root.firstChild) range.selectNodeContents(root.firstChild);
		}
		range.collapse(true);
		const startContainer = range.startContainer;
		const startOffset = range.startOffset;
		const iterator = new TreeIterator(root, 5);
		let afterNode = startContainer;
		let afterOffset = startOffset;
		if (!(afterNode instanceof Text) || afterOffset === afterNode.data.length) {
			afterNode = getAdjacentInlineNode(iterator, "nextNode", afterNode);
			afterOffset = 0;
		}
		let beforeNode = startContainer;
		let beforeOffset = startOffset - 1;
		if (!(beforeNode instanceof Text) || beforeOffset === -1) {
			beforeNode = getAdjacentInlineNode(iterator, "previousPONode", afterNode || (startContainer instanceof Text ? startContainer : startContainer.childNodes[startOffset] || startContainer));
			if (beforeNode instanceof Text) beforeOffset = beforeNode.data.length;
		}
		let node = null;
		let offset = 0;
		if (afterNode instanceof Text && afterNode.data.charAt(afterOffset) === " " && rangeDoesStartAtBlockBoundary(range, root)) {
			node = afterNode;
			offset = afterOffset;
		} else if (beforeNode instanceof Text && beforeNode.data.charAt(beforeOffset) === " ") {
			if (afterNode instanceof Text && afterNode.data.charAt(afterOffset) === " " || rangeDoesEndAtBlockBoundary(range, root)) {
				node = beforeNode;
				offset = beforeOffset;
			}
		}
		if (node) node.replaceData(offset, 1, "\xA0");
		range.setStart(startContainer, startOffset);
		range.collapse(true);
		return frag;
	};
	const insertTreeFragmentIntoRange = (range, frag, root) => {
		const firstInFragIsInline = frag.firstChild && isInline(frag.firstChild);
		let node;
		fixContainer(frag, root);
		node = frag;
		while (node = getNextBlock(node, root)) fixCursor(node);
		if (!range.collapsed) deleteContentsOfRange(range, root);
		moveRangeBoundariesDownTree(range);
		range.collapse(false);
		let stopPoint = getNearest(range.endContainer, root, "BLOCKQUOTE") || root;
		let block = getStartBlockOfRange(range, root);
		let blockContentsAfterSplit = null;
		const firstBlockInFrag = getNextBlock(frag, frag);
		const replaceBlock = !firstInFragIsInline && !!block && isEmptyBlock(block);
		if (block && firstBlockInFrag && !replaceBlock && !getNearest(firstBlockInFrag, frag, "PRE") && !getNearest(firstBlockInFrag, frag, "TABLE")) {
			moveRangeBoundariesUpTree(range, block, block, root);
			range.collapse(true);
			let container = range.endContainer;
			let offset = range.endOffset;
			cleanupBRs(block, root, false);
			if (isInline(container)) {
				const nodeAfterSplit = split(container, offset, getPreviousBlock(container, root) || root, root);
				container = nodeAfterSplit.parentNode;
				offset = Array.from(container.childNodes).indexOf(nodeAfterSplit);
			}
			if (offset !== getLength(container)) {
				blockContentsAfterSplit = document.createDocumentFragment();
				while (node = container.childNodes[offset]) blockContentsAfterSplit.appendChild(node);
			}
			mergeWithBlock(container, firstBlockInFrag, range, root);
			if (container === root) range.setEnd(root, getLength(root));
			else {
				offset = Array.from(container.parentNode.childNodes).indexOf(container) + 1;
				container = container.parentNode;
				range.setEnd(container, offset);
			}
		}
		if (getLength(frag)) {
			if (replaceBlock && block) {
				range.setEndBefore(block);
				range.collapse(false);
				detach(block);
			}
			if (!stopPoint.contains(range.endContainer)) {
				if (!root.contains(range.endContainer)) {
					range.setEnd(root, getLength(root));
					range.collapse(false);
				}
				stopPoint = getNearest(range.endContainer, root, "BLOCKQUOTE") || root;
			}
			moveRangeBoundariesUpTree(range, stopPoint, stopPoint, root);
			let nodeAfterSplit = split(range.endContainer, range.endOffset, stopPoint, root);
			const nodeBeforeSplit = nodeAfterSplit ? nodeAfterSplit.previousSibling : stopPoint.lastChild;
			stopPoint.insertBefore(frag, nodeAfterSplit);
			if (nodeAfterSplit) range.setEndBefore(nodeAfterSplit);
			else range.setEnd(stopPoint, getLength(stopPoint));
			block = getEndBlockOfRange(range, root);
			moveRangeBoundariesDownTree(range);
			const container = range.endContainer;
			const offset = range.endOffset;
			if (nodeAfterSplit && isContainer(nodeAfterSplit)) mergeContainers(nodeAfterSplit, root);
			nodeAfterSplit = nodeBeforeSplit && nodeBeforeSplit.nextSibling;
			if (nodeAfterSplit && isContainer(nodeAfterSplit)) mergeContainers(nodeAfterSplit, root);
			range.setEnd(container, offset);
		}
		if (blockContentsAfterSplit && block) {
			const tempRange = range.cloneRange();
			fixCursor(blockContentsAfterSplit);
			mergeWithBlock(block, blockContentsAfterSplit, tempRange, root);
			range.setEnd(tempRange.endContainer, tempRange.endOffset);
		}
		moveRangeBoundariesDownTree(range);
	};
	// src/engine/upstream/range/Contents.ts
	const getTextContentsOfRange = (range) => {
		if (range.collapsed) return "";
		const startContainer = range.startContainer;
		const endContainer = range.endContainer;
		const walker = new TreeIterator(range.commonAncestorContainer, 5, (node) => {
			return isNodeContainedInRange(range, node, true);
		});
		walker.currentNode = startContainer;
		let node = startContainer;
		let textContent = "";
		let addedTextInBlock = false;
		let value;
		if (!(node instanceof Element) && !(node instanceof Text) || !walker.filter(node)) node = walker.nextNode();
		while (node) {
			if (node instanceof Text) {
				value = node.data;
				if (value && /\S/.test(value)) {
					if (node === endContainer) value = value.slice(0, range.endOffset);
					if (node === startContainer) value = value.slice(range.startOffset);
					textContent += value;
					addedTextInBlock = true;
				}
			} else if (node.nodeName === "BR" || addedTextInBlock && !isInline(node)) {
				textContent += "\n";
				addedTextInBlock = false;
			}
			node = walker.nextNode();
		}
		textContent = textContent.replace(/ /g, " ");
		return textContent;
	};
	// src/engine/upstream/Clipboard.ts
	const extractRange = (range, root, removeRangeFromDocument, toCleanHTML, toPlainText) => {
		let text = toPlainText ? "" : getTextContentsOfRange(range);
		const startBlock = getStartBlockOfRange(range, root);
		const endBlock = getEndBlockOfRange(range, root);
		let parent = range.commonAncestorContainer;
		let copyRoot = root;
		if (startBlock === endBlock && startBlock?.contains(parent)) copyRoot = startBlock;
		let contents;
		if (removeRangeFromDocument) {
			contents = deleteContentsOfRange(range, root);
			if (!parent.isConnected) parent = range.commonAncestorContainer;
		} else contents = range.cloneContents();
		while (parent && !(parent instanceof Element)) parent = parent.parentNode;
		while (parent && parent !== copyRoot) {
			const newContents = parent.cloneNode(false);
			newContents.appendChild(contents);
			contents = newContents;
			parent = parent.parentNode;
		}
		let html;
		if (contents.childNodes.length === 1 && contents.childNodes[0] instanceof Text) {
			text = contents.childNodes[0].data.replace(/ /g, " ");
			html = void 0;
		} else {
			const node = createElement("DIV");
			node.appendChild(contents);
			html = node.innerHTML;
			if (toCleanHTML) html = toCleanHTML(html);
		}
		if (toPlainText && html !== void 0) text = toPlainText(html);
		if (text === html) html = void 0;
		if (isWin) text = text.replace(/\r?\n/g, "\r\n");
		if (html) html = "<!-- squire -->" + html;
		return [text, html];
	};
	const extractRangeToClipboard = (event, range, root, removeRangeFromDocument, toCleanHTML, toPlainText, plainTextOnly) => {
		const clipboardData = event.clipboardData;
		if (!clipboardData) return false;
		let [text, html] = extractRange(range, root, removeRangeFromDocument, toCleanHTML, toPlainText);
		event.preventDefault();
		if (!plainTextOnly && html) clipboardData.setData("text/html", html);
		clipboardData.setData("text/plain", text);
		return true;
	};
	const _onCut = function(event) {
		const range = this.getSelection();
		const root = this._root;
		if (range.collapsed) {
			event.preventDefault();
			return;
		}
		this.saveUndoState(range);
		if (!extractRangeToClipboard(event, range, root, true, this._config.willCutCopy, this._config.toPlainText, false)) setTimeout(() => {
			try {
				this._ensureBottomLine();
			} catch (error) {
				this._config.didError(error);
			}
		}, 0);
		this.setSelection(range);
	};
	const _onCopy = function(event) {
		extractRangeToClipboard(event, this.getSelection(), this._root, false, this._config.willCutCopy, this._config.toPlainText, false);
	};
	const _monitorShiftKey = function(event) {
		this._isShiftDown = event.shiftKey;
	};
	const _onPaste = function(event) {
		event.preventDefault();
		const clipboardData = event.clipboardData;
		if (!clipboardData) return;
		const html = clipboardData.getData("text/html");
		const text = clipboardData.getData("text/plain") || clipboardData.getData("text/uri-list");
		if (Array.from(clipboardData.items).some((item) => item.kind === "file" && item.type.startsWith("image/")) && !text && !(html && clipboardData.types.includes("text/rtf"))) {
			this.fireEvent("pasteImage", { clipboardData });
			return;
		}
		const range = this.getSelection();
		const rich = this._config.supportsRichHTML && !this._isShiftDown && !getNearest(range.commonAncestorContainer, this._root, "PRE");
		if (html && (rich || !text)) this.insertHTML(html, true);
		else if (text) {
			if (rich && this._config.addLinks && !range.collapsed && notWS.test(range.toString())) {
				const match = this.linkRegExp.exec(text);
				if (match && match[0].length === text.length) {
					const href = match[1] ? /^(?:ht|f)tps?:/i.test(match[1]) ? match[1] : "http://" + match[1] : "mailto:" + match[0];
					this.makeLink(href);
					return;
				}
			}
			this.insertPlainText(text, true);
		}
	};
	const _onDragStart = function() {
		const range = this.getSelection();
		if (range && !range.collapsed && this._root.contains(range.commonAncestorContainer)) this._dragRange = range.cloneRange();
		else this._dragRange = null;
	};
	const _onDragEnd = function() {
		this._dragRange = null;
	};
	const getCaretRangeFromPoint = (x, y, root) => {
		const doc = root.ownerDocument;
		const tree = root.getRootNode();
		const position = doc.caretPositionFromPoint?.(x, y, tree instanceof ShadowRoot ? { shadowRoots: [tree] } : void 0);
		if (position && root.contains(position.offsetNode)) {
			const range = doc.createRange();
			range.setStart(position.offsetNode, position.offset);
			range.collapse(true);
			return range;
		}
		const range = doc.caretRangeFromPoint?.(x, y);
		if (!range || !root.contains(range.startContainer)) return null;
		range.collapse(true);
		return range;
	};
	const getDroppedUri = (data) => data.getData("text/uri-list").split(/\r?\n/).map((line) => line.trim()).find((line) => line && !line.startsWith("#")) || "";
	const pointIsWithinRange = (point, source) => {
		return point.compareBoundaryPoints(Range.START_TO_START, source) >= 0 && point.compareBoundaryPoints(Range.END_TO_END, source) <= 0;
	};
	const _onDrop = function(event) {
		event.preventDefault();
		const dataTransfer = event.dataTransfer;
		const dragRange = this._dragRange;
		this._dragRange = null;
		if (!dataTransfer) return;
		const rawHTML = dataTransfer.getData("text/html");
		const uri = getDroppedUri(dataTransfer);
		const plainText = dataTransfer.getData("text/plain") || uri;
		if (!rawHTML && !plainText) return;
		const root = this._root;
		const dropRange = getCaretRangeFromPoint(event.clientX, event.clientY, root);
		if (!dropRange) return;
		if (dragRange) {
			if (pointIsWithinRange(dropRange, dragRange)) return;
			const [text, html] = extractRange(dragRange, root, false, this._config.willCutCopy, this._config.toPlainText);
			const isMove = dataTransfer.dropEffect !== "copy";
			const target = {
				range: dropRange,
				beforeInsert: (range) => {
					this._recordUndoState(dragRange, this._isInUndoState);
					const bookmark = document.createComment("");
					range.insertNode(bookmark);
					this._getRangeAndRemoveBookmark(dragRange);
					if (isMove) deleteContentsOfRange(dragRange, root);
					bookmark.replaceWith(createElement("INPUT", {
						id: this.startSelectionId,
						type: "hidden"
					}), createElement("INPUT", {
						id: this.endSelectionId,
						type: "hidden"
					}));
					this._getRangeAndRemoveBookmark(range);
					resetNodeCategoryCache();
				}
			};
			if (html !== void 0) this.insertHTML(html, true, target);
			else this.insertPlainText(text, true, target);
			return;
		}
		this.saveUndoState(dropRange);
		this.setSelection(dropRange);
		if (rawHTML && (this._config.supportsRichHTML || !plainText)) {
			this.insertHTML(rawHTML, true);
			return;
		}
		if (this._config.addLinks && plainText) try {
			const url = new URL(uri || plainText.trim());
			if (url.protocol === "http:" || url.protocol === "https:") {
				this.makeLink(url.href, void 0, plainText.trim() || url.href);
				return;
			}
		} catch {}
		this.insertPlainText(plainText, true);
	};
	// src/engine/upstream/keyboard/Enter.ts
	const Enter = (self, event, range) => {
		event.preventDefault();
		self.splitBlock(event.shiftKey, range);
	};
	// src/engine/upstream/keyboard/KeyHelpers.ts
	const afterDelete = (self, range) => {
		try {
			if (!range) range = self.getSelection();
			let node = range.startContainer;
			if (node instanceof Text) node = node.parentNode;
			let parent = node;
			while (isInline(parent) && (!parent.textContent || parent.textContent === "​")) {
				node = parent;
				parent = node.parentNode;
			}
			if (node !== parent) {
				range.setStart(parent, Array.from(parent.childNodes).indexOf(node));
				range.collapse(true);
				parent.removeChild(node);
				if (!isBlock(parent)) parent = getPreviousBlock(parent, self._root) || self._root;
				fixCursor(parent);
				moveRangeBoundariesDownTree(range);
			}
			if (node === self._root && (node = node.firstChild) && node.nodeName === "BR") detach(node);
			self._ensureBottomLine();
			self.setSelection(range);
			self._updatePath(range, true);
		} catch (error) {
			self._config.didError(error);
		}
	};
	const detachUneditableNode = (node, root) => {
		let parent;
		while (parent = node.parentNode) {
			if (parent === root || parent.isContentEditable) break;
			node = parent;
		}
		detach(node);
	};
	const linkifyText = (self, textNode, offset) => {
		if (getNearest(textNode, self._root, "A")) return;
		const data = textNode.data || "";
		const searchFrom = Math.max(data.lastIndexOf(" ", offset - 1), data.lastIndexOf("\xA0", offset - 1)) + 1;
		const searchText = data.slice(searchFrom, offset);
		const match = self.linkRegExp.exec(searchText);
		if (match) {
			const selection = self.getSelection();
			self._docWasChanged();
			self._recordUndoState(selection);
			self._getRangeAndRemoveBookmark(selection);
			const index = searchFrom + match.index;
			const endIndex = index + match[0].length;
			const needsSelectionUpdate = selection.startContainer === textNode;
			const newSelectionOffset = selection.startOffset - endIndex;
			if (index) textNode = textNode.splitText(index);
			const defaultAttributes = self._config.tagAttributes.a;
			const link = createElement("A", Object.assign({ href: match[1] ? /^(?:ht|f)tps?:/i.test(match[1]) ? match[1] : "http://" + match[1] : "mailto:" + match[0] }, defaultAttributes));
			link.textContent = data.slice(index, endIndex);
			textNode.parentNode.insertBefore(link, textNode);
			textNode.data = data.slice(endIndex);
			if (needsSelectionUpdate) {
				selection.setStart(textNode, newSelectionOffset);
				selection.setEnd(textNode, newSelectionOffset);
			}
			self.setSelection(selection);
		}
	};
	// src/engine/upstream/keyboard/Backspace.ts
	const Backspace = (self, event, range) => {
		const root = self._root;
		self._removeZWS();
		self.saveUndoState(range);
		if (!range.collapsed) {
			event.preventDefault();
			deleteContentsOfRange(range, root);
			afterDelete(self, range);
		} else if (rangeDoesStartAtBlockBoundary(range, root)) {
			event.preventDefault();
			const startBlock = getStartBlockOfRange(range, root);
			if (!startBlock) return;
			let current = startBlock;
			fixContainer(current.parentNode, root);
			const previous = getPreviousBlock(current, root);
			if (previous) {
				if (!previous.isContentEditable) {
					detachUneditableNode(previous, root);
					return;
				}
				mergeWithBlock(previous, current, range, root);
				current = previous.parentNode;
				while (current !== root && !current.nextSibling) current = current.parentNode;
				if (current !== root && (current = current.nextSibling)) mergeContainers(current, root);
				self.setSelection(range);
			} else if (current) {
				if (getNearest(current, root, "UL") || getNearest(current, root, "OL")) {
					self.decreaseListLevel(range);
					return;
				} else if (getNearest(current, root, "BLOCKQUOTE")) {
					self.removeQuote(range);
					return;
				}
				self.setSelection(range);
				self._updatePath(range, true);
			}
		} else {
			moveRangeBoundariesDownTree(range);
			const text = range.startContainer;
			const offset = range.startOffset;
			const a = text.parentNode;
			if (text instanceof Text && a instanceof HTMLAnchorElement && offset && a.href.includes(text.data)) {
				text.deleteData(offset - 1, 1);
				self.setSelection(range);
				self.removeLink();
				event.preventDefault();
			} else {
				self.setSelection(range);
				setTimeout(() => {
					afterDelete(self);
				}, 0);
			}
		}
	};
	// src/engine/upstream/keyboard/Delete.ts
	const Delete = (self, event, range) => {
		const root = self._root;
		let current;
		let next;
		let originalRange;
		let cursorContainer;
		let cursorOffset;
		let nodeAfterCursor;
		self._removeZWS();
		self.saveUndoState(range);
		if (!range.collapsed) {
			event.preventDefault();
			deleteContentsOfRange(range, root);
			afterDelete(self, range);
		} else if (rangeDoesEndAtBlockBoundary(range, root)) {
			event.preventDefault();
			current = getStartBlockOfRange(range, root);
			if (!current) return;
			fixContainer(current.parentNode, root);
			next = getNextBlock(current, root);
			if (next) {
				if (!next.isContentEditable) {
					detachUneditableNode(next, root);
					return;
				}
				mergeWithBlock(current, next, range, root);
				next = current.parentNode;
				while (next !== root && !next.nextSibling) next = next.parentNode;
				if (next !== root && (next = next.nextSibling)) mergeContainers(next, root);
				self.setSelection(range);
				self._updatePath(range, true);
			}
		} else {
			originalRange = range.cloneRange();
			moveRangeBoundariesUpTree(range, root, root, root);
			cursorContainer = range.endContainer;
			cursorOffset = range.endOffset;
			if (cursorContainer instanceof Element) {
				nodeAfterCursor = cursorContainer.childNodes[cursorOffset];
				if (nodeAfterCursor && nodeAfterCursor.nodeName === "IMG") {
					event.preventDefault();
					detach(nodeAfterCursor);
					moveRangeBoundariesDownTree(range);
					afterDelete(self, range);
					return;
				}
			}
			self.setSelection(originalRange);
			setTimeout(() => {
				afterDelete(self);
			}, 0);
		}
	};
	// src/engine/upstream/keyboard/Tab.ts
	const Tab = (self, event, range) => {
		const root = self._root;
		self._removeZWS();
		if (range.collapsed && rangeDoesStartAtBlockBoundary(range, root)) {
			let node = getStartBlockOfRange(range, root);
			let parent;
			while (parent = node.parentNode) {
				if (parent.nodeName === "UL" || parent.nodeName === "OL") {
					event.preventDefault();
					self.increaseListLevel(range);
					break;
				}
				node = parent;
			}
		}
	};
	const ShiftTab = (self, event, range) => {
		const root = self._root;
		self._removeZWS();
		if (range.collapsed && rangeDoesStartAtBlockBoundary(range, root)) {
			const node = range.startContainer;
			if (getNearest(node, root, "UL") || getNearest(node, root, "OL")) {
				event.preventDefault();
				self.decreaseListLevel(range);
			}
		}
	};
	// src/engine/upstream/keyboard/Space.ts
	const Space = (self, event, range) => {
		let node;
		const root = self._root;
		self._recordUndoState(range);
		self._getRangeAndRemoveBookmark(range);
		if (!range.collapsed) {
			deleteContentsOfRange(range, root);
			self._ensureBottomLine();
			self.setSelection(range);
			self._updatePath(range, true);
		} else if (rangeDoesEndAtBlockBoundary(range, root)) {
			const block = getStartBlockOfRange(range, root);
			if (block && block.nodeName !== "PRE") {
				const text = block.textContent?.trimEnd().replace("​", "");
				if (text === "*" || text === "1.") {
					event.preventDefault();
					self.insertPlainText(" ", false);
					self._docWasChanged();
					self.saveUndoState(range);
					const walker = new TreeIterator(block, 4);
					let textNode;
					while (textNode = walker.nextNode()) detach(textNode);
					if (text === "*") self.makeUnorderedList();
					else self.makeOrderedList();
					return;
				}
			}
		}
		node = range.endContainer;
		if (range.endOffset === getLength(node)) do
			if (node.nodeName === "A") {
				range.setStartAfter(node);
				break;
			}
		while (!node.nextSibling && (node = node.parentNode) && node !== root);
		if (self._config.addLinks) {
			const linkRange = range.cloneRange();
			moveRangeBoundariesDownTree(linkRange);
			const textNode = linkRange.startContainer;
			const offset = linkRange.startOffset;
			setTimeout(() => {
				linkifyText(self, textNode, offset);
			}, 0);
		}
		self.setSelection(range);
	};
	// src/engine/upstream/keyboard/KeyHandlers.ts
	const _onKey = function(event) {
		if (event.defaultPrevented || event.isComposing) return;
		let key = event.key;
		let modifiers = "";
		const code = event.code;
		if (/^Digit\d$/.test(code)) key = code.slice(-1);
		if (key !== "Backspace" && key !== "Delete") {
			if (event.altKey) modifiers += "Alt-";
			if (event.ctrlKey) modifiers += "Ctrl-";
			if (event.metaKey) modifiers += "Meta-";
			if (event.shiftKey) modifiers += "Shift-";
		}
		if (isWin && event.shiftKey && key === "Delete") modifiers += "Shift-";
		key = modifiers + key;
		const range = this.getSelection();
		const handler = this._keyHandlers[key];
		if (handler) handler(this, event, range);
		else if (!range.collapsed && !event.ctrlKey && !event.metaKey && key.length === 1) {
			this.saveUndoState(range);
			deleteContentsOfRange(range, this._root);
			this._ensureBottomLine();
			this.setSelection(range);
			this._updatePath(range, true);
		}
	};
	const keyHandlers = {
		"Backspace": Backspace,
		"Delete": Delete,
		"Tab": Tab,
		"Shift-Tab": ShiftTab,
		" ": Space,
		"ArrowLeft"(self) {
			self._removeZWS();
		},
		"ArrowRight"(self, event, range) {
			self._removeZWS();
			const root = self.getRoot();
			if (rangeDoesEndAtBlockBoundary(range, root)) {
				moveRangeBoundariesDownTree(range);
				let node = range.endContainer;
				do
					if (node.nodeName === "CODE") {
						let next = node.nextSibling;
						if (!(next instanceof Text) || next.length === 0) {
							const textNode = document.createTextNode("\xA0");
							node.parentNode.insertBefore(textNode, next);
							next = textNode;
						}
						range.setStart(next, 1);
						self.setSelection(range);
						event.preventDefault();
						break;
					}
				while (!node.nextSibling && (node = node.parentNode) && node !== root);
			}
		}
	};
	if (!supportsInputEvents) {
		keyHandlers.Enter = Enter;
		keyHandlers["Shift-Enter"] = Enter;
	}
	if (!isMac && !isIOS) {
		keyHandlers.PageUp = (self) => {
			self.moveCursorToStart();
		};
		keyHandlers.PageDown = (self) => {
			self.moveCursorToEnd();
		};
	}
	const mapKeyToFormat = (tag, remove) => {
		remove = remove || null;
		return (self, event) => {
			event.preventDefault();
			const range = self.getSelection();
			if (self.hasFormat(tag, null, range)) self.changeFormat(null, { tag }, range);
			else self.changeFormat({ tag }, remove, range);
		};
	};
	keyHandlers[ctrlKey + "b"] = mapKeyToFormat("B");
	keyHandlers[ctrlKey + "i"] = mapKeyToFormat("I");
	keyHandlers[ctrlKey + "u"] = mapKeyToFormat("U");
	keyHandlers[ctrlKey + "Shift-7"] = mapKeyToFormat("S");
	keyHandlers[ctrlKey + "Shift-5"] = mapKeyToFormat("SUB", { tag: "SUP" });
	keyHandlers[ctrlKey + "Shift-6"] = mapKeyToFormat("SUP", { tag: "SUB" });
	keyHandlers[ctrlKey + "Shift-8"] = (self, event) => {
		event.preventDefault();
		const path = self.getPath();
		if (!/(?:^|>)UL/.test(path)) self.makeUnorderedList();
		else self.removeList();
	};
	keyHandlers[ctrlKey + "Shift-9"] = (self, event) => {
		event.preventDefault();
		const path = self.getPath();
		if (!/(?:^|>)OL/.test(path)) self.makeOrderedList();
		else self.removeList();
	};
	keyHandlers[ctrlKey + "["] = (self, event) => {
		event.preventDefault();
		const path = self.getPath();
		if (/(?:^|>)BLOCKQUOTE/.test(path) || !/(?:^|>)[OU]L/.test(path)) self.decreaseQuoteLevel();
		else self.decreaseListLevel();
	};
	keyHandlers[ctrlKey + "]"] = (self, event) => {
		event.preventDefault();
		const path = self.getPath();
		if (/(?:^|>)BLOCKQUOTE/.test(path) || !/(?:^|>)[OU]L/.test(path)) self.increaseQuoteLevel();
		else self.increaseListLevel();
	};
	keyHandlers[ctrlKey + "d"] = (self, event) => {
		event.preventDefault();
		self.toggleCode();
	};
	keyHandlers[ctrlKey + "z"] = (self, event) => {
		event.preventDefault();
		self.undo();
	};
	keyHandlers[ctrlKey + "y"] = keyHandlers[ctrlKey + "Shift-z"] = keyHandlers[ctrlKey + "Shift-Z"] = (self, event) => {
		event.preventDefault();
		self.redo();
	};
	// src/engine/upstream/Editor.ts
	var Squire = class {
		_root;
		_config;
		_isFocused;
		_lastSelection;
		_willRestoreSelection;
		_mayHaveZWS;
		_lastAnchorNode;
		_lastFocusNode;
		_lastPathRange;
		_path;
		_events;
		_undoIndex;
		_undoStack;
		_undoStackLength;
		_isInUndoState;
		_ignoreChange;
		_ignoreAllChanges;
		_isShiftDown;
		_keyHandlers;
		_dragRange;
		_mutation;
		constructor(root, config) {
			this._root = root;
			this._config = this._makeConfig(config);
			this._isFocused = false;
			this._lastSelection = createRange(root, 0);
			this._willRestoreSelection = false;
			this._mayHaveZWS = false;
			this._lastAnchorNode = null;
			this._lastFocusNode = null;
			this._lastPathRange = null;
			this._path = "";
			this._events = /* @__PURE__ */ new Map();
			this._undoIndex = -1;
			this._undoStack = [];
			this._undoStackLength = 0;
			this._isInUndoState = false;
			this._ignoreChange = false;
			this._ignoreAllChanges = false;
			this.addEventListener("selectionchange", this._updatePathOnEvent);
			this.addEventListener("blur", this._enableRestoreSelection);
			this.addEventListener("mousedown", this._disableRestoreSelection);
			this.addEventListener("touchstart", this._disableRestoreSelection);
			this.addEventListener("focus", this._restoreSelection);
			this.addEventListener("blur", this._removeZWS);
			this._isShiftDown = false;
			this.addEventListener("cut", _onCut);
			this.addEventListener("copy", _onCopy);
			this.addEventListener("paste", _onPaste);
			this._dragRange = null;
			this.addEventListener("dragstart", _onDragStart);
			this.addEventListener("dragend", _onDragEnd);
			this.addEventListener("drop", _onDrop);
			this.addEventListener("keydown", _monitorShiftKey);
			this.addEventListener("keyup", _monitorShiftKey);
			this.addEventListener("keydown", _onKey);
			this._keyHandlers = Object.create(keyHandlers);
			const mutation = new MutationObserver(() => this._docWasChanged());
			mutation.observe(root, {
				childList: true,
				attributes: true,
				characterData: true,
				subtree: true
			});
			this._mutation = mutation;
			root.setAttribute("contenteditable", "true");
			this.addEventListener("beforeinput", this._beforeInput);
			this.setHTML("");
		}
		destroy() {
			this._events.forEach((_, type) => {
				this.removeEventListener(type);
			});
			this._mutation.disconnect();
			this._undoIndex = -1;
			this._undoStack = [];
			this._undoStackLength = 0;
		}
		_makeConfig(userConfig) {
			return {
				blockTag: "P",
				blockAttributes: null,
				tagAttributes: {},
				classNames: {
					color: "color",
					fontFamily: "font",
					fontSize: "size",
					highlight: "highlight"
				},
				undo: {
					documentSizeThreshold: -1,
					undoLimit: -1
				},
				addLinks: false,
				willCutCopy: null,
				toPlainText: null,
				sanitizeToDOMFragment: userConfig.sanitizeToDOMFragment,
				supportsRichHTML: userConfig.supportsRichHTML,
				didError: (error) => console.log(error)
			};
		}
		setAutoLink(enabled) {
			this._config.addLinks = enabled;
		}
		setKeyHandler(key, fn) {
			this._keyHandlers[key] = fn && ((_editor, event, range) => fn(event, range));
			return this;
		}
		_beforeInput(event) {
			switch (event.inputType) {
				case "insertLineBreak":
					event.preventDefault();
					this.splitBlock(true);
					break;
				case "insertParagraph":
					event.preventDefault();
					this.splitBlock(false);
					break;
				case "insertOrderedList":
					event.preventDefault();
					this.makeOrderedList();
					break;
				case "insertUnoderedList":
					event.preventDefault();
					this.makeUnorderedList();
					break;
				case "historyUndo":
					event.preventDefault();
					this.undo();
					break;
				case "historyRedo":
					event.preventDefault();
					this.redo();
					break;
				case "formatBold":
					event.preventDefault();
					this.bold();
					break;
				case "formatItalic":
					event.preventDefault();
					this.italic();
					break;
				case "formatUnderline":
					event.preventDefault();
					this.underline();
					break;
				case "formatStrikeThrough":
					event.preventDefault();
					this.strikethrough();
					break;
				case "formatSuperscript":
					event.preventDefault();
					this.superscript();
					break;
				case "formatSubscript":
					event.preventDefault();
					this.subscript();
					break;
				case "formatJustifyFull":
				case "formatJustifyCenter":
				case "formatJustifyRight":
				case "formatJustifyLeft": {
					event.preventDefault();
					let alignment = event.inputType.slice(13).toLowerCase();
					if (alignment === "full") alignment = "justify";
					this.setTextAlignment(alignment);
					break;
				}
				case "formatRemove":
					event.preventDefault();
					this.removeAllFormatting();
					break;
				case "formatSetBlockTextDirection": {
					event.preventDefault();
					let dir = event.data;
					if (dir === "null") dir = null;
					this.setTextDirection(dir);
					break;
				}
				case "formatBackColor":
					event.preventDefault();
					this.setHighlightColor(event.data);
					break;
				case "formatFontColor":
					event.preventDefault();
					this.setTextColor(event.data);
					break;
				case "formatFontName":
					event.preventDefault();
					this.setFontFace(event.data);
			}
		}
		handleEvent(event) {
			this.fireEvent(event.type, event);
		}
		fireEvent(type, detail) {
			let handlers = this._events.get(type);
			if (/^(?:focus|blur)/.test(type)) {
				const isFocused = this._root === document.activeElement;
				if (type === "focus") {
					if (!isFocused || this._isFocused) return this;
					this._isFocused = true;
				} else {
					if (isFocused || !this._isFocused) return this;
					this._isFocused = false;
				}
			}
			if (handlers) {
				const event = detail instanceof Event ? detail : new CustomEvent(type, { detail });
				handlers = handlers.slice();
				for (const handler of handlers) try {
					if ("handleEvent" in handler) handler.handleEvent(event);
					else handler.call(this, event);
				} catch (error) {
					this._config.didError(error);
				}
			}
			return this;
		}
		/**
		* Subscribing to these events won't automatically add a listener to the
		* document node, since these events are fired in a custom manner by the
		* editor code.
		*/
		customEvents = /* @__PURE__ */ new Set([
			"pathChange",
			"select",
			"input",
			"pasteImage",
			"undoStateChange"
		]);
		addEventListener(type, fn) {
			let handlers = this._events.get(type);
			let target = this._root;
			if (!handlers) {
				handlers = [];
				this._events.set(type, handlers);
				if (!this.customEvents.has(type)) {
					if (type === "selectionchange") target = document;
					target.addEventListener(type, this, true);
				}
			}
			handlers.push(fn);
			return this;
		}
		removeEventListener(type, fn) {
			const handlers = this._events.get(type);
			let target = this._root;
			if (handlers) {
				if (fn) {
					let l = handlers.length;
					while (l--) if (handlers[l] === fn) handlers.splice(l, 1);
				} else handlers.length = 0;
				if (!handlers.length) {
					this._events.delete(type);
					if (!this.customEvents.has(type)) {
						if (type === "selectionchange") target = document;
						target.removeEventListener(type, this, true);
					}
				}
			}
			return this;
		}
		focus() {
			this._root.focus({ preventScroll: true });
			return this;
		}
		blur() {
			this._root.blur();
			return this;
		}
		_enableRestoreSelection() {
			this._willRestoreSelection = true;
		}
		_disableRestoreSelection() {
			this._willRestoreSelection = false;
		}
		_restoreSelection() {
			if (this._willRestoreSelection) this.setSelection(this._lastSelection);
		}
		_removeZWS() {
			if (!this._mayHaveZWS) return;
			removeZWS(this._root);
			this._mayHaveZWS = false;
		}
		startSelectionId = "squire-selection-start";
		endSelectionId = "squire-selection-end";
		_saveRangeToBookmark(range) {
			let startNode = createElement("INPUT", {
				id: this.startSelectionId,
				type: "hidden"
			});
			let endNode = createElement("INPUT", {
				id: this.endSelectionId,
				type: "hidden"
			});
			let temp;
			insertNodeInRange(range, startNode);
			range.collapse(false);
			insertNodeInRange(range, endNode);
			if (startNode.compareDocumentPosition(endNode) & Node.DOCUMENT_POSITION_PRECEDING) {
				startNode.id = this.endSelectionId;
				endNode.id = this.startSelectionId;
				temp = startNode;
				startNode = endNode;
				endNode = temp;
			}
			range.setStartAfter(startNode);
			range.setEndBefore(endNode);
		}
		_getRangeAndRemoveBookmark(range) {
			const root = this._root;
			const starts = root.querySelectorAll("#" + this.startSelectionId);
			const ends = root.querySelectorAll("#" + this.endSelectionId);
			const start = starts[0];
			const end = ends[0];
			if (start && end && !!(start.compareDocumentPosition(end) & Node.DOCUMENT_POSITION_FOLLOWING)) {
				let startContainer = start.parentNode;
				let endContainer = end.parentNode;
				const startOffset = Array.from(startContainer.childNodes).indexOf(start);
				let endOffset = Array.from(endContainer.childNodes).indexOf(end);
				if (startContainer === endContainer) endOffset -= 1;
				start.remove();
				end.remove();
				if (!range) range = document.createRange();
				range.setStart(startContainer, startOffset);
				range.setEnd(endContainer, endOffset);
				mergeInlines(startContainer, range);
				if (startContainer !== endContainer) mergeInlines(endContainer, range);
				if (range.collapsed) {
					startContainer = range.startContainer;
					if (startContainer instanceof Text) {
						endContainer = startContainer.childNodes[range.startOffset];
						if (!endContainer || !(endContainer instanceof Text)) endContainer = startContainer.childNodes[range.startOffset - 1];
						if (endContainer && endContainer instanceof Text) {
							range.setStart(endContainer, 0);
							range.collapse(true);
						}
					}
				}
			}
			for (let i = 0; i < starts.length; i += 1) starts[i].remove();
			for (let i = 0; i < ends.length; i += 1) ends[i].remove();
			return range || null;
		}
		getSelection() {
			const selection = window.getSelection();
			const root = this._root;
			let range = null;
			if (this._isFocused && selection && selection.rangeCount) {
				range = selection.getRangeAt(0).cloneRange();
				const startContainer = range.startContainer;
				const endContainer = range.endContainer;
				if (startContainer && isLeaf(startContainer)) range.setStartBefore(startContainer);
				if (endContainer && isLeaf(endContainer)) range.setEndBefore(endContainer);
			}
			if (range && root.contains(range.commonAncestorContainer)) this._lastSelection = range;
			else {
				range = this._lastSelection;
				if (!document.contains(range.commonAncestorContainer)) range = null;
			}
			if (!range) range = createRange(root.firstElementChild || root, 0);
			return range;
		}
		setSelection(range) {
			this._lastSelection = range;
			if (!this._isFocused) this._enableRestoreSelection();
			else {
				const selection = window.getSelection();
				if (selection) {
					if ("setBaseAndExtent" in Selection.prototype) selection.setBaseAndExtent(range.startContainer, range.startOffset, range.endContainer, range.endOffset);
					else {
						selection.removeAllRanges();
						selection.addRange(range);
					}
				}
			}
			return this;
		}
		_moveCursorTo(toStart) {
			const root = this._root;
			const range = createRange(root, toStart ? 0 : root.childNodes.length);
			moveRangeBoundariesDownTree(range);
			this.setSelection(range);
			return this;
		}
		moveCursorToStart() {
			return this._moveCursorTo(true);
		}
		moveCursorToEnd() {
			return this._moveCursorTo(false);
		}
		getPath() {
			return this._path;
		}
		_updatePathOnEvent() {
			if (this._isFocused) {
				const lastPathRange = this._lastPathRange;
				const selection = this.getSelection();
				if (!lastPathRange || !lastPathRange.commonAncestorContainer.isConnected || selection.compareBoundaryPoints(0, lastPathRange) !== 0 || selection.compareBoundaryPoints(2, lastPathRange) !== 0) this._updatePath(selection);
			}
		}
		_updatePath(range, force) {
			this._lastPathRange = range.cloneRange();
			const anchor = range.startContainer;
			const focus = range.endContainer;
			let newPath;
			if (force || anchor !== this._lastAnchorNode || focus !== this._lastFocusNode) {
				this._lastAnchorNode = anchor;
				this._lastFocusNode = focus;
				newPath = anchor && focus ? anchor === focus ? this._getPath(focus) : "(selection)" : "";
				if (this._path !== newPath || anchor !== focus) {
					this._path = newPath;
					this.fireEvent("pathChange", { path: newPath });
				}
			}
			this.fireEvent(range.collapsed ? "cursor" : "select", { range });
		}
		_getPath(node) {
			const root = this._root;
			const config = this._config;
			let path = "";
			if (node && node !== root) {
				const parent = node.parentNode;
				path = parent ? this._getPath(parent) : "";
				if (node instanceof HTMLElement) {
					const id = node.id;
					const classList = node.classList;
					const classNames = Array.from(classList).sort();
					const dir = node.dir;
					const styleNames = config.classNames;
					path += (path ? ">" : "") + node.nodeName;
					if (id) path += "#" + id;
					if (classNames.length) {
						path += ".";
						path += classNames.join(".");
					}
					if (dir) path += "[dir=" + dir + "]";
					if (classList.contains(styleNames.highlight)) path += "[backgroundColor=" + node.style.backgroundColor.replace(/ /g, "") + "]";
					if (classList.contains(styleNames.color)) path += "[color=" + node.style.color.replace(/ /g, "") + "]";
					if (classList.contains(styleNames.fontFamily)) path += "[fontFamily=" + node.style.fontFamily.replace(/ /g, "") + "]";
					if (classList.contains(styleNames.fontSize)) path += "[fontSize=" + node.style.fontSize + "]";
				}
			}
			return path;
		}
		modifyDocument(modificationFn) {
			const mutation = this._mutation;
			if (mutation) {
				if (mutation.takeRecords().length) this._docWasChanged();
				mutation.disconnect();
			}
			this._ignoreAllChanges = true;
			modificationFn();
			this._ignoreAllChanges = false;
			if (mutation) {
				mutation.observe(this._root, {
					childList: true,
					attributes: true,
					characterData: true,
					subtree: true
				});
				this._ignoreChange = false;
			}
			return this;
		}
		_docWasChanged() {
			resetNodeCategoryCache();
			this._mayHaveZWS = true;
			if (this._ignoreAllChanges) return;
			if (this._ignoreChange) {
				this._ignoreChange = false;
				return;
			}
			if (this._isInUndoState) {
				this._isInUndoState = false;
				this.fireEvent("undoStateChange", {
					canUndo: true,
					canRedo: false
				});
			}
			this.fireEvent("input");
		}
		/**
		* Leaves bookmark.
		*/
		_recordUndoState(range, replace) {
			const isInUndoState = this._isInUndoState;
			if (!isInUndoState || replace) {
				let undoIndex = this._undoIndex + 1;
				const undoStack = this._undoStack;
				const undoConfig = this._config.undo;
				const undoThreshold = undoConfig.documentSizeThreshold;
				const undoLimit = undoConfig.undoLimit;
				if (undoIndex < this._undoStackLength) undoStack.length = this._undoStackLength = undoIndex;
				if (range) this._saveRangeToBookmark(range);
				if (isInUndoState) return this;
				const html = this._getRawHTML();
				if (replace) undoIndex -= 1;
				if (undoThreshold > -1 && html.length * 2 > undoThreshold) {
					if (undoLimit > -1 && undoIndex > undoLimit) {
						undoStack.splice(0, undoIndex - undoLimit);
						undoIndex = undoLimit;
						this._undoStackLength = undoLimit;
					}
				}
				undoStack[undoIndex] = html;
				this._undoIndex = undoIndex;
				this._undoStackLength += 1;
				this._isInUndoState = true;
			}
			return this;
		}
		saveUndoState(range) {
			let rangeIsFromSelection = false;
			if (!range) {
				range = this.getSelection();
				rangeIsFromSelection = true;
			}
			this._recordUndoState(range, this._isInUndoState);
			this._getRangeAndRemoveBookmark(range);
			if (rangeIsFromSelection) this.setSelection(range);
			return this;
		}
		undo() {
			if (this._undoIndex !== 0 || !this._isInUndoState) {
				this._recordUndoState(this.getSelection(), false);
				this._undoIndex -= 1;
				this._setRawHTML(this._undoStack[this._undoIndex]);
				const range = this._getRangeAndRemoveBookmark();
				if (range) this.setSelection(range);
				this._isInUndoState = true;
				this.fireEvent("undoStateChange", {
					canUndo: this._undoIndex !== 0,
					canRedo: true
				});
				this.fireEvent("input");
			}
			return this.focus();
		}
		redo() {
			const undoIndex = this._undoIndex;
			const undoStackLength = this._undoStackLength;
			if (undoIndex + 1 < undoStackLength && this._isInUndoState) {
				this._undoIndex += 1;
				this._setRawHTML(this._undoStack[this._undoIndex]);
				const range = this._getRangeAndRemoveBookmark();
				if (range) this.setSelection(range);
				this.fireEvent("undoStateChange", {
					canUndo: true,
					canRedo: undoIndex + 2 < undoStackLength
				});
				this.fireEvent("input");
			}
			return this.focus();
		}
		getRoot() {
			return this._root;
		}
		_getRawHTML() {
			return this._root.innerHTML;
		}
		_setRawHTML(html) {
			const root = this._root;
			root.innerHTML = html;
			let node = root;
			const child = node.firstChild;
			if (!child || child.nodeName === "BR") {
				const block = this.createDefaultBlock();
				if (child) node.replaceChild(block, child);
				else node.appendChild(block);
			} else while (node = getNextBlock(node, root)) fixCursor(node);
			this._ignoreChange = true;
			return this;
		}
		getHTML(withBookmark) {
			let range;
			let html = "";
			this.modifyDocument(() => {
				if (withBookmark) {
					range = this.getSelection();
					this._saveRangeToBookmark(range);
				}
				const resizeContainer = this._root.querySelector(".squire-image-resize-container");
				if (resizeContainer) resizeContainer.remove();
				html = this._getRawHTML().replace(/\u200B/g, "");
				if (resizeContainer) this._root.appendChild(resizeContainer);
				if (withBookmark) this._getRangeAndRemoveBookmark(range);
			});
			return html;
		}
		setHTML(html) {
			const frag = this._config.sanitizeToDOMFragment(html);
			const root = this._root;
			cleanTree(frag, this._config);
			cleanupBRs(frag, root, false);
			fixContainer(frag, root);
			let node = frag;
			const child = node.firstChild;
			if (!child || child.nodeName === "BR") {
				const block = this.createDefaultBlock();
				if (child) node.replaceChild(block, child);
				else node.appendChild(block);
			} else while (node = getNextBlock(node, root)) fixCursor(node);
			this._ignoreChange = true;
			root.replaceChildren(frag);
			this._undoIndex = -1;
			this._undoStack.length = 0;
			this._undoStackLength = 0;
			this._isInUndoState = false;
			const range = this._getRangeAndRemoveBookmark() || createRange(root.firstElementChild || root, 0);
			this.saveUndoState(range);
			this.setSelection(range);
			this._updatePath(range, true);
			return this;
		}
		/**
		* Insert HTML at the cursor location. If the selection is not collapsed
		* insertTreeFragmentIntoRange will delete the selection so that it is
		* replaced by the html being inserted.
		*/
		insertHTML(html, isPaste, target) {
			const fragment = this._config.sanitizeToDOMFragment(html);
			if (!fragment.hasChildNodes()) return this;
			return this._insertFragment(fragment, isPaste, target, html);
		}
		_insertFragment(frag, isPaste, target, html) {
			const config = this._config;
			const range = target?.range ?? this.getSelection();
			if (!target) this.saveUndoState(range);
			try {
				const root = this._root;
				if (config.addLinks && (!isPaste || config.supportsRichHTML)) this.addDetectedLinks(frag, frag);
				cleanTree(frag, this._config);
				cleanupBRs(frag, root, false);
				removeEmptyInlines(frag);
				frag.normalize();
				let node = frag;
				while (node = getNextBlock(node, frag)) fixCursor(node);
				let doInsert = true;
				if (isPaste && html !== void 0 && config.supportsRichHTML) {
					const event = new CustomEvent("willPaste", {
						cancelable: true,
						detail: {
							html,
							fragment: frag
						}
					});
					this.fireEvent("willPaste", event);
					frag = event.detail.fragment;
					doInsert = !event.defaultPrevented;
				}
				if (target) {
					if (!doInsert || !frag.hasChildNodes()) return this;
					target.beforeInsert(range);
					this.saveUndoState(range);
				}
				if (doInsert) {
					insertTreeFragmentIntoRange(range, frag, root);
					range.collapse(false);
					moveRangeBoundaryOutOf(range, "A", root);
					this._ensureBottomLine();
				}
				this.setSelection(range);
				this._updatePath(range, true);
				if (isPaste) this.focus();
			} catch (error) {
				this._config.didError(error);
			}
			return this;
		}
		insertElement(el, range) {
			if (!range) range = this.getSelection();
			range.collapse(true);
			if (isInline(el)) {
				insertNodeInRange(range, el);
				range.setStartAfter(el);
			} else {
				const root = this._root;
				const startNode = getStartBlockOfRange(range, root);
				let splitNode = startNode || root;
				let nodeAfterSplit = null;
				while (splitNode !== root && !splitNode.nextSibling) splitNode = splitNode.parentNode;
				if (splitNode !== root) {
					const parent = splitNode.parentNode;
					nodeAfterSplit = split(parent, splitNode.nextSibling, root, root);
				}
				if (startNode && isEmptyBlock(startNode)) detach(startNode);
				root.insertBefore(el, nodeAfterSplit);
				const blankLine = this.createDefaultBlock();
				root.insertBefore(blankLine, nodeAfterSplit);
				range.setStart(blankLine, 0);
				range.setEnd(blankLine, 0);
				moveRangeBoundariesDownTree(range);
			}
			this.focus();
			this.setSelection(range);
			this._updatePath(range);
			return this;
		}
		insertImage(src, attributes) {
			const img = createElement("IMG", Object.assign({ src }, attributes));
			this.insertElement(img);
			return img;
		}
		insertPlainText(plainText, isPaste, target) {
			const range = target?.range ?? this.getSelection();
			if (range.collapsed && getNearest(range.startContainer, this._root, "PRE")) {
				let doInsert = true;
				if (isPaste) {
					const event = new CustomEvent("willPaste", {
						cancelable: true,
						detail: { text: plainText }
					});
					this.fireEvent("willPaste", event);
					plainText = event.detail.text;
					doInsert = !event.defaultPrevented;
				}
				if (target) {
					if (!doInsert || !plainText) return this;
					target.beforeInsert(range);
				}
				if (doInsert) {
					this.saveUndoState(range);
					const startContainer = range.startContainer;
					let offset = range.startOffset;
					let textNode;
					if (startContainer instanceof Text) textNode = startContainer;
					else {
						let nodeBeforeCursor = offset ? startContainer.childNodes[offset - 1] : null;
						if (nodeBeforeCursor instanceof Text) {
							textNode = nodeBeforeCursor;
							offset = textNode.length;
						} else {
							const text = document.createTextNode("");
							startContainer.insertBefore(text, startContainer.childNodes[offset]);
							textNode = text;
							offset = 0;
						}
					}
					textNode.insertData(offset, plainText);
					range.setStart(textNode, offset + plainText.length);
					range.collapse(true);
				}
				this.setSelection(range);
				return this;
			}
			const doc = this._root.ownerDocument;
			const fragment = doc.createDocumentFragment();
			const lines = plainText.split(/\r\n?|\n/);
			for (const [index, rawLine] of lines.entries()) {
				const line = rawLine.replace(/ (?=(?: |$))/g, "\xA0");
				if (!index) {
					if (line) fragment.append(line);
				} else fragment.appendChild(this.createDefaultBlock(line ? [doc.createTextNode(line)] : []));
			}
			return this._insertFragment(fragment, isPaste, target);
		}
		getSelectedText(range) {
			return getTextContentsOfRange(range || this.getSelection());
		}
		/**
		* Looks for matching tag and attributes, so won't work if <strong>
		* instead of <b> etc.
		*/
		hasFormat(tag, attributes, range) {
			tag = tag.toUpperCase();
			if (!attributes) attributes = {};
			if (!range) range = this.getSelection();
			if (!range.collapsed && range.startContainer instanceof Text && range.startOffset === range.startContainer.length && range.startContainer.nextSibling) range.setStartBefore(range.startContainer.nextSibling);
			if (!range.collapsed && range.endContainer instanceof Text && range.endOffset === 0 && range.endContainer.previousSibling) range.setEndAfter(range.endContainer.previousSibling);
			const root = this._root;
			const common = range.commonAncestorContainer;
			if (getNearest(common, root, tag, attributes)) return true;
			if (common instanceof Text) return false;
			const walker = new TreeIterator(common, 4, (node) => {
				return isNodeContainedInRange(range, node, true);
			});
			let seenNode = false;
			let node;
			while (node = walker.nextNode()) {
				if (!getNearest(node, root, tag, attributes)) return false;
				seenNode = true;
			}
			return seenNode;
		}
		changeFormat(add, remove, range, partial) {
			if (!range) range = this.getSelection();
			this.saveUndoState(range);
			if (remove) range = this._removeFormat(remove.tag.toUpperCase(), remove.attributes || {}, range, partial);
			if (add) range = this._addFormat(add.tag.toUpperCase(), add.attributes || {}, range);
			this.setSelection(range);
			this._updatePath(range, true);
			return this.focus();
		}
		_addFormat(tag, attributes, range) {
			const root = this._root;
			if (range.collapsed) {
				const el = fixCursor(createElement(tag, attributes));
				insertNodeInRange(range, el);
				const focusNode = el.firstChild || el;
				const focusOffset = focusNode instanceof Text ? focusNode.length : 0;
				range.setStart(focusNode, focusOffset);
				range.collapse(true);
				let block = el;
				while (isInline(block)) block = block.parentNode;
				removeZWS(block, el);
			} else {
				const walker = new TreeIterator(range.commonAncestorContainer, 5, (node) => {
					return (node instanceof Text || node.nodeName === "BR" || node.nodeName === "IMG") && isNodeContainedInRange(range, node, true);
				});
				let { startContainer, startOffset, endContainer, endOffset } = range;
				walker.currentNode = startContainer;
				if (!(startContainer instanceof Element) && !(startContainer instanceof Text) || !walker.filter(startContainer)) {
					const next = walker.nextNode();
					if (!next) return range;
					startContainer = next;
					startOffset = 0;
				}
				do {
					let node = walker.currentNode;
					if (!getNearest(node, root, tag, attributes)) {
						if (node === endContainer && node.length > endOffset) node.splitText(endOffset);
						if (node === startContainer && startOffset) {
							node = node.splitText(startOffset);
							if (endContainer === startContainer) {
								endContainer = node;
								endOffset -= startOffset;
							} else if (endContainer === startContainer.parentNode) endOffset += 1;
							startContainer = node;
							startOffset = 0;
						}
						const el = createElement(tag, attributes);
						replaceWith(node, el);
						el.appendChild(node);
					}
				} while (walker.nextNode());
				range = createRange(startContainer, startOffset, endContainer, endOffset);
			}
			return range;
		}
		_removeFormat(tag, attributes, range, partial) {
			this._saveRangeToBookmark(range);
			let fixer;
			if (range.collapsed) {
				if (cantFocusEmptyTextNodes) fixer = document.createTextNode("​");
				else fixer = document.createTextNode("");
				insertNodeInRange(range, fixer);
			}
			let root = range.commonAncestorContainer;
			while (isInline(root)) root = root.parentNode;
			const startContainer = range.startContainer;
			const startOffset = range.startOffset;
			const endContainer = range.endContainer;
			const endOffset = range.endOffset;
			const toWrap = [];
			const examineNode = (node, exemplar) => {
				if (isNodeContainedInRange(range, node, false)) return;
				let child;
				let next;
				if (!isNodeContainedInRange(range, node, true)) {
					if (!(node instanceof HTMLInputElement) && (!(node instanceof Text) || node.data)) toWrap.push([exemplar, node]);
					return;
				}
				if (node instanceof Text) {
					if (node === endContainer && endOffset !== node.length) toWrap.push([exemplar, node.splitText(endOffset)]);
					if (node === startContainer && startOffset) {
						node.splitText(startOffset);
						toWrap.push([exemplar, node]);
					}
				} else for (child = node.firstChild; child; child = next) {
					next = child.nextSibling;
					examineNode(child, exemplar);
				}
			};
			const formatTags = Array.from(root.getElementsByTagName(tag)).filter((el) => {
				return isNodeContainedInRange(range, el, true) && hasTagAttributes(el, tag, attributes);
			});
			if (!partial) formatTags.forEach((node) => {
				examineNode(node, node);
			});
			toWrap.forEach(([el, node]) => {
				el = el.cloneNode(false);
				replaceWith(node, el);
				el.appendChild(node);
			});
			formatTags.forEach((el) => {
				replaceWith(el, empty(el));
			});
			if (cantFocusEmptyTextNodes && fixer) {
				fixer = fixer.parentNode;
				let block = fixer;
				while (block && isInline(block)) block = block.parentNode;
				if (block) removeZWS(block, fixer);
			}
			this._getRangeAndRemoveBookmark(range);
			if (fixer) range.collapse(false);
			mergeInlines(root, range);
			return range;
		}
		bold() {
			return this.changeFormat({ tag: "B" });
		}
		removeBold() {
			return this.changeFormat(null, { tag: "B" });
		}
		italic() {
			return this.changeFormat({ tag: "I" });
		}
		removeItalic() {
			return this.changeFormat(null, { tag: "I" });
		}
		underline() {
			return this.changeFormat({ tag: "U" });
		}
		removeUnderline() {
			return this.changeFormat(null, { tag: "U" });
		}
		strikethrough() {
			return this.changeFormat({ tag: "S" });
		}
		removeStrikethrough() {
			return this.changeFormat(null, { tag: "S" });
		}
		subscript() {
			return this.changeFormat({ tag: "SUB" }, { tag: "SUP" });
		}
		removeSubscript() {
			return this.changeFormat(null, { tag: "SUB" });
		}
		superscript() {
			return this.changeFormat({ tag: "SUP" }, { tag: "SUB" });
		}
		removeSuperscript() {
			return this.changeFormat(null, { tag: "SUP" });
		}
		makeLink(url, attributes, text) {
			const range = this.getSelection();
			attributes = Object.assign({ href: url }, this._config.tagAttributes.a, attributes);
			if (range.collapsed && text) {
				const link = createElement("A", attributes);
				link.textContent = text;
				this.saveUndoState(range);
				return this.insertElement(link, range);
			}
			if (range.collapsed) {
				let protocolEnd = url.indexOf(":") + 1;
				if (protocolEnd) while (url[protocolEnd] === "/") protocolEnd += 1;
				insertNodeInRange(range, document.createTextNode(url.slice(protocolEnd)));
			}
			return this.changeFormat({
				tag: "A",
				attributes
			}, { tag: "A" }, range);
		}
		removeLink() {
			return this.changeFormat(null, { tag: "A" }, this.getSelection(), true);
		}
		linkRegExp = /\b(?:((?:(?:ht|f)tps?:\/\/|www\d{0,3}[.]|[a-z0-9][a-z0-9.\-]{0,252}[.][a-z]{2,}\/)(?:[^\s()<>]|\([^\s()<>]+\))+(?:[^\s?&`!()\[\]{};:'".,<>«»“”‘’]|\([^\s()<>]+\)))|([\w\-.%+]{1,64}@(?:[\w\-]+\.)+[a-z]{2,}\b(?:[?][^&?\s]+=[^\s?&`!()\[\]{};:'".,<>«»“”‘’]+(?:&[^&?\s]+=[^\s?&`!()\[\]{};:'".,<>«»“”‘’]+)*)?))/i;
		addDetectedLinks(searchInNode, root) {
			const walker = new TreeIterator(searchInNode, 4, (node) => !getNearest(node, root || this._root, "A"));
			const linkRegExp = this.linkRegExp;
			const defaultAttributes = this._config.tagAttributes.a;
			let node;
			while (node = walker.nextNode()) {
				const parent = node.parentNode;
				let data = node.data;
				let match;
				while (match = linkRegExp.exec(data)) {
					const index = match.index;
					const endIndex = index + match[0].length;
					if (index) parent.insertBefore(document.createTextNode(data.slice(0, index)), node);
					const child = createElement("A", Object.assign({ href: match[1] ? /^(?:ht|f)tps?:/i.test(match[1]) ? match[1] : "http://" + match[1] : "mailto:" + match[0] }, defaultAttributes));
					child.textContent = data.slice(index, endIndex);
					parent.insertBefore(child, node);
					node.data = data = data.slice(endIndex);
				}
			}
			return this;
		}
		setFontFace(name) {
			const className = this._config.classNames.fontFamily;
			return this.changeFormat(name ? {
				tag: "SPAN",
				attributes: {
					class: className,
					style: "font-family: " + name + ", sans-serif;"
				}
			} : null, {
				tag: "SPAN",
				attributes: { class: className }
			});
		}
		setTextColor(color) {
			const className = this._config.classNames.color;
			return this.changeFormat(color ? {
				tag: "SPAN",
				attributes: {
					class: className,
					style: "color:" + color
				}
			} : null, {
				tag: "SPAN",
				attributes: { class: className }
			});
		}
		setHighlightColor(color) {
			const className = this._config.classNames.highlight;
			return this.changeFormat(color ? {
				tag: "SPAN",
				attributes: {
					class: className,
					style: "background-color:" + color
				}
			} : null, {
				tag: "SPAN",
				attributes: { class: className }
			});
		}
		_ensureBottomLine() {
			const root = this._root;
			let last = root;
			do
				last = last.lastElementChild;
			while (last && isContainer(last));
			if (!last || !isBlock(last)) root.appendChild(this.createDefaultBlock());
		}
		createDefaultBlock(children) {
			const config = this._config;
			return fixCursor(createElement(config.blockTag, config.blockAttributes, children));
		}
		tagAfterSplit = {
			DT: "DD",
			DD: "DT",
			LI: "LI",
			PRE: "PRE"
		};
		splitBlock(lineBreakOnly, range) {
			if (!range) range = this.getSelection();
			const root = this._root;
			let block;
			let parent;
			let node;
			let nodeAfterSplit;
			this._recordUndoState(range);
			this._removeZWS();
			this._getRangeAndRemoveBookmark(range);
			if (!range.collapsed) deleteContentsOfRange(range, root);
			if (this._config.addLinks) {
				moveRangeBoundariesDownTree(range);
				const textNode = range.startContainer;
				const offset = range.startOffset;
				setTimeout(() => {
					linkifyText(this, textNode, offset);
				}, 0);
			}
			block = getStartBlockOfRange(range, root);
			if (block && (parent = getNearest(block, root, "PRE"))) {
				moveRangeBoundariesDownTree(range);
				node = range.startContainer;
				let offset = range.startOffset;
				if (!(node instanceof Text)) {
					node = document.createTextNode("");
					parent.insertBefore(node, parent.firstChild);
					offset = 0;
				}
				if (!lineBreakOnly && node instanceof Text && (node.data.charAt(offset - 1) === "\n" || rangeDoesStartAtBlockBoundary(range, root)) && (node.data.charAt(offset) === "\n" || rangeDoesEndAtBlockBoundary(range, root))) {
					node.deleteData(offset && offset - 1, offset ? 2 : 1);
					nodeAfterSplit = split(node, offset && offset - 1, root, root);
					node = nodeAfterSplit.previousSibling;
					if (!node.textContent) detach(node);
					node = this.createDefaultBlock();
					nodeAfterSplit.parentNode.insertBefore(node, nodeAfterSplit);
					if (!nodeAfterSplit.textContent) detach(nodeAfterSplit);
					range.setStart(node, 0);
				} else {
					node.insertData(offset, "\n");
					if (!node.nextSibling) parent.appendChild(createElement("BR"));
					if (node.length === offset + 1) range.setStartAfter(node);
					else range.setStart(node, offset + 1);
				}
				range.collapse(true);
				this.setSelection(range);
				this._updatePath(range, true);
				this._docWasChanged();
				return this;
			}
			if (!block || lineBreakOnly || /^T[HD]$/.test(block.nodeName)) {
				moveRangeBoundaryOutOf(range, "A", root);
				insertNodeInRange(range, createElement("BR"));
				range.collapse(false);
				this.setSelection(range);
				this._updatePath(range, true);
				return this;
			}
			if (parent = getNearest(block, root, "LI")) block = parent;
			if (isEmptyBlock(block)) {
				if (getNearest(block, root, "UL") || getNearest(block, root, "OL")) {
					this.decreaseListLevel(range);
					return this;
				} else if (getNearest(block, root, "BLOCKQUOTE")) {
					this.replaceWithBlankLine(range);
					return this;
				}
			}
			node = range.startContainer;
			const offset = range.startOffset;
			let splitTag = this.tagAfterSplit[block.nodeName];
			nodeAfterSplit = split(node, offset, block.parentNode, this._root);
			const config = this._config;
			let splitProperties = null;
			if (!splitTag) {
				splitTag = config.blockTag;
				splitProperties = config.blockAttributes;
			}
			if (!hasTagAttributes(nodeAfterSplit, splitTag, splitProperties)) {
				block = createElement(splitTag, splitProperties);
				if (nodeAfterSplit.dir) block.dir = nodeAfterSplit.dir;
				replaceWith(nodeAfterSplit, block);
				block.appendChild(empty(nodeAfterSplit));
				nodeAfterSplit = block;
			}
			removeZWS(block);
			removeEmptyInlines(block);
			fixCursor(block);
			while (nodeAfterSplit instanceof Element) {
				let child = nodeAfterSplit.firstChild;
				let next;
				if (nodeAfterSplit.nodeName === "A" && (!nodeAfterSplit.textContent || nodeAfterSplit.textContent === "​")) {
					child = document.createTextNode("");
					replaceWith(nodeAfterSplit, child);
					nodeAfterSplit = child;
					break;
				}
				while (child && child instanceof Text && !child.data) {
					next = child.nextSibling;
					if (!next || next.nodeName === "BR") break;
					detach(child);
					child = next;
				}
				if (!child || child.nodeName === "BR" || child instanceof Text) break;
				nodeAfterSplit = child;
			}
			range = createRange(nodeAfterSplit, 0);
			this.setSelection(range);
			this._updatePath(range, true);
			return this;
		}
		forEachBlock(fn, mutates, range) {
			if (!range) range = this.getSelection();
			if (mutates) this.saveUndoState(range);
			const root = this._root;
			let start = getStartBlockOfRange(range, root);
			const end = getEndBlockOfRange(range, root);
			if (start && end) do
				if (fn(start) || start === end) break;
			while (start = getNextBlock(start, root));
			if (mutates) {
				this.setSelection(range);
				this._updatePath(range, true);
			}
			return this;
		}
		modifyBlocks(modify, range) {
			if (!range) range = this.getSelection();
			this._recordUndoState(range, this._isInUndoState);
			const root = this._root;
			expandRangeToBlockBoundaries(range, root);
			moveRangeBoundariesUpTree(range, root, root, root);
			const frag = extractContentsOfRange(range, root, root);
			if (!range.collapsed) {
				let node = range.endContainer;
				if (node === root) range.collapse(false);
				else {
					while (node.parentNode !== root) node = node.parentNode;
					range.setStartBefore(node);
					range.collapse(true);
				}
			}
			insertNodeInRange(range, modify.call(this, frag));
			if (range.endOffset < range.endContainer.childNodes.length) mergeContainers(range.endContainer.childNodes[range.endOffset], root);
			mergeContainers(range.startContainer.childNodes[range.startOffset], root);
			this._getRangeAndRemoveBookmark(range);
			this.setSelection(range);
			this._updatePath(range, true);
			return this;
		}
		setTextAlignment(alignment) {
			this.forEachBlock((block) => {
				const className = block.className.split(/\s+/).filter((klass) => {
					return !!klass && !/^align/.test(klass);
				}).join(" ");
				if (alignment) {
					block.className = className + " align-" + alignment;
					block.style.textAlign = alignment;
				} else {
					block.className = className;
					block.style.textAlign = "";
				}
			}, true);
			return this.focus();
		}
		setTextDirection(direction) {
			this.forEachBlock((block) => {
				if (direction) block.dir = direction;
				else block.removeAttribute("dir");
			}, true);
			return this.focus();
		}
		_getListSelection(range, root) {
			let list = range.commonAncestorContainer;
			let startLi = range.startContainer;
			let endLi = range.endContainer;
			while (list && list !== root && !/^[OU]L$/.test(list.nodeName)) list = list.parentNode;
			if (!list || list === root) return null;
			if (startLi === list) startLi = startLi.childNodes[range.startOffset];
			if (endLi === list) endLi = endLi.childNodes[range.endOffset];
			while (startLi && startLi.parentNode !== list) startLi = startLi.parentNode;
			while (endLi && endLi.parentNode !== list) endLi = endLi.parentNode;
			return [
				list,
				startLi,
				endLi
			];
		}
		increaseListLevel(range) {
			if (!range) range = this.getSelection();
			const root = this._root;
			const listSelection = this._getListSelection(range, root);
			if (!listSelection) return this.focus();
			let [list, startLi, endLi] = listSelection;
			if (!startLi || startLi === list.firstChild) return this.focus();
			this._recordUndoState(range, this._isInUndoState);
			const type = list.nodeName;
			let newParent = startLi.previousSibling;
			let listAttrs;
			let next;
			if (newParent.nodeName !== type) {
				listAttrs = this._config.tagAttributes[type.toLowerCase()];
				newParent = createElement(type, listAttrs);
				list.insertBefore(newParent, startLi);
			}
			do {
				next = startLi === endLi ? null : startLi.nextSibling;
				newParent.appendChild(startLi);
			} while (startLi = next);
			next = newParent.nextSibling;
			if (next) mergeContainers(next, root);
			this._getRangeAndRemoveBookmark(range);
			this.setSelection(range);
			this._updatePath(range, true);
			return this.focus();
		}
		decreaseListLevel(range) {
			if (!range) range = this.getSelection();
			const root = this._root;
			const listSelection = this._getListSelection(range, root);
			if (!listSelection) return this.focus();
			let [list, startLi, endLi] = listSelection;
			if (!startLi) startLi = list.firstChild;
			if (!endLi) endLi = list.lastChild;
			this._recordUndoState(range, this._isInUndoState);
			let next;
			let insertBefore = null;
			if (startLi) {
				let newParent = list.parentNode;
				insertBefore = !endLi.nextSibling ? list.nextSibling : split(list, endLi.nextSibling, newParent, root);
				if (newParent !== root && newParent.nodeName === "LI") {
					newParent = newParent.parentNode;
					while (insertBefore) {
						next = insertBefore.nextSibling;
						endLi.appendChild(insertBefore);
						insertBefore = next;
					}
					insertBefore = list.parentNode.nextSibling;
				}
				const makeNotList = !/^[OU]L$/.test(newParent.nodeName);
				do {
					next = startLi === endLi ? null : startLi.nextSibling;
					list.removeChild(startLi);
					if (makeNotList && startLi.nodeName === "LI") startLi = this.createDefaultBlock([empty(startLi)]);
					newParent.insertBefore(startLi, insertBefore);
				} while (startLi = next);
			}
			if (!list.firstChild) detach(list);
			if (insertBefore) mergeContainers(insertBefore, root);
			this._getRangeAndRemoveBookmark(range);
			this.setSelection(range);
			this._updatePath(range, true);
			return this.focus();
		}
		_makeList(frag, type) {
			const walker = getBlockWalker(frag, this._root);
			const tagAttributes = this._config.tagAttributes;
			const listAttrs = tagAttributes[type.toLowerCase()];
			const listItemAttrs = tagAttributes.li;
			let node;
			while (node = walker.nextNode()) {
				if (node.parentNode instanceof HTMLLIElement) {
					node = node.parentNode;
					walker.currentNode = node.lastChild;
				}
				if (!(node instanceof HTMLLIElement)) {
					const newLi = createElement("LI", listItemAttrs);
					if (node.dir) newLi.dir = node.dir;
					const prev = node.previousSibling;
					if (prev && prev.nodeName === type) {
						prev.appendChild(newLi);
						detach(node);
					} else replaceWith(node, createElement(type, listAttrs, [newLi]));
					newLi.appendChild(empty(node));
					walker.currentNode = newLi;
				} else {
					node = node.parentNode;
					const tag = node.nodeName;
					if (tag !== type && /^[OU]L$/.test(tag)) replaceWith(node, createElement(type, listAttrs, [empty(node)]));
				}
			}
			return frag;
		}
		makeUnorderedList() {
			this.modifyBlocks((frag) => this._makeList(frag, "UL"));
			return this.focus();
		}
		makeOrderedList() {
			this.modifyBlocks((frag) => this._makeList(frag, "OL"));
			return this.focus();
		}
		removeList() {
			this.modifyBlocks((frag) => {
				const lists = frag.querySelectorAll("UL, OL");
				const items = frag.querySelectorAll("LI");
				const root = this._root;
				for (let i = 0, l = lists.length; i < l; i += 1) {
					const list = lists[i];
					const listFrag = empty(list);
					fixContainer(listFrag, root);
					replaceWith(list, listFrag);
				}
				for (let i = 0, l = items.length; i < l; i += 1) {
					const item = items[i];
					if (isBlock(item)) replaceWith(item, this.createDefaultBlock([empty(item)]));
					else {
						fixContainer(item, root);
						replaceWith(item, empty(item));
					}
				}
				return frag;
			});
			return this.focus();
		}
		increaseQuoteLevel(range) {
			this.modifyBlocks((frag) => createElement("BLOCKQUOTE", this._config.tagAttributes.blockquote, [frag]), range);
			return this.focus();
		}
		decreaseQuoteLevel(range) {
			this.modifyBlocks((frag) => {
				Array.from(frag.querySelectorAll("blockquote")).filter((el) => {
					return !getNearest(el.parentNode, frag, "BLOCKQUOTE");
				}).forEach((el) => {
					replaceWith(el, empty(el));
				});
				return frag;
			}, range);
			return this.focus();
		}
		removeQuote(range) {
			this.modifyBlocks((frag) => {
				Array.from(frag.querySelectorAll("blockquote")).forEach((el) => {
					replaceWith(el, empty(el));
				});
				return frag;
			}, range);
			return this.focus();
		}
		replaceWithBlankLine(range) {
			this.modifyBlocks(() => this.createDefaultBlock([createElement("INPUT", {
				id: this.startSelectionId,
				type: "hidden"
			}), createElement("INPUT", {
				id: this.endSelectionId,
				type: "hidden"
			})]), range);
			return this.focus();
		}
		code() {
			const range = this.getSelection();
			if (range.collapsed || isContainer(range.commonAncestorContainer)) {
				this.modifyBlocks((frag) => {
					const root = this._root;
					const output = document.createDocumentFragment();
					const blockWalker = getBlockWalker(frag, root);
					let node;
					while (node = blockWalker.nextNode()) {
						let nodes = node.querySelectorAll("BR");
						const brBreaksLine = [];
						let l = nodes.length;
						for (let i = 0; i < l; i += 1) brBreaksLine[i] = isLineBreak(nodes[i], false);
						while (l--) {
							const br = nodes[l];
							if (!brBreaksLine[l]) detach(br);
							else replaceWith(br, document.createTextNode("\n"));
						}
						nodes = node.querySelectorAll("CODE");
						l = nodes.length;
						while (l--) replaceWith(nodes[l], empty(nodes[l]));
						if (output.childNodes.length) output.appendChild(document.createTextNode("\n"));
						output.appendChild(empty(node));
					}
					const textWalker = new TreeIterator(output, 4);
					while (node = textWalker.nextNode()) node.data = node.data.replace(/ /g, " ");
					output.normalize();
					return fixCursor(createElement("PRE", this._config.tagAttributes.pre, [output]));
				}, range);
				this.focus();
			} else this.changeFormat({
				tag: "CODE",
				attributes: this._config.tagAttributes.code
			}, null, range);
			return this;
		}
		removeCode() {
			const range = this.getSelection();
			const ancestor = range.commonAncestorContainer;
			if (getNearest(ancestor, this._root, "PRE")) {
				this.modifyBlocks((frag) => {
					const root = this._root;
					const pres = frag.querySelectorAll("PRE");
					let l = pres.length;
					while (l--) {
						const pre = pres[l];
						const walker = new TreeIterator(pre, 4);
						let node;
						while (node = walker.nextNode()) {
							let value = node.data;
							value = value.replace(/ (?= )/g, "\xA0");
							const contents = document.createDocumentFragment();
							let index;
							while ((index = value.indexOf("\n")) > -1) {
								contents.appendChild(document.createTextNode(value.slice(0, index)));
								contents.appendChild(createElement("BR"));
								value = value.slice(index + 1);
							}
							node.parentNode.insertBefore(contents, node);
							node.data = value;
						}
						fixContainer(pre, root);
						replaceWith(pre, empty(pre));
					}
					return frag;
				}, range);
				this.focus();
			} else this.changeFormat(null, { tag: "CODE" }, range);
			return this;
		}
		toggleCode() {
			if (this.hasFormat("PRE") || this.hasFormat("CODE")) this.removeCode();
			else this.code();
			return this;
		}
		_removeFormatting(root, clean) {
			for (let node = root.firstChild, next; node; node = next) {
				next = node.nextSibling;
				if (isInline(node)) {
					if (node instanceof Text || node.nodeName === "BR" || node.nodeName === "IMG") {
						clean.appendChild(node);
						continue;
					}
				} else if (isBlock(node)) {
					clean.appendChild(this.createDefaultBlock([this._removeFormatting(node, document.createDocumentFragment())]));
					continue;
				}
				this._removeFormatting(node, clean);
			}
			return clean;
		}
		removeAllFormatting(range) {
			if (!range) range = this.getSelection();
			if (range.collapsed) return this.focus();
			const root = this._root;
			let stopNode = range.commonAncestorContainer;
			while (stopNode && !isBlock(stopNode)) stopNode = stopNode.parentNode;
			if (!stopNode) {
				expandRangeToBlockBoundaries(range, root);
				stopNode = root;
			}
			if (stopNode instanceof Text) return this.focus();
			this.saveUndoState(range);
			moveRangeBoundariesUpTree(range, stopNode, stopNode, root);
			const startContainer = range.startContainer;
			let startOffset = range.startOffset;
			const endContainer = range.endContainer;
			let endOffset = range.endOffset;
			const formattedNodes = document.createDocumentFragment();
			const cleanNodes = document.createDocumentFragment();
			const nodeAfterSplit = split(endContainer, endOffset, stopNode, root);
			let nodeInSplit = split(startContainer, startOffset, stopNode, root);
			let nextNode;
			while (nodeInSplit !== nodeAfterSplit) {
				nextNode = nodeInSplit.nextSibling;
				formattedNodes.appendChild(nodeInSplit);
				nodeInSplit = nextNode;
			}
			this._removeFormatting(formattedNodes, cleanNodes);
			cleanNodes.normalize();
			nodeInSplit = cleanNodes.firstChild;
			nextNode = cleanNodes.lastChild;
			if (nodeInSplit) {
				stopNode.insertBefore(cleanNodes, nodeAfterSplit);
				const childNodes = Array.from(stopNode.childNodes);
				startOffset = childNodes.indexOf(nodeInSplit);
				endOffset = nextNode ? childNodes.indexOf(nextNode) + 1 : 0;
			} else if (nodeAfterSplit) {
				startOffset = Array.from(stopNode.childNodes).indexOf(nodeAfterSplit);
				endOffset = startOffset;
			}
			range.setStart(stopNode, startOffset);
			range.setEnd(stopNode, endOffset);
			mergeInlines(stopNode, range);
			moveRangeBoundariesDownTree(range);
			this.setSelection(range);
			this._updatePath(range, true);
			return this.focus();
		}
	};
	// src/icons.ts
	const SVG_PATHS = {
		bold: `<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>`,
		italic: `<line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/>`,
		underline: `<path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/>`,
		strike: `<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" x2="20" y1="12" y2="12"/>`,
		paragraph: `<path d="M13 4v16"/><path d="M17 4v16"/><path d="M19 4H9.5a4.5 4.5 0 0 0 0 9H13"/>`,
		h1: `<path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="m17 12 3-2v8"/>`,
		h2: `<path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M21 18h-4c0-4 4-3 4-6 0-1.5-2-2.5-4-1"/>`,
		h3: `<path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M17.5 10.5c1.7-1 3.5 0 3.5 1.5a2 2 0 0 1-2 2"/><path d="M17 17.5c2 1.5 4 .3 4-1.5a2 2 0 0 0-2-2"/>`,
		bulletList: `<path d="M3 5h.01"/><path d="M3 12h.01"/><path d="M3 19h.01"/><path d="M8 5h13"/><path d="M8 12h13"/><path d="M8 19h13"/>`,
		orderedList: `<path d="M11 5h10"/><path d="M11 12h10"/><path d="M11 19h10"/><path d="M4 4h1v5"/><path d="M4 9h2"/><path d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02"/>`,
		quote: `<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>`,
		code: `<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>`,
		hr: `<line x1="3" x2="21" y1="12" y2="12"/>`,
		link: `<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>`,
		unlink: `<path d="m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71"/><path d="m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71"/><line x1="8" x2="8" y1="2" y2="5"/><line x1="2" x2="5" y1="8" y2="8"/><line x1="16" x2="16" y1="19" y2="22"/><line x1="19" x2="22" y1="16" y2="16"/>`,
		image: `<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>`,
		alignLeft: `<line x1="21" x2="3" y1="6" y2="6"/><line x1="15" x2="3" y1="12" y2="12"/><line x1="17" x2="3" y1="18" y2="18"/>`,
		alignCenter: `<line x1="21" x2="3" y1="6" y2="6"/><line x1="17" x2="7" y1="12" y2="12"/><line x1="19" x2="5" y1="18" y2="18"/>`,
		alignRight: `<line x1="21" x2="3" y1="6" y2="6"/><line x1="21" x2="9" y1="12" y2="12"/><line x1="21" x2="7" y1="18" y2="18"/>`,
		undo: `<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>`,
		redo: `<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/>`,
		clear: `<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>`,
		search: `<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`,
		trash: `<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>`,
		check: `<path d="M20 6 9 17l-5-5"/>`,
		x: `<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,
		upload: `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>`,
		moon: `<path d="M12 3a6.5 6.5 0 1 0 9 9 9 9 0 1 1-9-9"/>`,
		sun: `<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`,
		copy: `<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>`,
		text: `<path d="M17 6.1H3"/><path d="M21 12.1H3"/><path d="M15.1 18H3"/>`
	};
	/** Names of all built-in icons (each can be overridden). */
	const ICON_NAMES = Object.freeze(Object.keys(SVG_PATHS));
	/** Icons set with `vanilia.setup()`. */
	const globalIcons = /* @__PURE__ */ new Map();
	/**
	* Write icon overrides into `target`. Values are trusted markup strings (inline SVG,
	* icon-font <i>, <img>, ...); `null` / `""` deletes an entry.
	*/
	function mergeIcons(target, map) {
		for (const [name, markup] of Object.entries(map)) if (markup == null || markup === "") target.delete(name);
		else target.set(name, String(markup));
	}
	/**
	* The markup of an icon, as the editor renders it: from `overrides`, then `vanilia.setup()`,
	* then the built-in SVG. `size` is in pixels.
	*/
	function icon(name, size = 16, overrides, pluginIcons) {
		const custom = overrides?.get(name) ?? globalIcons.get(name) ?? pluginIcons?.get(name);
		if (custom != null) return `<span class="ve-icon ve-icon--custom" data-icon="${name}" data-size="${size}" aria-hidden="true">${custom}</span>`;
		return `<svg class="ve-icon" data-icon="${name}" data-size="${size}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${name in SVG_PATHS ? SVG_PATHS[name] : ""}</svg>`;
	}
	// src/labels.ts
	const plural = (one, other) => (vars) => Number(vars.count) === 1 ? `${vars.count} ${one}` : `${vars.count} ${other}`;
	/** Built-in English labels. */
	const DEFAULT_LABELS = Object.freeze({
		bold: "Bold",
		italic: "Italic",
		underline: "Underline",
		strike: "Strikethrough",
		code: "Code",
		paragraph: "Paragraph",
		h1: "Heading 1",
		h2: "Heading 2",
		h3: "Heading 3",
		bulletList: "Bullet list",
		orderedList: "Numbered list",
		blockquote: "Quote",
		hr: "Horizontal rule",
		alignLeft: "Align left",
		alignCenter: "Align center",
		alignRight: "Align right",
		link: "Link",
		image: "Image",
		clearFormatting: "Clear formatting",
		undo: "Undo",
		redo: "Redo",
		find: "Find and replace",
		toolbar: "Formatting toolbar",
		bubbleMenu: "Text formatting",
		editor: "Rich text editor",
		edit: "Edit",
		done: "Done",
		placeholder: "Start writing, paste an image, or drop a photo here...",
		insertLink: "Insert link",
		editLink: "Edit link",
		linkUrl: "Link URL",
		linkUrlPlaceholder: "https://example.com",
		linkText: "Link text (optional)",
		invalidLinkUrl: "Enter a valid link URL.",
		removeLink: "Remove",
		cancel: "Cancel",
		apply: "Apply",
		insertImage: "Insert image",
		chooseImageFile: "Image file",
		chooseFile: "Choose File",
		noFileChosen: "No file chosen",
		orPasteUrl: "or paste URL",
		imageUrl: "Image URL",
		imageUrlPlaceholder: "https://...",
		invalidImageUrl: "Enter a valid image URL.",
		invalidImageFile: "Choose an image file.",
		altText: "Alt text (optional)",
		altTextPlaceholder: "Describe the image",
		insert: "Insert",
		imageOptions: "Image options",
		imageWidth: "Image width",
		imageAlignment: "Image alignment",
		widthPreset: "Width {width}",
		widthPresetText: "{width}",
		resizeImage: "Resize image ({handle})",
		handleNorthWest: "top left",
		handleNorthEast: "top right",
		handleSouthEast: "bottom right",
		handleSouthWest: "bottom left",
		handleWest: "left",
		handleEast: "right",
		imageSize: "{width} × {height} px · {percent}%",
		editAlt: "Edit alt text",
		altButton: "Alt",
		altInputPlaceholder: "Describe this image...",
		saveAlt: "Save alt text",
		deleteImage: "Delete image",
		findPlaceholder: "Find in document...",
		findLabel: "Find text",
		previousMatch: "Previous match",
		nextMatch: "Next match",
		replacePlaceholder: "Replace with...",
		replaceLabel: "Replace text",
		replace: "Replace",
		replaceAll: "All",
		close: "Close",
		matchCount: "{current} / {total}",
		wordCount: plural("word", "words"),
		imageCount: plural("image", "images"),
		shortcutCtrl: "Ctrl",
		shortcutAlt: "Alt",
		shortcutShift: "Shift",
		shortcutMeta: "Meta",
		shortcutTitle: "{label} ({shortcut})",
		uploading: "Uploading {name}...",
		uploadFailed: "Image upload failed",
		valueMissing: "Please fill out this field."
	});
	/** Names of all built-in labels. */
	const LABEL_NAMES = Object.freeze(Object.keys(DEFAULT_LABELS));
	/** Labels set with `vanilia.setup()`. */
	const globalLabels = /* @__PURE__ */ new Map();
	/** Write label overrides into `target`; `null` / `""` deletes an entry. */
	function mergeLabels(target, map) {
		for (const [name, value] of Object.entries(map)) if (value == null || value === "") target.delete(name);
		else target.set(name, typeof value === "function" ? value : String(value));
	}
	/**
	* A label lookup, `(name, vars?) => string`: from `overrides`, then `vanilia.setup()`, then
	* English. Unknown names come back unchanged.
	*/
	function createTranslator(overrides, pluginLabels) {
		return (name, vars = {}) => {
			const label = overrides?.get(name) ?? globalLabels.get(name) ?? pluginLabels?.get(name) ?? (Object.hasOwn(DEFAULT_LABELS, name) ? DEFAULT_LABELS[name] : void 0);
			if (label === void 0) return name;
			if (typeof label === "function") return label(vars);
			return label.replace(/\{(\w+)\}/g, (match, key) => key in vars ? String(vars[key]) : match);
		};
	}
	/** English translator used when an extension is created without one. */
	const defaultTranslate = createTranslator();
	const LABEL_ATTRS = [
		["data-ve-text", null],
		["data-ve-title", "title"],
		["data-ve-placeholder", "placeholder"],
		["data-ve-aria-label", "aria-label"]
	];
	/**
	* Fill in text marked with label hooks under `root`:
	* `data-ve-text="cancel"` sets the text, `data-ve-title`, `data-ve-placeholder` and
	* `data-ve-aria-label` set those attributes. Re-run it after a label change.
	*/
	function applyLabels(root, t) {
		for (const [hook, attr] of LABEL_ATTRS) for (const el of root.querySelectorAll(`[${hook}]`)) {
			const text = t(el.getAttribute(hook));
			if (attr) el.setAttribute(attr, text);
			else el.textContent = text;
		}
	}
	// src/shortcuts.ts
	/** The built-in shortcuts. */
	const DEFAULT_SHORTCUTS = Object.freeze({
		bold: ["Mod+B"],
		italic: ["Mod+I"],
		underline: ["Mod+U"],
		strike: ["Mod+Shift+X", "Mod+Shift+7"],
		code: ["Mod+D"],
		subscript: ["Mod+Shift+5"],
		superscript: ["Mod+Shift+6"],
		bulletList: ["Mod+Shift+8"],
		orderedList: ["Mod+Shift+9"],
		outdent: ["Mod+["],
		indent: ["Mod+]"],
		link: ["Mod+K"],
		find: ["Mod+F"],
		undo: ["Mod+Z"],
		redo: ["Mod+Shift+Z", "Mod+Y"]
	});
	/** Shortcuts set with `vanilia.setup()`. */
	const globalShortcuts = /* @__PURE__ */ new Map();
	/** Validate a shortcut map; throws before anything is written. */
	function parseShortcuts(map) {
		const entries = [];
		for (const [name, value] of Object.entries(map)) {
			if (value == null) {
				entries.push([name, null]);
				continue;
			}
			if (typeof value !== "string" && (!Array.isArray(value) || !value.every((key) => typeof key === "string"))) throw new TypeError(`Shortcut "${name}" must be a key combination, an array of them, [] or null.`);
			entries.push([name, (typeof value === "string" ? [value] : [...value]).filter(Boolean)]);
		}
		return entries;
	}
	/** Write validated shortcut entries into `target`. */
	function mergeShortcuts(target, entries) {
		for (const [name, keys] of entries) if (keys) target.set(name, keys);
		else target.delete(name);
	}
	const IS_MAC = typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform || "");
	const MODIFIER_ORDER = [
		"Alt",
		"Ctrl",
		"Meta",
		"Shift"
	];
	/** Split `"Mod+Shift+X"` into platform modifiers and the key. `+` alone is a valid key. */
	function parse(shortcut) {
		const parts = shortcut.trim().split(/\+(?!$)/);
		const key = parts.pop() ?? "";
		return {
			mods: new Set(parts.map((p) => {
				const m = p.trim();
				if (m === "Mod") return IS_MAC ? "Meta" : "Ctrl";
				if (m === "Cmd" || m === "Command") return "Meta";
				if (m === "Control") return "Ctrl";
				if (m === "Option") return "Alt";
				return m;
			})),
			key
		};
	}
	/**
	* Squire key-handler names for a shortcut, e.g. `["Ctrl-Shift-x", "Ctrl-Shift-X"]`:
	* modifiers in Squire's order, and both letter cases (Shift may or may not upper-case it).
	*/
	function squireKeys(shortcut) {
		const { mods, key } = parse(shortcut);
		const prefix = MODIFIER_ORDER.filter((m) => mods.has(m)).map((m) => `${m}-`).join("");
		const variants = key.length === 1 ? [key.toLowerCase(), key.toUpperCase()] : [key];
		return [...new Set(variants)].map((k) => prefix + k);
	}
	/** Format a shortcut for the current platform: `⇧⌘X` on macOS, `Ctrl+Shift+X` elsewhere. */
	function formatShortcut(shortcut, t) {
		const { mods, key } = parse(shortcut);
		const label = key.length === 1 ? key.toUpperCase() : key;
		if (IS_MAC) {
			const symbols = {
				Ctrl: "⌃",
				Alt: "⌥",
				Shift: "⇧",
				Meta: "⌘"
			};
			return [
				"Ctrl",
				"Alt",
				"Shift",
				"Meta"
			].filter((m) => mods.has(m)).map((m) => symbols[m]).join("").concat(label);
		}
		const names = {
			Ctrl: t?.("shortcutCtrl") ?? "Ctrl",
			Meta: t?.("shortcutMeta") ?? "Meta",
			Alt: t?.("shortcutAlt") ?? "Alt",
			Shift: t?.("shortcutShift") ?? "Shift"
		};
		return [...[
			"Ctrl",
			"Meta",
			"Alt",
			"Shift"
		].filter((m) => mods.has(m)).map((m) => names[m]), label].join("+");
	}
	/** `aria-keyshortcuts` value for a shortcut, e.g. `"Control+Shift+X"`. */
	function ariaShortcut(shortcut) {
		const { mods, key } = parse(shortcut);
		const names = {
			Ctrl: "Control",
			Meta: "Meta",
			Alt: "Alt",
			Shift: "Shift"
		};
		const label = key.length === 1 ? key.toUpperCase() : key;
		return [...MODIFIER_ORDER.filter((m) => mods.has(m)).map((m) => names[m]), label].join("+");
	}
	/**
	* Squire's own default key handlers that a removed or remapped shortcut must not fall back
	* to. Keys the browser would also format natively (bold, italic, underline, undo, redo) are
	* blocked; the others fall through to the browser (e.g. Ctrl+F opens the browser's find).
	*/
	const SQUIRE_DEFAULT_KEYS = Object.freeze(Object.values(DEFAULT_SHORTCUTS).flat());
	/** Keys whose browser default would edit the content itself. */
	const NATIVE_EDITING_KEYS = new Set([
		"Mod+B",
		"Mod+I",
		"Mod+U",
		"Mod+Z",
		"Mod+Y",
		"Mod+Shift+Z"
	].flatMap(squireKeys));
	// src/theme.ts
	/**
	* Typed access to the `--ve-*` CSS custom properties. CSS stays the source of
	* truth: `vanilia.setup({ theme })` and `editor.setup({ theme })` only write those properties.
	*/
	/** Theme tokens, camelCased: `accentContrast` is `--ve-accent-contrast`. */
	const THEME_TOKENS = Object.freeze([
		"accent",
		"accentContrast",
		"accentSoft",
		"accentRing",
		"accentBorder",
		"accentHover",
		"buttonPressedBg",
		"buttonPressedText",
		"buttonPressedBorder",
		"danger",
		"dangerSoft",
		"bg",
		"surfaceBg",
		"chromeBg",
		"popoverBg",
		"popupGutter",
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
		"linkColor"
	]);
	const TOKEN_SET = new Set(THEME_TOKENS);
	/** The CSS custom property of a token: `tokenVar("accentSoft")` is `"--ve-accent-soft"`. */
	function tokenVar(token) {
		return `--ve-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
	}
	/** Set or remove token properties on an element's inline style. */
	function applyTokens(style, tokens) {
		for (const [token, value] of Object.entries(tokens)) {
			if (!TOKEN_SET.has(token)) {
				console.warn(`[vanilia-editor] unknown theme token "${token}"`);
				continue;
			}
			const prop = tokenVar(token);
			if (value == null || value === "") style.removeProperty(prop);
			else style.setProperty(prop, String(value));
		}
	}
	let globalRule = null;
	/**
	* Set tokens for every editor on the page. Writes one unlayered `:root` rule, so it
	* beats the built-in defaults but loses to per-editor CSS and `editor.setup({ theme })`.
	*/
	function applyGlobalTokens(tokens) {
		if (typeof document === "undefined") return;
		if (!globalRule) {
			const style = document.createElement("style");
			style.dataset.vaniliaTheme = "";
			style.textContent = ":root {}";
			document.head.append(style);
			globalRule = style.sheet.cssRules[0];
		}
		applyTokens(globalRule.style, tokens);
	}
	// src/toolbar.ts
	const BUILTIN_BUTTONS = Object.freeze({
		bold: {
			icon: "bold",
			label: "bold"
		},
		italic: {
			icon: "italic",
			label: "italic"
		},
		underline: {
			icon: "underline",
			label: "underline"
		},
		strike: {
			icon: "strike",
			label: "strike"
		},
		code: {
			icon: "code",
			label: "code"
		},
		paragraph: {
			icon: "paragraph",
			label: "paragraph"
		},
		h1: {
			icon: "h1",
			label: "h1"
		},
		h2: {
			icon: "h2",
			label: "h2"
		},
		h3: {
			icon: "h3",
			label: "h3"
		},
		bulletList: {
			icon: "bulletList",
			label: "bulletList"
		},
		orderedList: {
			icon: "orderedList",
			label: "orderedList"
		},
		blockquote: {
			icon: "quote",
			label: "blockquote"
		},
		hr: {
			icon: "hr",
			label: "hr"
		},
		alignLeft: {
			icon: "alignLeft",
			label: "alignLeft"
		},
		alignCenter: {
			icon: "alignCenter",
			label: "alignCenter"
		},
		alignRight: {
			icon: "alignRight",
			label: "alignRight"
		},
		clearFormatting: {
			icon: "clear",
			label: "clearFormatting"
		},
		undo: {
			icon: "undo",
			label: "undo"
		},
		redo: {
			icon: "redo",
			label: "redo"
		}
	});
	/** Names of all built-in toolbar buttons. */
	const BUTTON_NAMES = Object.freeze([
		...Object.keys(BUILTIN_BUTTONS),
		"link",
		"image",
		"find"
	]);
	/** Built-in commands without a button (they run with `exec()` and shortcuts). */
	const BUTTONLESS_COMMANDS = Object.freeze([
		"subscript",
		"superscript",
		"indent",
		"outdent"
	]);
	/** The default toolbar layout. */
	const DEFAULT_TOOLBAR = Object.freeze(parseItems("bold italic underline strike code | paragraph h1 h2 h3 | bulletList orderedList blockquote hr | alignLeft alignCenter alignRight | link image clearFormatting | undo redo find"));
	/** The default selection (bubble) menu layout. */
	const DEFAULT_BUBBLE_MENU = Object.freeze(parseItems("bold italic underline strike code | link"));
	/** Split a layout string (`"bold italic | link"`, commas allowed) into items. */
	function parseItems(layout) {
		return layout.replace(/\|/g, " | ").split(/[\s,]+/).filter(Boolean);
	}
	/** Normalize a layout given as a string or an array. `null` means the default layout. */
	function toItems(layout) {
		if (layout == null) return null;
		if (typeof layout === "string") {
			const trimmed = layout.trim();
			if (trimmed === "" || trimmed === "default") return null;
			if (trimmed === "none") return [];
			return parseItems(trimmed);
		}
		return layout.flatMap((item) => parseItems(String(item)));
	}
	/** Buttons set with `vanilia.setup()`. */
	const globalButtons = /* @__PURE__ */ new Map();
	/** Validate a button map; throws before anything is written. */
	function parseButtons(map) {
		return Object.entries(map).map(([name, button]) => {
			if (!/^[\w-]+$/.test(name)) throw new TypeError("Toolbar button names are made of letters, digits, _ or -");
			if (button == null) return [name, null];
			if (BUTTON_NAMES.includes(name) || BUTTONLESS_COMMANDS.includes(name) || name === "makeLink" || name === "removeLink") throw new TypeError(`"${name}" is a built-in command`);
			if (typeof button.run !== "function") throw new TypeError(`Toolbar button "${name}" needs a run() function`);
			return [name, {
				...button,
				name
			}];
		});
	}
	/** Write validated button entries into `target`. */
	function mergeButtons(target, entries) {
		for (const [name, button] of entries) if (button) target.set(name, button);
		else target.delete(name);
	}
	// src/plugins.ts
	const builtinPlugins = /* @__PURE__ */ new Map();
	const globalPlugins = /* @__PURE__ */ new Map();
	const pluginListeners = /* @__PURE__ */ new Set();
	function validatePlugin(plugin) {
		if (!plugin || typeof plugin.name !== "string" || !/^[\w-]+$/.test(plugin.name)) throw new TypeError("Plugin needs a name made of letters, digits, _ or -");
		if (plugin.name === "none") throw new TypeError("\"none\" is reserved and cannot be used as a plugin name");
		if (plugin.setup !== void 0 && typeof plugin.setup !== "function") throw new TypeError(`Plugin "${plugin.name}" needs a setup() function`);
		for (const [name, action] of [...Object.entries(plugin.buttons ?? {}), ...Object.entries(plugin.commands ?? {})]) if (!/^[\w-]+$/.test(name) || typeof action?.run !== "function") throw new TypeError(`Invalid action "${name}" in plugin "${plugin.name}"`);
		if (plugin.shortcuts) parseShortcuts(plugin.shortcuts);
		return plugin;
	}
	/** Register built-in default plugins (called internally once on module load). */
	function registerBuiltinPlugins(plugins) {
		for (const plugin of plugins) builtinPlugins.set(validatePlugin(plugin).name, plugin);
	}
	/**
	* Register a plugin globally for every `<vanilia-editor>` on the page. A plugin is enabled
	* through `setup({ plugins })`, the `plugins` attribute, or `defaultEnabled`. Registering a
	* plugin with the same `name` as a built-in replaces it globally.
	*/
	function definePlugin(plugin) {
		globalPlugins.set(validatePlugin(plugin).name, plugin);
		for (const listener of pluginListeners) listener();
	}
	/**
	* Unregister a globally defined plugin. If it replaced a built-in plugin, the built-in
	* default is restored.
	*/
	function undefinePlugin(name) {
		if (globalPlugins.delete(name)) for (const listener of pluginListeners) listener();
	}
	/** Names of all registered plugins (built-in and globally defined). */
	function getDefinedPlugins() {
		return [.../* @__PURE__ */ new Set([...builtinPlugins.keys(), ...globalPlugins.keys()])];
	}
	/** Internal catalog of built-in plugins merged with global overrides. */
	function getPluginCatalog() {
		const map = new Map(builtinPlugins);
		for (const [name, plugin] of globalPlugins) map.set(name, plugin);
		return map;
	}
	/** Subscribe to `definePlugin()` / `undefinePlugin()`; returns an unsubscribe function. */
	function onPluginsChange(listener) {
		pluginListeners.add(listener);
		return () => {
			pluginListeners.delete(listener);
		};
	}
	/** Split a `plugins` attribute string (`"-image -find mentions none"`) into tokens. */
	function parsePluginTokens(attr) {
		if (!attr) return [];
		return attr.trim().split(/[\s,]+/).filter(Boolean);
	}
	/** Plugin enable state set with `vanilia.setup()`. */
	const globalPluginStates = /* @__PURE__ */ new Map();
	/** Write plugin enable/disable overrides into `target`; `null` deletes an entry. */
	function mergePluginStates(target, map) {
		for (const [name, value] of Object.entries(map)) if (value == null) target.delete(name);
		else target.set(name, Boolean(value));
	}
	// src/setup.ts
	/**
	* One configuration shape for the whole page (`vanilia.setup()`) and for one editor
	* (`editor.setup()`). Each value resolves from the editor's own setup, then the page
	* setup, then the built-in default. In every map, `null` restores the inherited value.
	*/
	/** Create an empty setup layer. */
	function createLayer() {
		return {
			labels: /* @__PURE__ */ new Map(),
			icons: /* @__PURE__ */ new Map(),
			shortcuts: /* @__PURE__ */ new Map(),
			buttons: /* @__PURE__ */ new Map(),
			plugins: /* @__PURE__ */ new Map()
		};
	}
	/** The page's setup layer. */
	const globalLayer = {
		labels: globalLabels,
		icons: globalIcons,
		shortcuts: globalShortcuts,
		buttons: globalButtons,
		plugins: globalPluginStates
	};
	/**
	* Validate `options`, then write them into `layer`. Throws (writing nothing) when a
	* button or shortcut is invalid. Returns the theme tokens to apply.
	*/
	function applySetup(layer, options = {}) {
		if (!options || typeof options !== "object") throw new TypeError("setup() takes an options object");
		const shortcuts = options.shortcuts ? parseShortcuts(options.shortcuts) : [];
		const buttons = options.buttons ? parseButtons(options.buttons) : [];
		for (const [name, value] of Object.entries(options.plugins ?? {})) if (value != null && typeof value !== "boolean") throw new TypeError(`Plugin "${name}" must be true, false or null`);
		if (options.labels) mergeLabels(layer.labels, options.labels);
		if (options.icons) mergeIcons(layer.icons, options.icons);
		mergeShortcuts(layer.shortcuts, shortcuts);
		mergeButtons(layer.buttons, buttons);
		if (options.plugins) mergePluginStates(layer.plugins, options.plugins);
		return options.theme;
	}
	const listeners = /* @__PURE__ */ new Set();
	/** Subscribe to `vanilia.setup()` calls; returns an unsubscribe function. */
	function onSetupChange(listener) {
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	}
	/**
	* Labels, icons, theme tokens, shortcuts, custom buttons and plugins for every editor on the page,
	* including ones already mounted. An editor's own `editor.setup()` wins over it; each call
	* merges. See [Configuration](/docs/setup).
	*/
	function setup(options = {}) {
		const theme = applySetup(globalLayer, options);
		if (theme) applyGlobalTokens(theme);
		for (const listener of listeners) listener();
	}
	// src/sanitizer.ts
	const SAFE_LINK_PROTOCOLS = /^(https?:|mailto:|tel:|#|\/(?!\/))/i;
	const SAFE_IMG_PROTOCOLS = /^(https?:|\/(?!\/)|blob:|data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,)/i;
	/** Whether a URL is safe to use in an `href` (`"link"`) or `src` (`"image"`). */
	function isSafeUrl(url, kind = "link") {
		if (!url || typeof url !== "string") return false;
		const trimmed = url.trim().replace(/[\u0000-\u001F\u007F]+/g, "");
		return kind === "image" ? SAFE_IMG_PROTOCOLS.test(trimmed) : SAFE_LINK_PROTOCOLS.test(trimmed);
	}
	const BrowserDocument = globalThis.Document;
	const supportsRichHTML = typeof BrowserDocument?.parseHTML === "function";
	const sanitizer = supportsRichHTML && typeof Sanitizer === "function" ? new Sanitizer() : void 0;
	sanitizer?.allowElement({
		name: "img",
		attributes: [
			"src",
			"alt",
			"title",
			"width",
			"height",
			"data-align",
			"data-width"
		]
	});
	/** Use the browser's HTML sanitizer, or return newly created paragraphs of plain text. */
	function sanitizeToDOMFragment(html, doc = document) {
		const fragment = doc.createDocumentFragment();
		if (!html) return fragment;
		if (BrowserDocument?.parseHTML) {
			const body = BrowserDocument.parseHTML(html, { sanitizer }).body;
			while (body?.firstChild) fragment.appendChild(body.firstChild);
			return fragment;
		}
		const template = doc.createElement("template");
		template.innerHTML = html;
		for (const hidden of template.content.querySelectorAll("script, style, noscript")) hidden.remove();
		const range = template.content.ownerDocument.createRange();
		range.selectNodeContents(template.content);
		const text = getTextContentsOfRange(range);
		if (!text) return fragment;
		for (const line of text.split("\n")) {
			const paragraph = doc.createElement("p");
			paragraph.textContent = line;
			if (!line) paragraph.appendChild(doc.createElement("br"));
			fragment.appendChild(paragraph);
		}
		return fragment;
	}
	/**
	* Clean HTML the way `getHTML()` does: `<b>` and `<i>` become `<strong>` and `<em>`, and
	* editor-only attributes are removed.
	*/
	function normalizeExportHTML(rawHtml) {
		const tpl = document.createElement("template");
		tpl.innerHTML = rawHtml || "";
		const renameTag = (el, newTag) => {
			const replacement = document.createElement(newTag);
			for (const attr of Array.from(el.attributes)) replacement.setAttribute(attr.name, attr.value);
			while (el.firstChild) replacement.appendChild(el.firstChild);
			el.replaceWith(replacement);
		};
		for (const b of Array.from(tpl.content.querySelectorAll("b"))) renameTag(b, "strong");
		for (const i of Array.from(tpl.content.querySelectorAll("i"))) renameTag(i, "em");
		for (const img of Array.from(tpl.content.querySelectorAll("img"))) img.removeAttribute("tabindex");
		return tpl.innerHTML.trim();
	}
	/** Indent HTML for display, as `getFormattedHTML()` does. */
	function formatHTML(html) {
		if (!html) return "";
		const containerTags = /^(ul|ol|blockquote|table|thead|tbody|tfoot|tr|figure)$/i;
		const leafBlockTags = /^(p|h[1-6]|li|pre|hr|div|th|td|figcaption)$/i;
		const tokens = html.replace(/>\s+</g, "><").match(/<!--[\s\S]*?-->|<\/?[^>]+>|[^<]+/g);
		if (!tokens) return html;
		let indent = 0;
		const lines = [];
		let inPre = false;
		for (const token of tokens) if (token.startsWith("</")) {
			const name = token.slice(2, -1).trim();
			if (/^pre$/i.test(name)) inPre = false;
			if (containerTags.test(name)) {
				indent = Math.max(0, indent - 1);
				lines.push(`${"  ".repeat(indent)}${token}`);
			} else if (lines.length) lines[lines.length - 1] += token;
			else lines.push(token);
		} else if (token.startsWith("<")) {
			const match = token.match(/^<([a-z0-9-]+)/i);
			const name = match ? match[1] : "";
			const selfClosing = token.endsWith("/>") || /^(br|hr|img|input)$/i.test(name);
			if (/^pre$/i.test(name)) inPre = true;
			if (containerTags.test(name)) {
				lines.push(`${"  ".repeat(indent)}${token}`);
				if (!selfClosing) indent += 1;
			} else if (leafBlockTags.test(name)) lines.push(`${"  ".repeat(indent)}${token}`);
			else if (lines.length && !inPre) lines[lines.length - 1] += token;
			else lines.push(token);
		} else {
			const text = inPre ? token : token.replace(/\s+/g, " ");
			if (!inPre && !text.trim()) continue;
			if (lines.length) lines[lines.length - 1] += text;
			else lines.push(text);
		}
		return lines.join("\n");
	}
	// src/engine/headings.ts
	const BLOCK_SELECTOR = "p, div, h1, h2, h3, h4, h5, h6";
	function convertFragmentBlocks(squire, frag, targetTag) {
		const doc = squire.getRoot().ownerDocument;
		const upperTarget = targetTag.toUpperCase();
		const blocks = Array.from(frag.children);
		if (blocks.length === 0) {
			const el = doc.createElement(targetTag);
			while (frag.firstChild) el.appendChild(frag.firstChild);
			frag.appendChild(el);
			return frag;
		}
		for (const child of blocks) {
			if (child.nodeName === "UL" || child.nodeName === "OL" || child.nodeName === "BLOCKQUOTE") continue;
			if (child instanceof HTMLElement && child.matches(BLOCK_SELECTOR)) {
				if (child.nodeName === upperTarget) continue;
				const next = doc.createElement(targetTag);
				if (child.dir) next.dir = child.dir;
				if (child.style.textAlign) next.style.textAlign = child.style.textAlign;
				while (child.firstChild) next.appendChild(child.firstChild);
				child.replaceWith(next);
			}
		}
		return frag;
	}
	function isHeadingActive(squire, level) {
		if (level) return squire.hasFormat(`H${level}`);
		return squire.hasFormat("H1") || squire.hasFormat("H2") || squire.hasFormat("H3");
	}
	function setParagraph(squire) {
		if (squire.hasFormat("UL") || squire.hasFormat("OL")) squire.removeList();
		if (squire.hasFormat("BLOCKQUOTE")) squire.removeQuote();
		if (squire.hasFormat("PRE")) squire.removeCode();
		squire.modifyBlocks((frag) => convertFragmentBlocks(squire, frag, "p"));
		squire.focus();
	}
	function toggleHeading(squire, level = 2) {
		const tag = `h${level}`;
		if (squire.hasFormat(tag.toUpperCase())) {
			setParagraph(squire);
			return;
		}
		if (squire.hasFormat("UL") || squire.hasFormat("OL")) squire.removeList();
		if (squire.hasFormat("PRE")) squire.removeCode();
		squire.modifyBlocks((frag) => convertFragmentBlocks(squire, frag, tag));
		squire.focus();
	}
	// src/engine/formatting.ts
	function isActive(squire, name, attrs = {}) {
		if (!squire) return false;
		switch (name) {
			case "bold": return squire.hasFormat("B") || squire.hasFormat("STRONG");
			case "italic": return squire.hasFormat("I") || squire.hasFormat("EM");
			case "underline": return squire.hasFormat("U");
			case "strike": return squire.hasFormat("S") || squire.hasFormat("DEL");
			case "code": return squire.hasFormat("CODE") || squire.hasFormat("PRE");
			case "subscript": return squire.hasFormat("SUB");
			case "superscript": return squire.hasFormat("SUP");
			case "link": return squire.hasFormat("A");
			case "bulletList": return squire.hasFormat("UL");
			case "orderedList": return squire.hasFormat("OL");
			case "blockquote": return squire.hasFormat("BLOCKQUOTE");
			case "heading": return isHeadingActive(squire, attrs.level);
			case "paragraph": return !isHeadingActive(squire) && !squire.hasFormat("UL") && !squire.hasFormat("OL") && !squire.hasFormat("BLOCKQUOTE") && !squire.hasFormat("PRE");
			default: return false;
		}
	}
	function getActiveState(squire) {
		return {
			bold: isActive(squire, "bold"),
			italic: isActive(squire, "italic"),
			underline: isActive(squire, "underline"),
			strike: isActive(squire, "strike"),
			code: isActive(squire, "code"),
			subscript: isActive(squire, "subscript"),
			superscript: isActive(squire, "superscript"),
			link: isActive(squire, "link"),
			bulletList: isActive(squire, "bulletList"),
			orderedList: isActive(squire, "orderedList"),
			blockquote: isActive(squire, "blockquote"),
			paragraph: isActive(squire, "paragraph"),
			h1: isActive(squire, "heading", { level: 1 }),
			h2: isActive(squire, "heading", { level: 2 }),
			h3: isActive(squire, "heading", { level: 3 })
		};
	}
	function execCommand(squire, command) {
		switch (command) {
			case "bold":
				if (isActive(squire, "bold")) squire.removeBold();
				else squire.bold();
				break;
			case "italic":
				if (isActive(squire, "italic")) squire.removeItalic();
				else squire.italic();
				break;
			case "underline":
				if (isActive(squire, "underline")) squire.removeUnderline();
				else squire.underline();
				break;
			case "strike":
				if (isActive(squire, "strike")) squire.changeFormat(null, { tag: "S" });
				else squire.changeFormat({ tag: "S" }, null);
				break;
			case "code":
				squire.toggleCode();
				break;
			case "subscript":
				if (squire.hasFormat("SUB")) squire.changeFormat(null, { tag: "SUB" });
				else squire.changeFormat({ tag: "SUB" }, { tag: "SUP" });
				break;
			case "superscript":
				if (squire.hasFormat("SUP")) squire.changeFormat(null, { tag: "SUP" });
				else squire.changeFormat({ tag: "SUP" }, { tag: "SUB" });
				break;
			case "indent":
			case "outdent": {
				const path = squire.getPath();
				const inList = /(?:^|>)[OU]L/.test(path) && !/(?:^|>)BLOCKQUOTE/.test(path);
				if (command === "indent") {
					if (inList) squire.increaseListLevel();
					else squire.increaseQuoteLevel();
				} else if (inList) squire.decreaseListLevel();
				else squire.decreaseQuoteLevel();
				break;
			}
			case "paragraph":
				setParagraph(squire);
				break;
			case "h1":
				toggleHeading(squire, 1);
				break;
			case "h2":
				toggleHeading(squire, 2);
				break;
			case "h3":
				toggleHeading(squire, 3);
				break;
			case "bulletList":
				if (squire.hasFormat("UL")) squire.removeList();
				else squire.makeUnorderedList();
				break;
			case "orderedList":
				if (squire.hasFormat("OL")) squire.removeList();
				else squire.makeOrderedList();
				break;
			case "blockquote":
				if (squire.hasFormat("BLOCKQUOTE")) squire.decreaseQuoteLevel();
				else squire.increaseQuoteLevel();
				break;
			case "hr":
				squire.insertHTML("<hr><p><br></p>");
				break;
			case "alignLeft":
				squire.setTextAlignment("left");
				break;
			case "alignCenter":
				squire.setTextAlignment("center");
				break;
			case "alignRight":
				squire.setTextAlignment("right");
				break;
			case "clearFormatting":
				squire.removeAllFormatting();
				break;
			case "undo":
				squire.undo();
				break;
			case "redo": squire.redo();
		}
	}
	// src/extensions/popup-position.ts
	/** Keep the fullscreen preview and popup media queries in editor.css in sync. */
	const MOBILE_EDITOR_QUERY = "(width < 640px), (pointer: coarse) and (height < 500px)";
	/** Registered as a CSS length so rem and calc() theme overrides resolve to pixels. */
	function popupGutter(panel) {
		const value = Number.parseFloat(getComputedStyle(panel).getPropertyValue("--ve-popup-gutter"));
		return Number.isFinite(value) ? Math.max(0, value) : 8;
	}
	/** Center top-layer controls over the portion of this editor visible above the keyboard. */
	function centerMobilePopup(panel, editor) {
		const win = editor.ownerDocument.defaultView;
		if (!win?.matchMedia("(width < 640px), (pointer: coarse) and (height < 500px)").matches) return false;
		const frame = editor.closest("dialog.ve-fullscreen[open]") ?? editor.closest(".ve-root");
		if (!frame) return false;
		const rect = frame.getBoundingClientRect();
		const viewport = win.visualViewport;
		const x = viewport?.offsetLeft ?? 0;
		const y = viewport?.offsetTop ?? 0;
		const width = viewport?.width ?? win.innerWidth;
		const height = viewport?.height ?? win.innerHeight;
		let left = Math.max(x, rect.left);
		let right = Math.min(x + width, rect.right);
		let top = Math.max(y, rect.top);
		let bottom = Math.min(y + height, rect.bottom);
		if (!frame.matches(":modal")) {
			let node = frame;
			while (true) {
				const root = node.getRootNode();
				const parent = node.assignedSlot ?? node.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
				if (!parent) break;
				const style = win.getComputedStyle(parent);
				if (style.overflowX !== "visible" || style.overflowY !== "visible") {
					const bounds = parent.getBoundingClientRect();
					if (style.overflowX !== "visible") {
						left = Math.max(left, bounds.left + parent.clientLeft);
						right = Math.min(right, bounds.left + parent.clientLeft + parent.clientWidth);
					}
					if (style.overflowY !== "visible") {
						top = Math.max(top, bounds.top + parent.clientTop);
						bottom = Math.min(bottom, bounds.top + parent.clientTop + parent.clientHeight);
					}
				}
				if (parent.matches(":modal, :popover-open")) break;
				node = parent;
			}
		}
		const gutter = popupGutter(panel);
		const availableWidth = right > left ? right - left : width;
		panel.style.maxWidth = `${Math.max(0, availableWidth - 2 * gutter)}px`;
		panel.style.maxHeight = `${Math.max(0, height - 2 * gutter)}px`;
		const centerX = right > left ? (left + right) / 2 : x + width / 2;
		const centerY = bottom > top ? (top + bottom) / 2 : y + height / 2;
		const { offsetWidth, offsetHeight } = panel;
		panel.style.left = `${Math.max(x + gutter, Math.min(centerX - offsetWidth / 2, x + width - offsetWidth - gutter))}px`;
		panel.style.top = `${Math.max(y + gutter, Math.min(centerY - offsetHeight / 2, y + height - offsetHeight - gutter))}px`;
		return true;
	}
	// src/plugins/resource-popover.ts
	let resourceTitleId = 0;
	function labelResourcePopover(popover, title) {
		title.id = `ve-resource-title-${++resourceTitleId}`;
		popover.setAttribute("aria-labelledby", title.id);
	}
	/** Keep popover controls independent of the form that contains the editor. */
	function bindResourceControls(panel, button, close, submit) {
		button.addEventListener("click", submit);
		panel.querySelector("[data-close-popover]").addEventListener("click", close);
		panel.addEventListener("keydown", (event) => {
			const composing = event.isComposing || event.keyCode === 229;
			if (event.key === "Escape" && !composing) {
				event.preventDefault();
				event.stopPropagation();
				close();
				return;
			}
			if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) return;
			if (event.target.type === "file") return;
			event.preventDefault();
			if (!composing && !button.disabled) submit();
		});
	}
	// src/extensions/image-resize.ts
	/**
	* Image resize, alignment, alt text and uploads for the image plugin.
	*
	* Keeps all selection handles, live dimension badge, and floating toolbar OUTSIDE
	* the `contenteditable` root so `getHTML()` stays 100% clean.
	*/
	const MIN_WIDTH = 48;
	const HANDLES = [
		{
			pos: "nw",
			cursor: "nwse-resize"
		},
		{
			pos: "ne",
			cursor: "nesw-resize"
		},
		{
			pos: "se",
			cursor: "nwse-resize"
		},
		{
			pos: "sw",
			cursor: "nesw-resize"
		},
		{
			pos: "w",
			cursor: "ew-resize"
		},
		{
			pos: "e",
			cursor: "ew-resize"
		}
	];
	const WIDTH_PRESETS = [
		"25%",
		"50%",
		"75%",
		"100%"
	];
	const HANDLE_LABELS = {
		nw: "handleNorthWest",
		ne: "handleNorthEast",
		se: "handleSouthEast",
		sw: "handleSouthWest",
		w: "handleWest",
		e: "handleEast"
	};
	const handleLabel = (pos, t) => t(HANDLE_LABELS[pos] ?? "imageOptions");
	function fileToDataUrl(file) {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
			reader.onerror = () => reject(reader.error || /* @__PURE__ */ new Error("Failed to read file"));
			reader.readAsDataURL(file);
		});
	}
	function isRemoteImageUrl(value) {
		try {
			const url = new URL(value);
			return (url.protocol === "https:" || url.protocol === "http:") && /\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(url.pathname);
		} catch {
			return false;
		}
	}
	function createImageResizeExtension({ saveUndoState, focusSurface, setSelection, insertImage, onImagePaste, onHTMLPaste, surface, overlayHost, editorToolbar, onChange, onSelectChange, getUploadHandler, onStatus, renderIcon = icon, t = defaultTranslate, isEditable = () => true, canInsertImages = () => true, withInternalFocus = (fn) => fn(), saveSelection }) {
		let selectedImg = null;
		let dragState = null;
		let altEditing = false;
		let destroyed = false;
		let statusTimer;
		let uploadStatus;
		let uploadName = "";
		function showUploadStatus(status) {
			uploadStatus = status;
			onStatus?.(status ? t(status, { name: uploadName || t("image") }) : "");
		}
		let latestUpload = 0;
		let draggingFromSurface = false;
		const box = document.createElement("div");
		box.className = "ve-img-selection";
		box.hidden = true;
		const dimBadge = document.createElement("div");
		dimBadge.className = "ve-img-badge";
		dimBadge.hidden = true;
		box.appendChild(dimBadge);
		for (const { pos, cursor } of HANDLES) {
			const h = document.createElement("button");
			h.type = "button";
			h.setAttribute("form", "ve-no-form");
			h.tabIndex = -1;
			h.className = `ve-img-handle ve-img-handle--${pos}`;
			h.dataset.handle = pos;
			h.style.cursor = cursor;
			h.setAttribute("aria-label", t("resizeImage", { handle: handleLabel(pos, t) }));
			h.addEventListener("pointerdown", onHandlePointerDown);
			h.addEventListener("touchstart", preventTouchScroll, { passive: false });
			box.appendChild(h);
		}
		overlayHost.appendChild(box);
		const toolbar = document.createElement("div");
		toolbar.className = "ve-popover ve-img-toolbar";
		toolbar.setAttribute("popover", "manual");
		toolbar.setAttribute("role", "toolbar");
		toolbar.setAttribute("aria-label", t("imageOptions"));
		overlayHost.appendChild(toolbar);
		function renderToolbar() {
			if (!selectedImg) return;
			if (altEditing) {
				toolbar.innerHTML = `
        <div role="group" class="ve-img-alt-form">
          <input type="text" form="ve-no-form" class="ve-input ve-input--sm" name="alt" placeholder="${escapeAttr$1(t("altInputPlaceholder"))}" value="${escapeAttr$1(selectedImg.getAttribute("alt") || "")}" />
          <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--primary" data-action="save-alt" title="${escapeAttr$1(t("saveAlt"))}">${renderIcon("check", 14)}</button>
          <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm" data-action="cancel-alt" title="${escapeAttr$1(t("cancel"))}">${renderIcon("x", 14)}</button>
        </div>
      `;
				const input = toolbar.querySelector("input");
				const saveAlt = () => {
					if (!selectedImg || !isEditable()) return;
					saveUndoState();
					const val = input.value.trim();
					if (val) selectedImg.setAttribute("alt", val);
					else selectedImg.removeAttribute("alt");
					withInternalFocus(() => {
						altEditing = false;
						renderToolbar();
						positionOverlay();
						focusSurface();
					});
					onChange?.();
				};
				const cancelAlt = () => {
					withInternalFocus(() => {
						altEditing = false;
						renderToolbar();
						positionOverlay();
						focusSurface();
					});
				};
				toolbar.querySelector("[data-action=\"save-alt\"]").addEventListener("click", saveAlt);
				toolbar.querySelector("[data-action=\"cancel-alt\"]").addEventListener("click", cancelAlt);
				input.addEventListener("keydown", (e) => {
					if (e.key === "Enter") {
						e.preventDefault();
						if (e.isComposing || e.keyCode === 229) return;
						saveAlt();
					} else if (e.key === "Escape") {
						e.preventDefault();
						cancelAlt();
					}
				});
				requestAnimationFrame(() => input.focus());
				return;
			}
			const currentAlign = selectedImg.getAttribute("data-align") || inferAlign(selectedImg);
			const currentStyleWidth = selectedImg.style.width || "";
			toolbar.innerHTML = `
      <div class="ve-btn-group" role="group" aria-label="${escapeAttr$1(t("imageWidth"))}">
        ${WIDTH_PRESETS.map((w) => `
          <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text ${currentStyleWidth === w ? "is-active" : ""}" data-width="${w}" title="${escapeAttr$1(t("widthPreset", { width: w }))}">${escapeAttr$1(t("widthPresetText", { width: w }))}</button>
        `).join("")}
      </div>
      <span class="ve-sep"></span>
      <div class="ve-btn-group" role="group" aria-label="${escapeAttr$1(t("imageAlignment"))}">
        <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ${currentAlign === "left" ? "is-active" : ""}" data-align="left" title="${escapeAttr$1(t("alignLeft"))}">${renderIcon("alignLeft", 14)}</button>
        <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ${currentAlign === "center" ? "is-active" : ""}" data-align="center" title="${escapeAttr$1(t("alignCenter"))}">${renderIcon("alignCenter", 14)}</button>
        <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ${currentAlign === "right" ? "is-active" : ""}" data-align="right" title="${escapeAttr$1(t("alignRight"))}">${renderIcon("alignRight", 14)}</button>
      </div>
      <span class="ve-sep"></span>
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text ${selectedImg.getAttribute("alt") ? "is-active" : ""}" data-action="edit-alt" title="${escapeAttr$1(t("editAlt"))}">${escapeAttr$1(t("altButton"))}</button>
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--danger" data-action="delete" title="${escapeAttr$1(t("deleteImage"))}">${renderIcon("trash", 14)}</button>
    `;
		}
		toolbar.addEventListener("mousedown", (e) => {
			if (e.target.closest("input")) return;
			e.preventDefault();
		});
		toolbar.addEventListener("click", (e) => {
			const btn = e.target.closest("button");
			if (!btn || !selectedImg) return;
			if (btn.dataset.width) applyWidth(btn.dataset.width);
			else if (btn.dataset.align) applyAlignment(btn.dataset.align);
			else if (btn.dataset.action === "edit-alt") {
				altEditing = true;
				renderToolbar();
				positionOverlay();
			} else if (btn.dataset.action === "delete") deleteSelectedImage();
		});
		function inferAlign(img) {
			if (img.style.marginLeft === "auto" && img.style.marginRight === "auto") return "center";
			if (img.style.marginLeft === "auto") return "right";
			return "left";
		}
		function applyWidth(widthValue) {
			if (!selectedImg || !isEditable()) return;
			saveUndoState();
			selectedImg.style.width = widthValue;
			selectedImg.style.height = "auto";
			selectedImg.removeAttribute("width");
			selectedImg.removeAttribute("height");
			renderToolbar();
			positionOverlay();
			onChange?.();
		}
		function applyAlignment(align) {
			if (!selectedImg || !isEditable()) return;
			saveUndoState();
			selectedImg.setAttribute("data-align", align);
			selectedImg.style.display = "block";
			if (align === "center") {
				selectedImg.style.marginLeft = "auto";
				selectedImg.style.marginRight = "auto";
			} else if (align === "right") {
				selectedImg.style.marginLeft = "auto";
				selectedImg.style.marginRight = "0";
			} else {
				selectedImg.style.marginLeft = "0";
				selectedImg.style.marginRight = "auto";
			}
			renderToolbar();
			positionOverlay();
			onChange?.();
		}
		function deleteSelectedImage() {
			if (!selectedImg || !isEditable()) return;
			const img = selectedImg;
			saveUndoState();
			const parent = img.parentNode;
			deselect();
			img.remove();
			if (parent instanceof Element && parent !== surface && !parent.textContent && !parent.querySelector("img, br")) parent.appendChild(document.createElement("br"));
			focusSurface();
			onChange?.();
		}
		function selectImage(img) {
			if (destroyed || !isEditable() || !img || !surface.contains(img)) return;
			selectedImg = img;
			altEditing = false;
			box.hidden = false;
			renderToolbar();
			try {
				if (!toolbar.matches(":popover-open")) toolbar.showPopover();
			} catch {
				toolbar.hidden = false;
			}
			positionOverlay();
			requestAnimationFrame(() => {
				if (selectedImg) positionOverlay();
			});
			onSelectChange?.(selectedImg);
		}
		function deselect() {
			if (!selectedImg) return;
			endDrag({ commit: false });
			selectedImg = null;
			altEditing = false;
			box.hidden = true;
			dimBadge.hidden = true;
			try {
				if (toolbar.matches(":popover-open")) toolbar.hidePopover();
			} catch {
				toolbar.hidden = true;
			}
			onSelectChange?.(null);
		}
		function positionOverlay() {
			if (!selectedImg || !surface.contains(selectedImg)) {
				deselect();
				return;
			}
			const hostRect = overlayHost.getBoundingClientRect();
			const imgRect = selectedImg.getBoundingClientRect();
			box.style.top = `${imgRect.top - hostRect.top - overlayHost.clientTop + overlayHost.scrollTop}px`;
			box.style.left = `${imgRect.left - hostRect.left - overlayHost.clientLeft + overlayHost.scrollLeft}px`;
			box.style.width = `${imgRect.width}px`;
			box.style.height = `${imgRect.height}px`;
			if (centerMobilePopup(toolbar, surface)) {
				if (!altEditing) keepResizeHandlesReachable();
				return;
			}
			toolbar.style.maxHeight = "";
			const viewport = window.visualViewport;
			const vpTop = viewport?.offsetTop ?? 0;
			const vpLeft = viewport?.offsetLeft ?? 0;
			const vpWidth = viewport?.width ?? window.innerWidth;
			const vpHeight = viewport?.height ?? window.innerHeight;
			const gap = popupGutter(toolbar);
			toolbar.style.maxWidth = `${Math.max(0, vpWidth - 2 * gap)}px`;
			const tbRect = toolbar.getBoundingClientRect();
			const minTop = vpTop + gap;
			const maxTop = Math.max(minTop, vpTop + vpHeight - tbRect.height - gap);
			let top = imgRect.top - tbRect.height - gap;
			if (top < minTop) {
				const below = imgRect.bottom + gap;
				top = below <= maxTop ? below : Math.max(minTop, Math.min(maxTop, imgRect.top + gap));
			} else if (top > maxTop) top = maxTop;
			const minLeft = vpLeft + gap;
			const maxLeft = Math.max(minLeft, vpLeft + vpWidth - tbRect.width - gap);
			let left = imgRect.left + imgRect.width / 2 - tbRect.width / 2;
			left = Math.max(minLeft, Math.min(left, maxLeft));
			toolbar.style.top = `${Math.round(top)}px`;
			toolbar.style.left = `${Math.round(left)}px`;
		}
		function keepResizeHandlesReachable() {
			const top = Number.parseFloat(toolbar.style.top);
			const left = Number.parseFloat(toolbar.style.left);
			const height = toolbar.offsetHeight;
			const right = left + toolbar.offsetWidth;
			const handles = Array.from(box.querySelectorAll(".ve-img-handle"), (handle) => handle.getBoundingClientRect()).filter((rect) => rect.right > left && rect.left < right);
			const gap = popupGutter(toolbar);
			const blocked = (y) => handles.filter((rect) => rect.bottom > y - gap && rect.top < y + height + gap).length;
			let best = top;
			let fewest = blocked(top);
			if (!fewest) return;
			const viewport = window.visualViewport;
			const min = (viewport?.offsetTop ?? 0) + gap;
			const max = min + (viewport?.height ?? window.innerHeight) - height - 2 * gap;
			for (const rect of handles) for (const y of [rect.top - height - gap, rect.bottom + gap]) {
				if (y < min || y > max) continue;
				const count = blocked(y);
				if (count < fewest || count === fewest && Math.abs(y - top) < Math.abs(best - top)) {
					best = y;
					fewest = count;
				}
			}
			toolbar.style.top = `${best}px`;
		}
		function onHandlePointerDown(e) {
			if (!selectedImg || !isEditable()) return;
			e.preventDefault();
			e.stopPropagation();
			const handle = e.currentTarget;
			const pos = handle.dataset.handle ?? "";
			const imgRect = selectedImg.getBoundingClientRect();
			const surfaceStyle = getComputedStyle(surface);
			const maxWidth = Math.max(MIN_WIDTH, surface.clientWidth - parseFloat(surfaceStyle.paddingLeft) - parseFloat(surfaceStyle.paddingRight));
			const ratio = selectedImg.naturalWidth && selectedImg.naturalHeight ? selectedImg.naturalWidth / selectedImg.naturalHeight : imgRect.width / (imgRect.height || 1);
			saveUndoState();
			dragState = {
				handle,
				pos,
				pointerId: e.pointerId,
				startX: e.clientX,
				startY: e.clientY,
				startWidth: imgRect.width,
				startHeight: imgRect.height,
				maxWidth,
				ratio
			};
			overlayHost.classList.add("is-resizing");
			toolbar.style.visibility = "hidden";
			window.addEventListener("touchmove", preventTouchScroll, { passive: false });
			handle.setPointerCapture(e.pointerId);
			handle.addEventListener("pointermove", onHandlePointerMove);
			handle.addEventListener("pointerup", onHandlePointerUp);
			handle.addEventListener("pointercancel", onHandlePointerUp);
			dimBadge.hidden = false;
			updateBadge(imgRect.width, imgRect.height, maxWidth);
		}
		function onHandlePointerMove(e) {
			if (!dragState || !selectedImg) return;
			e.preventDefault();
			const dx = e.clientX - dragState.startX;
			const dy = e.clientY - dragState.startY;
			const { pos, startWidth, startHeight, maxWidth, ratio } = dragState;
			let nextWidth = startWidth;
			if (pos.includes("e")) nextWidth = startWidth + dx;
			else if (pos.includes("w")) nextWidth = startWidth - dx;
			else if (pos === "s") nextWidth = (startHeight + dy) * ratio;
			else if (pos === "n") nextWidth = (startHeight - dy) * ratio;
			if (pos === "se" || pos === "ne" || pos === "sw" || pos === "nw") {
				const xDelta = pos.includes("e") ? dx : -dx;
				const yDelta = pos.includes("s") ? dy : -dy;
				const wFromX = startWidth + xDelta;
				const wFromY = (startHeight + yDelta) * ratio;
				nextWidth = Math.abs(xDelta) >= Math.abs(yDelta * ratio) ? wFromX : wFromY;
			}
			nextWidth = Math.round(Math.max(MIN_WIDTH, Math.min(nextWidth, maxWidth)));
			const nextHeight = Math.round(nextWidth / ratio);
			selectedImg.style.width = `${nextWidth}px`;
			selectedImg.style.height = "auto";
			selectedImg.removeAttribute("width");
			selectedImg.removeAttribute("height");
			updateBadge(nextWidth, nextHeight, maxWidth);
			positionOverlay();
		}
		function preventTouchScroll(e) {
			e.preventDefault();
		}
		function endDrag({ commit = true } = {}) {
			if (!dragState) return;
			const { handle, pointerId } = dragState;
			try {
				handle.releasePointerCapture(pointerId);
			} catch {}
			handle.removeEventListener("pointermove", onHandlePointerMove);
			handle.removeEventListener("pointerup", onHandlePointerUp);
			handle.removeEventListener("pointercancel", onHandlePointerUp);
			window.removeEventListener("touchmove", preventTouchScroll);
			overlayHost.classList.remove("is-resizing");
			toolbar.style.visibility = "";
			dragState = null;
			dimBadge.hidden = true;
			if (commit) {
				renderToolbar();
				positionOverlay();
				onChange?.();
			}
		}
		function onHandlePointerUp() {
			endDrag({ commit: true });
		}
		function updateBadge(w, h, maxWidth) {
			const pct = Math.min(100, Math.round(w / maxWidth * 100));
			dimBadge.textContent = t("imageSize", {
				width: Math.round(w),
				height: Math.round(h),
				percent: pct
			});
		}
		function onSurfaceClick(e) {
			if (!isEditable()) {
				if (selectedImg) deselect();
				return;
			}
			const img = e.target.closest("img");
			if (img && surface.contains(img)) {
				e.preventDefault();
				selectImage(img);
			} else if (selectedImg) deselect();
		}
		function onDocPointerDown(e) {
			if (!selectedImg) return;
			const path = e.composedPath();
			if (path.includes(selectedImg) || path.includes(box) || path.includes(toolbar)) return;
			if (editorToolbar && path.includes(editorToolbar)) {
				if (e.target?.closest("button[data-cmd^=align]")) return;
			}
			deselect();
		}
		function onDocKeyDown(e) {
			if (!selectedImg || altEditing) return;
			if (e.key === "Escape") {
				e.preventDefault();
				deselect();
				focusSurface();
			} else if (e.key === "Backspace" || e.key === "Delete") {
				e.preventDefault();
				deleteSelectedImage();
			} else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
				e.preventDefault();
				const img = selectedImg;
				const range = document.createRange();
				if (e.key === "ArrowLeft") range.setStartBefore(img);
				else range.setStartAfter(img);
				range.collapse(true);
				deselect();
				setSelection(range);
				focusSurface();
			}
		}
		async function insertImageFile(file, options) {
			if (destroyed || !isEditable() || !file || !file.type.startsWith("image/")) return null;
			const range = saveSelection?.() ?? (() => {
				const selection = surface.ownerDocument.getSelection();
				return selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
			})();
			if (!range || !surface.contains(range.commonAncestorContainer)) return null;
			const initialContent = surface.innerHTML;
			const upload = ++latestUpload;
			const clearStatus = () => {
				if (upload === latestUpload) showUploadStatus();
			};
			clearTimeout(statusTimer);
			uploadName = file.name;
			showUploadStatus("uploading");
			try {
				const uploader = getUploadHandler?.();
				const src = uploader ? await uploader(file) : await fileToDataUrl(file);
				if (destroyed || options?.shouldInsert?.() === false) {
					if (!destroyed) clearStatus();
					return null;
				}
				if (!isEditable()) {
					clearStatus();
					return null;
				}
				if (!range.startContainer.isConnected || !surface.contains(range.startContainer) || surface.innerHTML !== initialContent) {
					clearStatus();
					return null;
				}
				if (!src || !isSafeUrl(src, "image")) throw new Error("Invalid image URL");
				const alt = options?.alt ?? (file.name || "").replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
				setSelection(range);
				saveUndoState();
				const img = insertImage(src, {
					alt,
					style: "width: 75%; height: auto;"
				});
				clearStatus();
				onChange?.();
				if (img) {
					const selectNow = () => selectImage(img);
					if (img.complete) requestAnimationFrame(selectNow);
					else img.addEventListener("load", selectNow, { once: true });
				}
				return img;
			} catch {
				if (destroyed || upload !== latestUpload) return null;
				if (options?.shouldInsert?.() === false || surface.innerHTML !== initialContent) {
					clearStatus();
					return null;
				}
				showUploadStatus("uploadFailed");
				clearTimeout(statusTimer);
				statusTimer = setTimeout(() => showUploadStatus(), 3e3);
				return null;
			}
		}
		function insertImageUrl(url, alt = "") {
			if (destroyed || !isEditable() || !isSafeUrl(url, "image")) return null;
			saveUndoState();
			const img = insertImage(url.trim(), {
				alt: alt.trim(),
				style: "width: 75%; height: auto;"
			});
			onChange?.();
			if (img) {
				const selectNow = () => selectImage(img);
				if (img.complete) requestAnimationFrame(selectNow);
				else img.addEventListener("load", selectNow, { once: true });
			}
			return img;
		}
		const stopImagePaste = onImagePaste((file) => {
			if (!isEditable() || !canInsertImages()) return;
			insertImageFile(file);
		});
		const stopHTMLPaste = onHTMLPaste((fragment) => {
			if (canInsertImages()) return;
			for (const img of fragment.querySelectorAll("img")) img.remove();
		});
		function onDragOver(e) {
			if (!isEditable() || !canInsertImages() || !e.dataTransfer?.types?.includes("Files")) return;
			e.preventDefault();
			surface.classList.add("ve-drag-over");
		}
		function onDragLeave(e) {
			if (!surface.contains(e.relatedTarget)) surface.classList.remove("ve-drag-over");
		}
		const onDragStart = () => {
			draggingFromSurface = true;
		};
		const onDragEnd = () => {
			draggingFromSurface = false;
		};
		function onDrop(e) {
			if (!(e.target instanceof Node) || !surface.contains(e.target)) return;
			surface.classList.remove("ve-drag-over");
			const dataTransfer = e.dataTransfer;
			if (!dataTransfer || draggingFromSurface) return;
			const files = Array.from(dataTransfer.files).filter((file) => file.type.startsWith("image/"));
			const html = dataTransfer.getData("text/html");
			const droppedText = getDroppedUri(dataTransfer) || dataTransfer.getData("text/plain").trim();
			const imageUrl = !files.length && !html.trim() && isRemoteImageUrl(droppedText);
			if (!files.length && !imageUrl) return;
			if (imageUrl && (!isEditable() || !canInsertImages())) return;
			e.preventDefault();
			e.stopImmediatePropagation();
			if (!isEditable() || !canInsertImages()) return;
			const dropRange = getCaretRangeFromPoint(e.clientX, e.clientY, surface);
			if (dropRange) setSelection(dropRange);
			if (imageUrl) {
				insertImageUrl(droppedText);
				return;
			}
			deselect();
			(async () => {
				for (const file of files) await insertImageFile(file);
			})();
		}
		const onViewportChange = () => {
			if (selectedImg) positionOverlay();
		};
		const ro = new ResizeObserver(() => {
			if (selectedImg) positionOverlay();
		});
		ro.observe(surface);
		surface.addEventListener("click", onSurfaceClick);
		surface.addEventListener("dragover", onDragOver);
		surface.addEventListener("dragstart", onDragStart);
		surface.addEventListener("dragend", onDragEnd);
		surface.addEventListener("dragleave", onDragLeave);
		overlayHost.addEventListener("drop", onDrop, true);
		document.addEventListener("pointerdown", onDocPointerDown, true);
		document.addEventListener("keydown", onDocKeyDown, true);
		window.addEventListener("scroll", onViewportChange, true);
		window.addEventListener("resize", onViewportChange);
		window.visualViewport?.addEventListener("resize", onViewportChange);
		window.visualViewport?.addEventListener("scroll", onViewportChange);
		return {
			name: "imageResize",
			refreshLabels() {
				if (uploadStatus) showUploadStatus(uploadStatus);
				toolbar.setAttribute("aria-label", t("imageOptions"));
				for (const handle of box.querySelectorAll("[data-handle]")) handle.setAttribute("aria-label", t("resizeImage", { handle: handleLabel(handle.dataset.handle ?? "", t) }));
				if (!selectedImg) return;
				if (!altEditing) {
					toolbar.querySelector("[role=\"group\"]")?.setAttribute("aria-label", t("imageWidth"));
					toolbar.querySelectorAll("[role=\"group\"]")[1]?.setAttribute("aria-label", t("imageAlignment"));
					for (const button of toolbar.querySelectorAll("button")) {
						const width = button.dataset.width;
						const align = button.dataset.align;
						const action = button.dataset.action;
						if (width) {
							button.title = t("widthPreset", { width });
							button.textContent = t("widthPresetText", { width });
						} else if (align) button.title = t(`align${align[0].toUpperCase()}${align.slice(1)}`);
						else if (action === "edit-alt") button.title = t("editAlt");
						else if (action === "delete") button.title = t("deleteImage");
						if (action === "edit-alt") button.textContent = t("altButton");
					}
					return;
				}
				const input = toolbar.querySelector("input");
				if (input) input.placeholder = t("altInputPlaceholder");
				const save = toolbar.querySelector("[data-action=\"save-alt\"]");
				const cancel = toolbar.querySelector("[data-action=\"cancel-alt\"]");
				if (save) save.title = t("saveAlt");
				if (cancel) cancel.title = t("cancel");
			},
			selectImage,
			deselect,
			applyAlignment,
			applyWidth,
			getAlignment: () => selectedImg ? selectedImg.getAttribute("data-align") || inferAlign(selectedImg) : null,
			insertImageFile,
			insertImageUrl,
			getSelectedImage: () => selectedImg,
			destroy() {
				destroyed = true;
				clearTimeout(statusTimer);
				onStatus?.("");
				surface.classList.remove("ve-drag-over");
				deselect();
				ro.disconnect();
				surface.removeEventListener("click", onSurfaceClick);
				surface.removeEventListener("dragover", onDragOver);
				surface.removeEventListener("dragstart", onDragStart);
				surface.removeEventListener("dragend", onDragEnd);
				surface.removeEventListener("dragleave", onDragLeave);
				overlayHost.removeEventListener("drop", onDrop, true);
				stopImagePaste();
				stopHTMLPaste();
				document.removeEventListener("pointerdown", onDocPointerDown, true);
				document.removeEventListener("keydown", onDocKeyDown, true);
				window.removeEventListener("scroll", onViewportChange, true);
				window.removeEventListener("resize", onViewportChange);
				window.visualViewport?.removeEventListener("resize", onViewportChange);
				window.visualViewport?.removeEventListener("scroll", onViewportChange);
				box.remove();
				toolbar.remove();
			}
		};
	}
	function escapeAttr$1(str) {
		return str.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
	}
	// src/plugins/image.ts
	/**
	* Built-in Image plugin: insert popover, file picker, upload (via `upload-url` or a JS
	* handler), paste & drag-drop, TipTap-style resize handles, width presets, alignment,
	* alt-text editing and footer image count.
	*/
	function createUrlUploadHandler(uploadUrl) {
		return async (file) => {
			const resp = await fetch(uploadUrl, {
				method: "POST",
				headers: { "Content-Type": file.type || "application/octet-stream" },
				body: file
			});
			if (!resp.ok) {
				const text = await resp.text().catch(() => "");
				throw new Error(`Upload failed (${resp.status})${text ? `: ${text}` : ""}`);
			}
			const data = await resp.json();
			if (typeof data?.url !== "string" || !data.url) throw new Error("Upload endpoint did not return { url }");
			return data.url;
		};
	}
	/** Create the built-in image plugin. */
	function imagePlugin() {
		return {
			name: "image",
			defaultEnabled: true,
			buttons: { image: {
				label: "image",
				icon: "image",
				run(editor) {
					editor.getPlugin("image")?.openPopover();
				}
			} },
			setup(ctx) {
				const { editor, surface, root, toolbar } = ctx;
				let uploadOverride = null;
				let savedRange = null;
				let uploadAttempt = 0;
				let uploading = false;
				let statusLabel = null;
				let statusVars = {};
				const resolveUpload = () => {
					if (uploadOverride) return uploadOverride;
					if (typeof editor.onImageUpload === "function") return editor.onImageUpload;
					const uploadUrl = editor.getAttribute("upload-url");
					return uploadUrl ? createUrlUploadHandler(uploadUrl) : null;
				};
				const extension = createImageResizeExtension({
					saveUndoState: ctx.saveUndoState,
					focusSurface: ctx.focusSurface,
					saveSelection: ctx.saveSelection,
					setSelection: ctx.setSelection,
					insertImage: ctx.insertImage,
					onImagePaste: ctx.onImagePaste,
					onHTMLPaste: ctx.onHTMLPaste,
					surface,
					overlayHost: ctx.overlayHost,
					editorToolbar: toolbar,
					onChange: () => ctx.notifyChange(),
					onSelectChange: () => ctx.syncUI(),
					getUploadHandler: () => resolveUpload(),
					isEditable: () => ctx.isEditable(),
					canInsertImages: () => {
						if (ctx.isDisabled() || ctx.isReadOnly()) return false;
						if (editor.getAttribute("toolbar")?.trim() === "none") return true;
						return editor.toolbar.includes("image") || editor.getPlugins().includes("bubbleMenu") && editor.bubbleMenu.includes("image");
					},
					withInternalFocus: (fn) => ctx.withInternalFocus(fn),
					renderIcon: ctx.icon,
					t: ctx.t,
					onStatus: (msg) => {
						if (!uploading) ctx.setStatus(msg);
					}
				});
				ctx.onRefresh(() => extension.refreshLabels());
				const popover = document.createElement("dialog");
				popover.className = "ve-popover ve-form-popover";
				popover.setAttribute("popover", "auto");
				popover.setAttribute("data-image-popover", "");
				popover.innerHTML = `
        <div class="ve-popover-form" data-image-form>
          <h2 class="ve-popover-title" data-ve-text="insertImage"></h2>
          <fieldset class="ve-popover-fields">
            <label class="ve-field">
              <span data-ve-text="chooseImageFile"></span>
              <span class="ve-input ve-file-control">
                <span class="ve-file-button" data-ve-text="chooseFile"></span>
                <span class="ve-file-name" aria-hidden="true"></span>
                <input type="file" form="ve-no-form" class="ve-file-input" accept="image/*" />
              </span>
            </label>
            <div class="ve-divider-label" data-ve-text="orPasteUrl"></div>
            <label class="ve-field">
              <span data-ve-text="imageUrl"></span>
              <input type="text" form="ve-no-form" inputmode="url" class="ve-input" name="src" data-ve-placeholder="imageUrlPlaceholder" />
            </label>
            <label class="ve-field">
              <span data-ve-text="altText"></span>
              <input type="text" form="ve-no-form" class="ve-input" name="alt" data-ve-placeholder="altTextPlaceholder" />
            </label>
          </fieldset>
          <div class="ve-popover-status" role="status"></div>
          <div class="ve-popover-actions">
            <span class="ve-spacer"></span>
            <button type="button" class="ve-btn ve-btn--sm ve-btn--text" data-close-popover data-ve-text="cancel"></button>
            <button type="button" class="ve-btn ve-btn--sm ve-btn--primary ve-btn--text" data-insert-image data-ve-text="insert"></button>
          </div>
        </div>
      `;
				applyLabels(popover, ctx.t);
				labelResourcePopover(popover, popover.querySelector("h2"));
				root.append(popover);
				const fields = popover.querySelector("fieldset");
				const fileInput = popover.querySelector("input[type=\"file\"]");
				const fileName = popover.querySelector(".ve-file-name");
				const srcInput = popover.querySelector("input[name=\"src\"]");
				const altInput = popover.querySelector("input[name=\"alt\"]");
				const insertBtn = popover.querySelector("[data-insert-image]");
				const status = popover.querySelector("[role=status]");
				function syncFileName() {
					fileName.textContent = fileInput.files?.[0]?.name ?? ctx.t("noFileChosen");
				}
				function setStatusLabel(label, vars = {}) {
					statusLabel = label;
					statusVars = vars;
					status.textContent = label ? ctx.t(label, vars) : "";
				}
				ctx.onRefresh(() => {
					applyLabels(popover, ctx.t);
					syncFileName();
					if (statusLabel) status.textContent = ctx.t(statusLabel, statusVars);
					if (srcInput.validity.customError) srcInput.setCustomValidity(ctx.t("invalidImageUrl"));
					if (fileInput.validity.customError) fileInput.setCustomValidity(ctx.t("invalidImageFile"));
				});
				function resetUpload() {
					uploadAttempt++;
					uploading = fields.disabled = insertBtn.disabled = false;
					setStatusLabel(null);
				}
				function closePopover() {
					if (!popover.matches(":popover-open")) return;
					resetUpload();
					ctx.withInternalFocus(() => {
						ctx.hidePopover(popover);
						ctx.restoreSelection(savedRange);
						savedRange = null;
					});
				}
				bindResourceControls(popover, insertBtn, closePopover, async () => {
					if (uploading || !ctx.isEditable()) return;
					const file = fileInput.files?.[0];
					const src = srcInput.value.trim();
					const alt = altInput.value.trim();
					if (!file) {
						if (!isSafeUrl(src, "image") || !URL.canParse(src, surface.ownerDocument.baseURI)) {
							srcInput.setCustomValidity(ctx.t("invalidImageUrl"));
							srcInput.reportValidity();
							return;
						}
						closePopover();
						extension.insertImageUrl(src, alt);
						return;
					}
					if (!file.type.startsWith("image/")) {
						fileInput.setCustomValidity(ctx.t("invalidImageFile"));
						fileInput.reportValidity();
						return;
					}
					const attempt = ++uploadAttempt;
					const isCurrent = () => attempt === uploadAttempt && popover.matches(":popover-open");
					uploading = fields.disabled = insertBtn.disabled = true;
					setStatusLabel("uploading", { name: file.name });
					ctx.withInternalFocus(() => {
						if (savedRange) ctx.setSelection(savedRange);
					});
					const image = await extension.insertImageFile(file, {
						alt,
						shouldInsert: isCurrent
					});
					if (!isCurrent()) return;
					if (image) {
						savedRange = null;
						closePopover();
					} else {
						resetUpload();
						setStatusLabel("uploadFailed");
					}
				});
				popover.addEventListener("toggle", () => {
					if (!popover.matches(":popover-open")) {
						resetUpload();
						savedRange = null;
					}
				});
				fileInput.addEventListener("change", () => {
					fileInput.setCustomValidity("");
					srcInput.setCustomValidity("");
					if (fileInput.files?.length) srcInput.value = "";
					syncFileName();
					setStatusLabel(null);
				});
				srcInput.addEventListener("input", () => {
					srcInput.setCustomValidity("");
					fileInput.setCustomValidity("");
					if (srcInput.value) fileInput.value = "";
					syncFileName();
					setStatusLabel(null);
				});
				function openPopover() {
					if (!ctx.isEditable()) return;
					savedRange = ctx.saveSelection();
					resetUpload();
					fileInput.value = srcInput.value = altInput.value = "";
					syncFileName();
					fileInput.setCustomValidity("");
					srcInput.setCustomValidity("");
					ctx.showPopover(popover, toolbar.querySelector("[data-cmd=\"image\"]"));
					fileInput.focus({ preventScroll: true });
				}
				const findImageOnlyBlock = () => {
					const node = ctx.saveSelection()?.commonAncestorContainer;
					const block = (node instanceof Element ? node : node?.parentElement)?.closest("p, div, figure");
					if (!block || block === surface || !surface.contains(block)) return null;
					const imgs = block.querySelectorAll("img");
					if (imgs.length === 1 && !(block.textContent || "").trim()) return imgs[0];
					return null;
				};
				const alignImage = (align) => {
					const target = extension.getSelectedImage() || findImageOnlyBlock();
					if (!target) return false;
					if (!extension.getSelectedImage()) extension.selectImage(target);
					extension.applyAlignment(align);
					ctx.syncUI();
					return true;
				};
				ctx.onBeforeExec((command) => {
					if (!editor.getPlugins().includes("alignment")) return false;
					if (command === "alignLeft") return alignImage("left");
					if (command === "alignCenter") return alignImage("center");
					if (command === "alignRight") return alignImage("right");
					return false;
				});
				ctx.onActiveState(() => {
					if (!editor.getPlugins().includes("alignment")) return;
					const align = extension.getAlignment();
					if (align) return {
						alignLeft: align === "left",
						alignCenter: align === "center",
						alignRight: align === "right"
					};
				});
				ctx.onEditableChange(() => {
					if (!ctx.isEditable()) {
						resetUpload();
						extension.deselect();
						ctx.hidePopover(popover);
					}
				});
				return {
					api: {
						insertImage: (url, alt) => extension.insertImageUrl(url, alt),
						insertImageFile: (file) => extension.insertImageFile(file),
						openPopover,
						closePopover,
						selectImage: (img) => extension.selectImage(img),
						deselect: () => extension.deselect(),
						getSelectedImage: () => extension.getSelectedImage(),
						setAlignment: (align) => {
							if (extension.getSelectedImage()) extension.applyAlignment(align);
						},
						getAlignment: () => extension.getAlignment(),
						setWidth: (width) => extension.applyWidth(width),
						setUpload(handler) {
							uploadOverride = typeof handler === "function" ? handler : null;
						},
						unsetUpload() {
							uploadOverride = null;
						},
						getUpload: () => resolveUpload()
					},
					destroy() {
						resetUpload();
						ctx.hidePopover(popover);
						extension.destroy();
						popover.remove();
					}
				};
			}
		};
	}
	// src/plugins/link.ts
	/**
	* Built-in Link plugin: toolbar button, `Mod+K` shortcut, link popover,
	* click-on-link editing, Ctrl/Cmd+click opening, and `makeLink` / `removeLink` commands.
	*/
	/** Create the built-in link plugin. */
	function linkPlugin(options = {}) {
		const target = options.target ?? "_blank";
		const rel = options.rel ?? "noopener noreferrer";
		return {
			name: "link",
			defaultEnabled: true,
			shortcuts: { link: ["Mod+K"] },
			buttons: { link: {
				label: "link",
				icon: "link",
				isActive(editor) {
					return editor.isActive("link");
				},
				run(editor) {
					editor.getPlugin("link")?.openPopover();
				}
			} },
			commands: {
				makeLink: { run(editor, arg) {
					if (typeof arg === "string") editor.getPlugin("link")?.makeLink(arg);
				} },
				removeLink: { run(editor) {
					editor.getPlugin("link")?.removeLink();
				} }
			},
			setup(ctx) {
				const { surface, root, toolbar } = ctx;
				let savedRange = null;
				let linkRange = null;
				let editingLink = null;
				let stopOutsideClose = null;
				const linkPopover = document.createElement("dialog");
				linkPopover.className = "ve-popover ve-form-popover";
				linkPopover.setAttribute("popover", "auto");
				linkPopover.setAttribute("data-link-popover", "");
				linkPopover.innerHTML = `
        <div class="ve-popover-form" data-link-form>
          <h2 class="ve-popover-title"></h2>
          <label class="ve-field">
            <span data-ve-text="linkUrl"></span>
            <input type="text" form="ve-no-form" inputmode="url" class="ve-input" name="href" data-ve-placeholder="linkUrlPlaceholder" required />
          </label>
          <label class="ve-field" data-link-text-field>
            <span data-ve-text="linkText"></span>
            <input type="text" form="ve-no-form" class="ve-input" name="text" />
          </label>
          <div class="ve-popover-actions">
            <button type="button" class="ve-btn ve-btn--sm ve-btn--danger ve-btn--text" data-remove-link data-ve-text="removeLink" hidden></button>
            <span class="ve-spacer"></span>
            <button type="button" class="ve-btn ve-btn--sm ve-btn--text" data-close-popover data-ve-text="cancel"></button>
            <button type="button" class="ve-btn ve-btn--sm ve-btn--primary ve-btn--text" data-apply-link data-ve-text="apply"></button>
          </div>
        </div>
      `;
				applyLabels(linkPopover, ctx.t);
				root.append(linkPopover);
				const title = linkPopover.querySelector("h2");
				labelResourcePopover(linkPopover, title);
				const hrefInput = linkPopover.querySelector("input[name=\"href\"]");
				const textInput = linkPopover.querySelector("input[name=\"text\"]");
				const textField = linkPopover.querySelector("[data-link-text-field]");
				const applyBtn = linkPopover.querySelector("[data-apply-link]");
				const removeLinkBtn = linkPopover.querySelector("[data-remove-link]");
				ctx.onRefresh(() => {
					applyLabels(linkPopover, ctx.t);
					if (hrefInput.validity.customError) hrefInput.setCustomValidity(ctx.t("invalidLinkUrl"));
					if (linkPopover.matches(":popover-open")) title.textContent = ctx.t(editingLink ? "editLink" : "insertLink");
				});
				function getSelectedLink() {
					const node = ctx.saveSelection()?.commonAncestorContainer;
					const anchor = (node instanceof Element ? node : node?.parentElement)?.closest("a");
					return anchor && surface.contains(anchor) ? anchor : null;
				}
				function restoreLinkRange() {
					const range = linkRange;
					linkRange = null;
					if (range) {
						savedRange = null;
						try {
							ctx.setSelection(range);
							ctx.focusSurface();
							return;
						} catch {}
					}
					ctx.restoreSelection(savedRange);
					savedRange = null;
				}
				function makeLink(url) {
					if (!ctx.isEditable()) return;
					const href = url.trim();
					if (!href || !isSafeUrl(href, "link")) return;
					ctx.makeLink(href, {
						target,
						rel
					});
				}
				function removeLink() {
					if (!ctx.isEditable()) return;
					ctx.removeLink();
				}
				function closeLinkPopoverOutside(anchor) {
					stopOutsideClose?.();
					const onSelectionChange = () => {
						if (linkPopover.matches(":focus-within")) return;
						const node = ctx.saveSelection()?.startContainer;
						if (!node || !anchor.isConnected || !anchor.contains(node)) ctx.hidePopover(linkPopover);
					};
					const onToggle = (e) => {
						if (e.newState !== "closed") return;
						cleanup();
					};
					const cleanup = () => {
						document.removeEventListener("selectionchange", onSelectionChange);
						linkPopover.removeEventListener("toggle", onToggle);
						stopOutsideClose = null;
					};
					stopOutsideClose = cleanup;
					document.addEventListener("selectionchange", onSelectionChange);
					linkPopover.addEventListener("toggle", onToggle);
				}
				function openPopoverInternal({ anchor, focus = true } = {}) {
					if (!ctx.isEditable()) return;
					stopOutsideClose?.();
					const selection = ctx.saveSelection();
					savedRange = selection;
					const link = editingLink = anchor ?? getSelectedLink();
					linkRange = null;
					if (link) {
						const range = document.createRange();
						range.selectNodeContents(link);
						linkRange = range;
					}
					textInput.value = "";
					hrefInput.setCustomValidity("");
					hrefInput.value = link?.getAttribute("href") ?? "";
					title.textContent = ctx.t(link ? "editLink" : "insertLink");
					removeLinkBtn.hidden = !link;
					textField.hidden = Boolean(link || selection && !selection.collapsed);
					ctx.showPopover(linkPopover, anchor ?? toolbar.querySelector("[data-cmd=\"link\"]"));
					if (focus) requestAnimationFrame(() => {
						hrefInput.focus({ preventScroll: true });
						hrefInput.select();
					});
					else if (anchor) closeLinkPopoverOutside(anchor);
				}
				function closePopover() {
					stopOutsideClose?.();
					ctx.withInternalFocus(() => {
						ctx.hidePopover(linkPopover);
						linkRange = null;
						editingLink = null;
						ctx.restoreSelection(savedRange);
						savedRange = null;
					});
				}
				hrefInput.addEventListener("input", () => hrefInput.setCustomValidity(""));
				bindResourceControls(linkPopover, applyBtn, closePopover, () => {
					if (hrefInput.validity.valueMissing) hrefInput.setCustomValidity(ctx.t("invalidLinkUrl"));
					if (!hrefInput.reportValidity()) return;
					const href = hrefInput.value.trim();
					if (!isSafeUrl(href, "link") || !URL.canParse(href, surface.ownerDocument.baseURI)) {
						hrefInput.setCustomValidity(ctx.t("invalidLinkUrl"));
						hrefInput.reportValidity();
						return;
					}
					const label = textField.hidden ? "" : textInput.value.trim();
					const link = editingLink;
					ctx.withInternalFocus(() => {
						ctx.hidePopover(linkPopover);
						ctx.restoreSelection(savedRange);
						savedRange = null;
					});
					if (!link) ctx.makeLink(href, {
						target,
						rel,
						text: label
					});
					else if (surface.contains(link) && link.getAttribute("href") !== href) {
						ctx.saveUndoState();
						link.setAttribute("href", href);
						ctx.notifyChange();
					}
				});
				removeLinkBtn.addEventListener("click", () => {
					ctx.withInternalFocus(() => {
						ctx.hidePopover(linkPopover);
						restoreLinkRange();
					});
					removeLink();
				});
				linkPopover.addEventListener("toggle", () => {
					if (!linkPopover.matches(":popover-open")) {
						savedRange = linkRange = null;
						editingLink = null;
					}
				});
				const onSurfaceClick = (e) => {
					if (e.button !== 0 || ctx.isDisabled()) return;
					const anchor = e.target.closest?.("a[href]");
					if (!anchor || !surface.contains(anchor)) return;
					if (e.ctrlKey || e.metaKey) {
						e.preventDefault();
						const href = anchor.getAttribute("href") || "";
						if (isSafeUrl(href, "link")) window.open(href, "_blank", "noopener,noreferrer");
						return;
					}
					if (ctx.isReadOnly()) return;
					requestAnimationFrame(() => {
						const selection = document.getSelection();
						const node = selection?.anchorNode;
						if (!selection?.isCollapsed || !node || !anchor.isConnected || !anchor.contains(node)) return;
						openPopoverInternal({
							anchor,
							focus: false
						});
					});
				};
				surface.addEventListener("click", onSurfaceClick);
				ctx.onEditableChange(() => {
					if (!ctx.isEditable()) {
						stopOutsideClose?.();
						ctx.hidePopover(linkPopover);
					}
				});
				return {
					api: {
						openPopover: () => openPopoverInternal(),
						closePopover,
						makeLink,
						removeLink,
						getSelectedLink
					},
					destroy() {
						stopOutsideClose?.();
						ctx.hidePopover(linkPopover);
						surface.removeEventListener("click", onSurfaceClick);
						linkPopover.remove();
					}
				};
			}
		};
	}
	// src/extensions/find-replace.ts
	/**
	* Non-destructive Find & Replace extension powered by the native
	* CSS Custom Highlight API (`CSS.highlights` + `::highlight(...)`).
	* Highlights matches directly in the browser paint layer without mutating `contenteditable`.
	*/
	const SUPPORTS_HIGHLIGHTS = typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined";
	const allHighlights = SUPPORTS_HIGHLIGHTS ? new Highlight() : null;
	const activeHighlights = SUPPORTS_HIGHLIGHTS ? new Highlight() : null;
	function findRanges(surface, query) {
		const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
		const ranges = [];
		let nodes = [];
		function searchRun() {
			if (!nodes.length) return;
			const text = nodes.map((node) => node.data).join("");
			let index = 0;
			let offset = 0;
			for (const match of text.matchAll(pattern)) {
				while (offset + nodes[index].length <= match.index) offset += nodes[index++].length;
				const range = new Range();
				range.setStart(nodes[index], match.index - offset);
				const end = match.index + match[0].length;
				while (offset + nodes[index].length < end) offset += nodes[index++].length;
				range.setEnd(nodes[index], end - offset);
				ranges.push(range);
			}
			nodes = [];
		}
		function visit(parent) {
			for (const child of parent.childNodes) if (child instanceof Text) {
				if (child.length) nodes.push(child);
			} else if (child instanceof Element) {
				if (isLeaf(child) || child.getAttribute("contenteditable") === "false") searchRun();
				else if (isInline(child)) visit(child);
				else {
					searchRun();
					visit(child);
					searchRun();
				}
			}
		}
		visit(surface);
		searchRun();
		return ranges;
	}
	function replaceRange(range, replacement) {
		const start = range.startContainer;
		const offset = range.startOffset;
		let end = range.endContainer;
		if (range.endOffset === end.length) while (isInline(end)) {
			range.setEndAfter(end);
			if (end.nextSibling) break;
			end = end.parentNode;
		}
		if (!replacement && offset === 0) {
			let node = start;
			while (isInline(node)) {
				range.setStartBefore(node);
				if (node.previousSibling) break;
				node = node.parentNode;
			}
		}
		range.deleteContents();
		if (replacement) start.insertData(offset, replacement);
	}
	function createFindReplaceExtension({ surface, barSlot, saveUndoState, focusSurface, onContentChange, onChange, renderIcon = icon, t = defaultTranslate, isEditable = () => true, withInternalFocus = (fn) => fn() }) {
		const bar = document.createElement("div");
		bar.className = "ve-find-bar";
		bar.hidden = true;
		bar.innerHTML = `
    <div class="ve-find-row">
      <input type="search" form="ve-no-form" class="ve-input ve-input--sm" data-find-input data-ve-placeholder="findPlaceholder" data-ve-aria-label="findLabel" />
      <span class="ve-find-count" data-find-count></span>
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-action="prev" data-ve-title="previousMatch" data-ve-aria-label="previousMatch">↑</button>
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-action="next" data-ve-title="nextMatch" data-ve-aria-label="nextMatch">↓</button>
      <input type="text" form="ve-no-form" class="ve-input ve-input--sm" data-replace-input data-ve-placeholder="replacePlaceholder" data-ve-aria-label="replaceLabel" />
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-action="replace" data-ve-text="replace"></button>
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-action="replace-all" data-ve-text="replaceAll"></button>
      <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm" data-action="close" data-ve-title="close" data-ve-aria-label="close">${renderIcon("x", 14)}</button>
    </div>
  `;
		applyLabels(bar, t);
		barSlot.appendChild(bar);
		const findInput = bar.querySelector("[data-find-input]");
		const replaceInput = bar.querySelector("[data-replace-input]");
		const replaceBtn = bar.querySelector("[data-action=\"replace\"]");
		const replaceAllBtn = bar.querySelector("[data-action=\"replace-all\"]");
		const countEl = bar.querySelector("[data-find-count]");
		const zeroCount = () => t("matchCount", {
			current: 0,
			total: 0
		});
		countEl.textContent = zeroCount();
		function syncEditable() {
			const editable = isEditable();
			replaceInput.disabled = !editable;
			replaceBtn.disabled = !editable;
			replaceAllBtn.disabled = !editable;
		}
		syncEditable();
		let matches = [];
		let activeIndex = -1;
		let paintedActive;
		function refresh() {
			applyLabels(bar, t);
			countEl.textContent = matches.length ? t("matchCount", {
				current: activeIndex + 1,
				total: matches.length
			}) : zeroCount();
		}
		function clearHighlights() {
			for (const range of matches) allHighlights?.delete(range);
			if (paintedActive) activeHighlights?.delete(paintedActive);
			paintedActive = void 0;
		}
		function computeMatches() {
			clearHighlights();
			const query = findInput.value;
			matches = query ? findRanges(surface, query) : [];
			if (matches.length === 0) activeIndex = -1;
			else if (activeIndex < 0 || activeIndex >= matches.length) activeIndex = 0;
			paintHighlights();
		}
		function paintHighlights() {
			countEl.textContent = matches.length ? t("matchCount", {
				current: activeIndex + 1,
				total: matches.length
			}) : zeroCount();
			if (!allHighlights || !activeHighlights || matches.length === 0) return;
			for (const range of matches) allHighlights.add(range);
			CSS.highlights.set("ve-find", allHighlights);
			if (paintedActive) activeHighlights.delete(paintedActive);
			if (activeIndex >= 0 && matches[activeIndex]) {
				paintedActive = matches[activeIndex];
				activeHighlights.add(paintedActive);
				CSS.highlights.set("ve-find-active", activeHighlights);
				const rect = matches[activeIndex].getBoundingClientRect();
				if (rect.top < 0 || rect.bottom > window.innerHeight) matches[activeIndex].startContainer.parentElement?.scrollIntoView({
					block: "nearest",
					behavior: "smooth"
				});
			}
		}
		function step(delta) {
			if (!matches.length) return;
			activeIndex = (activeIndex + delta + matches.length) % matches.length;
			paintHighlights();
		}
		function replaceCurrent() {
			if (!isEditable() || activeIndex < 0 || !matches[activeIndex]) return;
			const replacement = replaceInput.value;
			saveUndoState();
			computeMatches();
			if (matches[activeIndex]) replaceRange(matches[activeIndex], replacement);
			surface.normalize();
			onChange?.();
			computeMatches();
		}
		function replaceAll() {
			if (!isEditable() || !matches.length) return;
			const replacement = replaceInput.value;
			saveUndoState();
			computeMatches();
			for (let i = matches.length - 1; i >= 0; i -= 1) replaceRange(matches[i], replacement);
			surface.normalize();
			onChange?.();
			computeMatches();
		}
		function open() {
			syncEditable();
			bar.hidden = false;
			const selected = window.getSelection()?.toString().trim();
			if (selected && !selected.includes("\n")) findInput.value = selected;
			computeMatches();
			findInput.focus();
			findInput.select();
		}
		function close() {
			withInternalFocus(() => {
				bar.hidden = true;
				clearHighlights();
				matches = [];
				activeIndex = -1;
				if (isEditable()) focusSurface();
				else surface.focus();
			});
		}
		function toggle() {
			if (bar.hidden) open();
			else close();
		}
		findInput.addEventListener("input", () => computeMatches());
		findInput.addEventListener("keydown", (e) => {
			if (e.key === "Enter") {
				e.preventDefault();
				if (e.isComposing || e.keyCode === 229) return;
				step(e.shiftKey ? -1 : 1);
			} else if (e.key === "Escape") {
				e.preventDefault();
				close();
			}
		});
		replaceInput.addEventListener("keydown", (e) => {
			if (e.key === "Enter") {
				e.preventDefault();
				if (e.isComposing || e.keyCode === 229) return;
				replaceCurrent();
			} else if (e.key === "Escape") {
				e.preventDefault();
				close();
			}
		});
		bar.addEventListener("click", (e) => {
			const btn = e.target.closest("button[data-action]");
			if (!btn) return;
			switch (btn.dataset.action) {
				case "prev":
					step(-1);
					break;
				case "next":
					step(1);
					break;
				case "replace":
					replaceCurrent();
					break;
				case "replace-all":
					replaceAll();
					break;
				case "close": close();
			}
		});
		const stopContentChange = onContentChange(() => {
			if (!bar.hidden && findInput.value) computeMatches();
		});
		return {
			name: "findReplace",
			open,
			close,
			toggle,
			syncEditable,
			refresh,
			destroy() {
				clearHighlights();
				stopContentChange();
				bar.remove();
			}
		};
	}
	// src/plugins/find.ts
	/** Create the built-in Find & Replace plugin. */
	function findPlugin() {
		return {
			name: "find",
			defaultEnabled: true,
			shortcuts: { find: ["Mod+F"] },
			buttons: { find: {
				label: "find",
				icon: "search",
				run(editor) {
					editor.getPlugin("find")?.toggle();
				}
			} },
			commands: { find: {
				allowReadOnly: true,
				run(editor) {
					editor.getPlugin("find")?.toggle();
				},
				onShortcut(editor) {
					editor.getPlugin("find")?.open();
				}
			} },
			setup(ctx) {
				const extension = createFindReplaceExtension({
					surface: ctx.surface,
					barSlot: ctx.barSlot,
					saveUndoState: ctx.saveUndoState,
					focusSurface: ctx.focusSurface,
					onContentChange: ctx.onContentChange,
					onChange: () => ctx.notifyChange(),
					renderIcon: ctx.icon,
					t: ctx.t,
					isEditable: () => ctx.isEditable(),
					withInternalFocus: (fn) => ctx.withInternalFocus(fn)
				});
				ctx.onEditableChange(() => extension.syncEditable());
				ctx.onRefresh(() => extension.refresh());
				return {
					api: {
						open: () => {
							if (!ctx.isDisabled()) extension.open();
						},
						close: () => extension.close(),
						toggle: () => {
							if (!ctx.isDisabled()) extension.toggle();
						}
					},
					destroy: () => extension.destroy()
				};
			}
		};
	}
	// src/extensions/bubble-menu.ts
	/**
	* Floating selection toolbar powered by native Popover API (`popover="manual"`)
	* and CSS Anchor Positioning (with automatic rect fallback).
	*/
	const SUPPORTS_ANCHOR = typeof CSS !== "undefined" && CSS.supports("(anchor-name: --a) and (position-area: block-start span-all) and (justify-self: anchor-center)");
	let anchorCounter = 0;
	/** Commands that open a popover or panel: the menu closes instead of following the selection. */
	const OPENS_UI = /* @__PURE__ */ new Set([
		"link",
		"image",
		"find"
	]);
	function createBubbleMenuExtension({ surface, overlayHost, editorToolbar, isImageSelected, label = "Text formatting", renderButtons, runCommand, syncButtons }) {
		const anchorName = `--ve-sel-anchor-${++anchorCounter}`;
		const anchor = document.createElement("div");
		anchor.className = "ve-virtual-anchor";
		if (SUPPORTS_ANCHOR) anchor.style.setProperty("anchor-name", anchorName);
		overlayHost.appendChild(anchor);
		const menu = document.createElement("div");
		menu.className = "ve-popover ve-bubble-menu";
		menu.setAttribute("popover", "manual");
		menu.setAttribute("role", "toolbar");
		menu.setAttribute("aria-label", label);
		if (SUPPORTS_ANCHOR) menu.style.setProperty("position-anchor", anchorName);
		let empty = false;
		let visible = false;
		let rafId = 0;
		function refresh() {
			const html = renderButtons().trim();
			empty = !html;
			menu.innerHTML = html;
			if (empty) hide();
		}
		refresh();
		overlayHost.appendChild(menu);
		menu.addEventListener("mousedown", (e) => {
			e.preventDefault();
		});
		menu.addEventListener("click", (e) => {
			const btn = e.target.closest("button[data-cmd]");
			const cmd = btn?.dataset.cmd;
			if (!cmd || btn?.disabled) return;
			if (OPENS_UI.has(cmd)) hide();
			runCommand(cmd);
			if (OPENS_UI.has(cmd)) return;
			syncButtons(menu);
			scheduleUpdate();
		});
		function show() {
			if (surface.closest("dialog.ve-fullscreen[open]")) return hide();
			if (!visible) {
				visible = true;
				try {
					if (!menu.matches(":popover-open")) menu.showPopover();
				} catch {
					menu.hidden = false;
				}
			}
		}
		function hide() {
			if (visible) {
				visible = false;
				try {
					if (menu.matches(":popover-open")) menu.hidePopover();
				} catch {
					menu.hidden = true;
				}
			}
		}
		function update() {
			if (empty || isImageSelected?.() || surface.closest("dialog.ve-fullscreen[open]")) {
				hide();
				return;
			}
			const sel = window.getSelection();
			if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
				hide();
				return;
			}
			const range = sel.getRangeAt(0);
			if (!surface.contains(range.commonAncestorContainer)) {
				hide();
				return;
			}
			const text = sel.toString();
			if (!text || !text.trim()) {
				hide();
				return;
			}
			const rect = range.getBoundingClientRect();
			if (!rect || rect.width === 0 && rect.height === 0) {
				hide();
				return;
			}
			syncButtons(menu);
			const touch = window.matchMedia("(pointer: coarse)").matches;
			const viewport = window.visualViewport;
			const vpLeft = viewport?.offsetLeft ?? 0;
			const vpWidth = viewport?.width ?? window.innerWidth;
			const gap = popupGutter(menu);
			const topEdge = (viewport?.offsetTop ?? 0) + gap;
			const bottomEdge = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) - gap;
			if (rect.bottom < topEdge || rect.top > bottomEdge) {
				hide();
				return;
			}
			show();
			if (centerMobilePopup(menu, surface)) return;
			menu.style.maxWidth = "";
			menu.style.maxHeight = "";
			let minTop = topEdge;
			if (editorToolbar && !editorToolbar.hidden) {
				const tbRect = editorToolbar.getBoundingClientRect();
				if (tbRect.height > 0 && tbRect.bottom > minTop && tbRect.top < rect.top) minTop = tbRect.bottom + 4;
			}
			if (SUPPORTS_ANCHOR && !touch) {
				menu.style.setProperty("position-anchor", anchorName);
				menu.style.top = "";
				menu.style.left = "";
				anchor.style.top = `${rect.top}px`;
				anchor.style.left = `${rect.left}px`;
				anchor.style.width = `${Math.max(1, rect.width)}px`;
				anchor.style.height = `${Math.max(1, rect.height)}px`;
				const menuHeight = menu.getBoundingClientRect().height || 38;
				const wouldOverlapAbove = rect.top - menuHeight - gap < minTop;
				const fitsBelow = rect.bottom + gap + menuHeight <= bottomEdge;
				menu.classList.toggle("is-flipped", wouldOverlapAbove && fitsBelow);
			} else {
				menu.style.removeProperty("position-anchor");
				menu.classList.remove("is-flipped");
				const menuRect = menu.getBoundingClientRect();
				let top = touch ? rect.bottom + 32 : rect.top - menuRect.height - gap;
				if (!touch && top < minTop) top = rect.bottom + gap;
				if (top < topEdge) top = rect.bottom + gap;
				top = Math.max(topEdge, Math.min(top, bottomEdge - menuRect.height));
				const minLeft = vpLeft + gap;
				const maxLeft = Math.max(minLeft, vpLeft + vpWidth - menuRect.width - gap);
				let left = rect.left + rect.width / 2 - menuRect.width / 2;
				left = Math.max(minLeft, Math.min(left, maxLeft));
				menu.style.top = `${Math.round(top)}px`;
				menu.style.left = `${Math.round(left)}px`;
			}
		}
		function scheduleUpdate() {
			cancelAnimationFrame(rafId);
			rafId = requestAnimationFrame(update);
		}
		const onBlur = () => hide();
		document.addEventListener("selectionchange", scheduleUpdate);
		window.addEventListener("scroll", scheduleUpdate, true);
		window.addEventListener("resize", scheduleUpdate);
		window.visualViewport?.addEventListener("resize", scheduleUpdate);
		window.visualViewport?.addEventListener("scroll", scheduleUpdate);
		surface.addEventListener("blur", onBlur);
		return {
			name: "bubbleMenu",
			hide,
			update: scheduleUpdate,
			refresh() {
				refresh();
				if (visible) syncButtons(menu);
			},
			destroy() {
				cancelAnimationFrame(rafId);
				hide();
				document.removeEventListener("selectionchange", scheduleUpdate);
				window.removeEventListener("scroll", scheduleUpdate, true);
				window.removeEventListener("resize", scheduleUpdate);
				window.visualViewport?.removeEventListener("resize", scheduleUpdate);
				window.visualViewport?.removeEventListener("scroll", scheduleUpdate);
				surface.removeEventListener("blur", onBlur);
				anchor.remove();
				menu.remove();
			}
		};
	}
	// src/plugins/bubble-menu.ts
	/** Create the built-in selection bubble menu plugin. */
	function bubbleMenuPlugin() {
		return {
			name: "bubbleMenu",
			defaultEnabled: true,
			setup(ctx) {
				const getItems = () => ctx.editor.bubbleMenu;
				const extension = createBubbleMenuExtension({
					surface: ctx.surface,
					overlayHost: ctx.overlayHost,
					editorToolbar: ctx.toolbar,
					isImageSelected: () => Boolean(ctx.editor.getPlugin("image")?.getSelectedImage()),
					label: ctx.t("bubbleMenu"),
					renderButtons: () => ctx.renderToolbarItems(getItems(), 14),
					runCommand: (name) => ctx.editor.exec(name),
					syncButtons: (menu) => ctx.syncButtons(menu)
				});
				const refresh = () => {
					extension.refresh();
					ctx.overlayHost.querySelector(".ve-bubble-menu")?.setAttribute("aria-label", ctx.t("bubbleMenu"));
				};
				ctx.onAttributeChange("bubble-menu", refresh);
				ctx.onRefresh(refresh);
				return {
					api: {
						setItems(items) {
							ctx.editor.bubbleMenu = items;
						},
						unsetItems() {
							ctx.editor.bubbleMenu = null;
						},
						getItems,
						hide: () => extension.hide(),
						update: () => extension.update()
					},
					destroy: () => extension.destroy()
				};
			}
		};
	}
	// src/extensions/mobile-fullscreen.ts
	const INTERNAL_EVENTS$1 = [
		"input",
		"change",
		"beforeinput",
		"submit",
		"invalid"
	];
	/** Reparent the existing editor chrome, never the form-associated custom element. */
	function createMobileFullscreenExtension({ host, root, surface, saveSelection, setSelection, focusSurface, t, getHTML, withInternalFocus = (fn) => fn(), onClose, isDisabled, isReadOnly }) {
		const mobile = window.matchMedia(MOBILE_EDITOR_QUERY);
		const dialog = document.createElement("dialog");
		dialog.className = "ve-fullscreen";
		dialog.setAttribute("data-ignore", "");
		const stopInternal = (event) => event.stopPropagation();
		for (const type of INTERNAL_EVENTS$1) dialog.addEventListener(type, stopInternal);
		const bar = document.createElement("div");
		bar.className = "ve-fullscreen-bar";
		const title = document.createElement("h1");
		const toggle = document.createElement("button");
		toggle.type = "button";
		toggle.setAttribute("form", "ve-no-form");
		toggle.className = "ve-btn ve-btn--text";
		bar.append(title, toggle);
		root.prepend(bar);
		const preview = document.createElement("div");
		preview.className = "ve-mobile-preview";
		preview.setAttribute("data-ignore", "");
		const content = document.createElement("div");
		content.className = "ve-prose ve-preview-content";
		const edit = document.createElement("button");
		edit.type = "button";
		edit.setAttribute("form", "ve-no-form");
		edit.className = "ve-btn ve-btn--text ve-preview-edit";
		edit.setAttribute("aria-haspopup", "dialog");
		preview.append(content, edit);
		root.before(preview);
		host.append(dialog);
		const toolbar = root.querySelector(".ve-toolbar");
		let slot = null;
		let destroyed = false;
		let openFrame = 0;
		let previewHTML = null;
		let previewPlaceholder = "";
		const viewport = window.visualViewport;
		const checkDisabled = () => isDisabled ? isDisabled() : host.hasAttribute("disabled") || host.matches(":disabled");
		const checkReadOnly = () => isReadOnly ? isReadOnly() : host.hasAttribute("readonly");
		const enabled = () => mobile.matches && !checkDisabled() && !checkReadOnly();
		function syncToolbarScroll() {
			if (!toolbar) return;
			if (!dialog.open) {
				toolbar.removeAttribute("data-scroll-left");
				toolbar.removeAttribute("data-scroll-right");
				return;
			}
			const overflow = toolbar.scrollWidth - toolbar.clientWidth > 1;
			toolbar.toggleAttribute("data-scroll-left", overflow && toolbar.scrollLeft > 1);
			toolbar.toggleAttribute("data-scroll-right", overflow && toolbar.scrollLeft + toolbar.clientWidth < toolbar.scrollWidth - 1);
		}
		function bookmark() {
			const range = saveSelection();
			if (!range) return () => {};
			const { startContainer, startOffset, endContainer, endOffset } = range;
			return () => {
				if (!surface.contains(startContainer) || !surface.contains(endContainer)) return;
				const restored = document.createRange();
				restored.setStart(startContainer, startOffset);
				restored.setEnd(endContainer, endOffset);
				setSelection(restored);
			};
		}
		function refresh() {
			title.textContent = t("editor");
			dialog.setAttribute("aria-label", t("editor"));
			toggle.textContent = t("done");
			edit.textContent = t("edit");
			edit.setAttribute("aria-label", `${t("edit")}: ${t("editor")}`);
			edit.disabled = checkDisabled() || checkReadOnly();
			if (dialog.open && !enabled()) dialog.close();
			if (dialog.open) {
				position();
				syncToolbarScroll();
			} else {
				syncToolbarScroll();
				const html = getHTML();
				const placeholder = host.getAttribute("placeholder") || t("placeholder");
				if (html !== previewHTML || placeholder !== previewPlaceholder) {
					previewHTML = html;
					previewPlaceholder = placeholder;
					const fragment = surface.ownerDocument.createDocumentFragment();
					for (const node of surface.childNodes) fragment.appendChild(node.cloneNode(true));
					for (const link of fragment.querySelectorAll("a")) link.removeAttribute("href");
					const empty = !fragment.textContent?.trim() && !fragment.querySelector("img, hr");
					content.replaceChildren(empty ? document.createTextNode(placeholder) : fragment);
					content.classList.toggle("is-empty", empty);
				}
			}
		}
		function position() {
			if (!dialog.open) return;
			dialog.style.top = `${viewport?.offsetTop ?? 0}px`;
			dialog.style.left = `${viewport?.offsetLeft ?? 0}px`;
			dialog.style.width = `${viewport?.width ?? window.innerWidth}px`;
			dialog.style.height = `${viewport?.height ?? window.innerHeight}px`;
			syncToolbarScroll();
		}
		function open() {
			if (destroyed || dialog.open || !enabled() || root.parentElement === dialog) return;
			withInternalFocus(() => {
				const restoreSelection = bookmark();
				slot = document.createComment("editor");
				root.before(slot);
				dialog.append(root);
				dialog.showModal();
				position();
				refresh();
				restoreSelection();
				focusSurface();
			});
			requestAnimationFrame(syncToolbarScroll);
			viewport?.addEventListener("resize", position);
			viewport?.addEventListener("scroll", position);
			window.addEventListener("resize", position);
		}
		function restore() {
			if (!slot) return;
			withInternalFocus(() => {
				const restoreSelection = bookmark();
				for (const popover of root.querySelectorAll(":popover-open")) popover.hidePopover();
				slot.replaceWith(root);
				slot = null;
				restoreSelection();
				viewport?.removeEventListener("resize", position);
				viewport?.removeEventListener("scroll", position);
				window.removeEventListener("resize", position);
				refresh();
				if (!destroyed) {
					if (enabled()) edit.focus({ preventScroll: true });
					else if (!checkDisabled()) surface.focus({ preventScroll: true });
				}
			});
			if (!destroyed) onClose?.();
		}
		function onToggle() {
			if (dialog.open) dialog.close();
			else open();
		}
		const onFocus = () => {
			cancelAnimationFrame(openFrame);
			openFrame = requestAnimationFrame(open);
		};
		let touch = null;
		const onTouchStart = (event) => {
			const point = event.touches[0];
			touch = event.touches.length === 1 ? {
				x: point.clientX,
				y: point.clientY
			} : null;
		};
		const onTouchMove = (event) => {
			if (!touch || event.touches.length !== 1) return;
			const point = event.touches[0];
			const dx = point.clientX - touch.x;
			const dy = point.clientY - touch.y;
			touch = {
				x: point.clientX,
				y: point.clientY
			};
			if (Math.abs(dx) >= Math.abs(dy)) return;
			let node = event.target instanceof Element ? event.target : null;
			while (node && node !== dialog) {
				if (/auto|scroll/.test(getComputedStyle(node).overflowY) && (dy > 0 ? node.scrollTop > 0 : node.scrollTop + node.clientHeight < node.scrollHeight - 1)) return;
				node = node.parentElement;
			}
			event.preventDefault();
		};
		toggle.addEventListener("click", onToggle);
		edit.addEventListener("click", open);
		surface.addEventListener("focus", onFocus);
		dialog.addEventListener("close", restore);
		mobile.addEventListener("change", refresh);
		dialog.addEventListener("touchstart", onTouchStart, { passive: true });
		dialog.addEventListener("touchmove", onTouchMove, { passive: false });
		toolbar?.addEventListener("scroll", syncToolbarScroll, { passive: true });
		refresh();
		return {
			refresh,
			get validationAnchor() {
				return enabled() && !dialog.open ? edit : surface;
			},
			focus() {
				if (!enabled()) return false;
				open();
				focusSurface();
				return true;
			},
			open,
			close() {
				if (dialog.open) dialog.close();
			},
			isOpen() {
				return dialog.open;
			},
			destroy() {
				destroyed = true;
				cancelAnimationFrame(openFrame);
				dialog.close();
				restore();
				toggle.removeEventListener("click", onToggle);
				edit.removeEventListener("click", open);
				surface.removeEventListener("focus", onFocus);
				mobile.removeEventListener("change", refresh);
				dialog.removeEventListener("close", restore);
				dialog.removeEventListener("touchstart", onTouchStart);
				dialog.removeEventListener("touchmove", onTouchMove);
				toolbar?.removeEventListener("scroll", syncToolbarScroll);
				for (const type of INTERNAL_EVENTS$1) dialog.removeEventListener(type, stopInternal);
				dialog.remove();
				bar.remove();
				preview.remove();
			}
		};
	}
	// src/plugins/mobile-fullscreen.ts
	/** Create the built-in mobile fullscreen plugin. */
	function mobileFullscreenPlugin() {
		return {
			name: "mobileFullscreen",
			setup(ctx) {
				const extension = createMobileFullscreenExtension({
					host: ctx.editor,
					root: ctx.root,
					surface: ctx.surface,
					saveSelection: ctx.saveSelection,
					setSelection: ctx.setSelection,
					focusSurface: ctx.focusSurface,
					t: ctx.t,
					getHTML: () => ctx.editor.getHTML(),
					withInternalFocus: (fn) => ctx.withInternalFocus(fn),
					onClose: () => ctx.commitChangeIfDirty(),
					isDisabled: () => ctx.isDisabled(),
					isReadOnly: () => ctx.isReadOnly()
				});
				ctx.onContentChange(() => extension.refresh());
				ctx.onEditableChange(() => extension.refresh());
				ctx.onRefresh(() => extension.refresh());
				ctx.onAttributeChange("placeholder", () => extension.refresh());
				ctx.onFocus(() => extension.focus());
				ctx.setValidationAnchor(() => extension.validationAnchor);
				return {
					api: {
						open: () => extension.open(),
						close: () => extension.close(),
						isOpen: () => extension.isOpen()
					},
					destroy() {
						ctx.setValidationAnchor(null);
						extension.destroy();
					}
				};
			}
		};
	}
	// src/plugins/editing.ts
	const groups = {
		inlineFormatting: [
			"bold",
			"italic",
			"underline",
			"strike",
			"code",
			"subscript",
			"superscript"
		],
		headings: [
			"paragraph",
			"h1",
			"h2",
			"h3"
		],
		lists: [
			"bulletList",
			"orderedList",
			"indent",
			"outdent"
		],
		blockquote: ["blockquote"],
		horizontalRule: ["hr"],
		alignment: [
			"alignLeft",
			"alignCenter",
			"alignRight"
		],
		clearFormatting: ["clearFormatting"],
		history: ["undo", "redo"]
	};
	const inputTypes = {
		inlineFormatting: [
			"formatBold",
			"formatItalic",
			"formatUnderline",
			"formatStrikeThrough",
			"formatSubscript",
			"formatSuperscript"
		],
		lists: [
			"insertUnorderedList",
			"insertUnoderedList",
			"insertOrderedList"
		],
		clearFormatting: ["formatRemove"],
		horizontalRule: ["insertHorizontalRule"],
		alignment: [
			"formatJustifyLeft",
			"formatJustifyCenter",
			"formatJustifyRight",
			"formatJustifyFull"
		]
	};
	function listSelection(range, root) {
		let list = range.commonAncestorContainer;
		while (list && list !== root && !/^[OU]L$/.test(list.nodeName)) list = list.parentNode;
		if (!list || list === root) return null;
		let start = range.startContainer === list ? list.childNodes[range.startOffset] : range.startContainer;
		while (start && start.parentNode !== list) start = start.parentNode;
		return start ? {
			list,
			start
		} : null;
	}
	/** Built-in editing features contribute their commands, toolbar buttons and shortcut defaults. */
	function editingPlugins() {
		return Object.entries(groups).map(([name, commands]) => {
			const runCommand = /* @__PURE__ */ new WeakMap();
			const run = (command, editor) => {
				runCommand.get(editor)?.(command);
			};
			const buttons = Object.fromEntries(commands.filter((command) => Object.hasOwn(BUILTIN_BUTTONS, command)).map((command) => {
				const definition = BUILTIN_BUTTONS[command];
				return [command, {
					label: definition.label,
					icon: definition.icon,
					run: (editor) => run(command, editor)
				}];
			}));
			return {
				name,
				defaultEnabled: true,
				buttons,
				commands: Object.fromEntries(commands.filter((command) => !Object.hasOwn(buttons, command)).map((command) => [command, { run: (editor) => run(command, editor) }])),
				shortcuts: Object.fromEntries(commands.filter((command) => command in DEFAULT_SHORTCUTS).map((command) => [command, DEFAULT_SHORTCUTS[command]])),
				inputTypes: inputTypes[name],
				setup(ctx) {
					runCommand.set(ctx.editor, ctx.runEditingCommand);
					if (name === "lists") {
						const listLevel = (indent) => (event, range) => {
							if (!ctx.isEditable()) return;
							const items = listSelection(range, ctx.surface);
							if (!items || indent && items.start === items.list.firstChild) return;
							event.preventDefault();
							ctx.changeListLevel(indent ? "indent" : "outdent", range);
						};
						ctx.onEditingKey("Tab", listLevel(true));
						ctx.onEditingKey("Shift+Tab", listLevel(false));
					}
					return () => {
						runCommand.delete(ctx.editor);
					};
				}
			};
		});
	}
	// src/vanilia-editor.ts
	registerBuiltinPlugins([
		...editingPlugins(),
		imagePlugin(),
		linkPlugin(),
		findPlugin(),
		bubbleMenuPlugin(),
		mobileFullscreenPlugin()
	]);
	/** Internal form/input events stopped at the Light DOM boundary so only normalized host events escape. */
	const INTERNAL_EVENTS = [
		"input",
		"change",
		"beforeinput",
		"submit",
		"invalid"
	];
	/** Events that would let Squire change a readonly surface. */
	const READONLY_BLOCKED_EVENTS = [
		"beforeinput",
		"paste",
		"cut",
		"drop",
		"keydown"
	];
	/** Keys Squire handles itself to change content. */
	const READONLY_BLOCKED_KEYS = /* @__PURE__ */ new Set([
		"Backspace",
		"Delete",
		"Enter",
		"Process",
		"Dead"
	]);
	const BaseHTMLElement = typeof HTMLElement !== "undefined" ? HTMLElement : class {};
	/**
	* A rich text editor that works as a form field.
	*
	* @tag vanilia-editor
	*
	* @attr {string} value - Initial HTML and form reset value. Overrides a child `<template>`. See [Content](/docs/content#initial-content).
	* @attr {string} placeholder - Text shown while the editor is empty. Overrides the `placeholder` label when nonempty.
	* @attr {string} upload-url - Image upload endpoint. Receives the raw file by `POST` and returns `{ "url": "..." }`.
	* @attr {"none"} shortcuts - `"none"` disables all Vanilia shortcuts, including custom ones.
	* @attr {string} toolbar - Button names in order, separated into groups with `|`. Use `none` to hide the toolbar.
	* @attr {string} bubble-menu - Layout of the menu over selected text. Use `none` to hide it.
	* @attr {"light" | "dark" | "auto"} theme
	* @attr {boolean} mobile-fullscreen - Opt in to fullscreen editing on narrow screens and short touch screens. Plugin settings can override it. See [Mobile editing](/docs/mobile#configuration).
	* @attr {string} plugins - Enable plugins by name, disable them with `-name`, or use `none` to start with none enabled.
	* @attr {string} form - ID of the associated form, if it is not the closest ancestor form. [`editor.form`](/docs/api#prop-form) reads the associated form. See [Forms](/docs/forms#submitting).
	*
	* @fires {Event} input - The content changed.
	* @fires {Event} change - The editor lost focus after its content changed.
	* @fires {CustomEvent<VaniliaEditorDetail>} ve:update - The content or the selection state changed. `detail` has the HTML, text, word and image counts, the active formats and undo state. See [Events](/docs/events).
	* @fires {CustomEvent<VaniliaEditorDetail>} editorupdate - The same event as `ve:update`, under a name that attribute-based frameworks (Datastar, Alpine.js) can use.
	*
	* @cssprop --ve-accent - Accent color: active buttons, focus rings and primary buttons. The soft, ring, border and hover shades derive from it.
	* @cssprop --ve-accent-contrast - Text on primary buttons.
	* @cssprop --ve-accent-soft - Default background of pressed buttons.
	* @cssprop --ve-accent-ring - Focus ring.
	* @cssprop --ve-accent-border - Default border of pressed buttons.
	* @cssprop --ve-accent-hover - Primary buttons on hover.
	* @cssprop --ve-button-pressed-bg - Background of pressed toolbar and floating formatting buttons. Defaults to `--ve-accent-soft`.
	* @cssprop --ve-button-pressed-text - Text and icon color of pressed toolbar and floating formatting buttons. Defaults to `--ve-accent`.
	* @cssprop --ve-button-pressed-border - Border color of pressed toolbar and floating formatting buttons. Defaults to `--ve-accent-border`.
	* @cssprop --ve-danger - Destructive actions and errors.
	* @cssprop --ve-danger-soft - Destructive buttons on hover.
	* @cssprop --ve-bg - Background of the editor frame, inputs and the fullscreen editor.
	* @cssprop --ve-surface-bg - Background of the editing area.
	* @cssprop --ve-chrome-bg - Background of the toolbar, find bar and footer.
	* @cssprop --ve-popover-bg - Background of popovers and the selection menu.
	* @cssprop --ve-popup-gutter - Minimum gutter between popovers and the viewport edges.
	* @cssprop --ve-border - Borders.
	* @cssprop --ve-border-strong - Borders of inputs, the upload button and horizontal rules.
	* @cssprop --ve-text - Text color.
	* @cssprop --ve-text-muted - Secondary text: placeholder, footer, hints.
	* @cssprop --ve-hover-bg - Buttons on hover.
	* @cssprop --ve-code-bg - Background of inline code and code blocks.
	* @cssprop --ve-shadow - Shadow of popovers and the selection menu.
	* @cssprop --ve-radius - Corner radius of the editor.
	* @cssprop --ve-radius-sm - Corner radius of buttons, inputs and code blocks.
	* @cssprop --ve-min-height - Minimum height of the editing area.
	* @cssprop --ve-max-height - Maximum height of the editing area; it scrolls beyond this.
	* @cssprop --ve-padding-x - Horizontal padding of the editing area.
	* @cssprop --ve-padding-y - Vertical padding of the editing area.
	* @cssprop --ve-font-size - Text size.
	* @cssprop --ve-line-height - Line height.
	* @cssprop --ve-font-sans - Text font.
	* @cssprop --ve-font-mono - Code font.
	* @cssprop --ve-highlight-bg - Find & replace matches.
	* @cssprop --ve-highlight-active-bg - The current find & replace match.
	* @cssprop --ve-highlight-active-text - Text of the current match.
	* @cssprop --ve-icon-size - Toolbar icon size.
	* @cssprop --ve-icon-size-sm - Icon size of small buttons, like the selection menu.
	* @cssprop --ve-icon-stroke - Icon stroke width.
	* @cssprop --ve-h1-size - Heading 1 size, in the editor and `.ve-prose`.
	* @cssprop --ve-h2-size - Heading 2 size.
	* @cssprop --ve-h3-size - Heading 3 size.
	* @cssprop --ve-h1-weight - Heading 1 weight.
	* @cssprop --ve-h2-weight - Heading 2 weight.
	* @cssprop --ve-h3-weight - Heading 3 weight.
	* @cssprop --ve-block-gap - Space between blocks.
	* @cssprop --ve-list-indent - List indentation.
	* @cssprop --ve-item-gap - Space between list items.
	* @cssprop --ve-link-color - Link color.
	*/
	var VaniliaEditorElement = class extends BaseHTMLElement {
		/** @internal */
		static formAssociated = true;
		static observedAttributes = [
			"placeholder",
			"disabled",
			"readonly",
			"required",
			"value",
			"upload-url",
			"toolbar",
			"bubble-menu",
			"shortcuts",
			"mobile-fullscreen",
			"plugins"
		];
		/** This editor's own setup; it wins over `vanilia.setup()` and the built-in defaults. */
		#layer = createLayer();
		#pluginIcons = /* @__PURE__ */ new Map();
		#pluginLabels = /* @__PURE__ */ new Map();
		#icon = (name, size) => icon(name, size, this.#layer.icons, this.#pluginIcons);
		#t = createTranslator(this.#layer.labels, this.#pluginLabels);
		#unsubscribers = [];
		#internals;
		#squire = null;
		#pluginInstances = /* @__PURE__ */ new Map();
		#pluginButtons = /* @__PURE__ */ new Map();
		#pluginCommands = /* @__PURE__ */ new Map();
		#pluginShortcuts = /* @__PURE__ */ new Map();
		#syncingPlugins = false;
		#pluginSyncQueued = false;
		#beforeExecHandlers = /* @__PURE__ */ new Set();
		#editingKeys = /* @__PURE__ */ new Set();
		#inactiveInputTypes = /* @__PURE__ */ new Set();
		#activeStateHandlers = /* @__PURE__ */ new Set();
		#editableChangeHandlers = /* @__PURE__ */ new Set();
		#selectionChangeHandlers = /* @__PURE__ */ new Set();
		#contentChangeHandlers = /* @__PURE__ */ new Set();
		#refreshHandlers = /* @__PURE__ */ new Set();
		#focusHandlers = /* @__PURE__ */ new Set();
		#validationAnchorFn = null;
		#metricSegments = /* @__PURE__ */ new Map();
		#root = null;
		#toolbar = null;
		#surface = null;
		#overlayHost = null;
		#findSlot = null;
		#statusEl = null;
		#initialHTML = "";
		/** The rendered default content; differing content means the user edited it. */
		#defaultHTML = "";
		#pendingValue = null;
		#stopPositioningPopover = null;
		#positionedPopover = null;
		#canUndo = false;
		#canRedo = false;
		#mounted = false;
		#waitingForParse = false;
		#uploadHandler = null;
		#formDisabled = false;
		#customValidity = "";
		#lastNotifiedHTML = null;
		#lastEmittedStateKey = null;
		#stateEventQueued = false;
		#hasFocus = false;
		#valueAtFocus = null;
		#suppressBlur = 0;
		constructor() {
			super();
			this.#internals = this.attachInternals();
			this.#internals.role = "group";
		}
		/** Upload hook, `async (file) => url`. Wins over [`upload-url`](/docs/attributes#attr-upload-url); the [image plugin's override](/docs/api#plugin-image-setUpload) wins over both. See [Image uploads](/docs/uploads). */
		get onImageUpload() {
			return this.#uploadHandler;
		}
		set onImageUpload(fn) {
			this.#uploadHandler = typeof fn === "function" ? fn : null;
		}
		/** Live content as HTML. Writing the current value again keeps the caret in place. The [`value` attribute](/docs/attributes#attr-value) sets the initial and reset content. See [Content](/docs/content#reading). */
		get value() {
			if (!this.#squire) return this.#pendingValue ?? this.getAttribute("value") ?? "";
			return this.getHTML();
		}
		set value(html) {
			const str = html == null ? "" : String(html);
			if (!this.#squire) {
				this.#pendingValue = str;
				return;
			}
			if (str === this.getHTML()) return;
			this.setHTML(str);
		}
		/**
		* The toolbar layout. Reads back the items in use, with `"|"` between groups. Set a layout string or array, `"none"` to hide it, or `null` for the default. See [Toolbar](/docs/toolbar).
		* @attr toolbar
		* @reflect
		*/
		get toolbar() {
			return this.#toolbarItems();
		}
		set toolbar(layout) {
			this.#reflectLayout("toolbar", layout);
		}
		/**
		* The layout of the menu over selected text. Same values as `toolbar`; `"none"` turns it off. See [Selection menu](/docs/selection-menu#javascript).
		* @attr bubble-menu
		* @reflect
		*/
		get bubbleMenu() {
			return this.#bubbleItems();
		}
		set bubbleMenu(layout) {
			this.#reflectLayout("bubble-menu", layout);
		}
		/**
		* `"light"` or `"dark"` pins the color scheme; `"auto"` follows the page's `color-scheme`. See [Styling & themes](/docs/styling#dark-mode).
		* @attr theme
		* @reflect
		* @default "auto"
		*/
		get theme() {
			const value = this.getAttribute("theme");
			return value === "light" || value === "dark" ? value : "auto";
		}
		set theme(scheme) {
			if (scheme === "light" || scheme === "dark") this.setAttribute("theme", scheme);
			else this.removeAttribute("theme");
		}
		/** The associated form, or `null`. Use the [`form` attribute](/docs/attributes#attr-form) to associate the editor by form ID. See [Forms](/docs/forms#submitting). */
		get form() {
			return this.#internals.form;
		}
		/**
		* Form field name. See [Forms](/docs/forms#submitting).
		* @attr name
		* @reflect
		*/
		get name() {
			return this.getAttribute("name") ?? "";
		}
		set name(value) {
			this.setAttribute("name", value);
		}
		/**
		* Turns editing off and leaves the editor out of form submission. See [Forms](/docs/forms#disabled-reset).
		* @attr disabled
		* @reflect
		* @default false
		*/
		get disabled() {
			return this.hasAttribute("disabled");
		}
		set disabled(value) {
			this.toggleAttribute("disabled", Boolean(value));
		}
		/**
		* Fails form validation while the editor has no text or image. See [Forms](/docs/forms#validation).
		* @attr required
		* @reflect
		* @default false
		*/
		get required() {
			return this.hasAttribute("required");
		}
		set required(value) {
			this.toggleAttribute("required", Boolean(value));
		}
		/**
		* Turns editing off but keeps the editor focusable, selectable and in form submission. See [Forms](/docs/forms#disabled-reset).
		* @attr readonly
		* @reflect
		* @default false
		*/
		get readOnly() {
			return this.hasAttribute("readonly");
		}
		set readOnly(value) {
			this.toggleAttribute("readonly", Boolean(value));
		}
		/** The form control type, `"vanilia-editor"`. */
		get type() {
			return this.localName || "vanilia-editor";
		}
		/** The `<label>` elements of the editor. */
		get labels() {
			return this.#internals.labels;
		}
		/** Whether the editor takes part in form validation. */
		get willValidate() {
			return !this.readOnly && this.#internals.willValidate;
		}
		/** The validity state, like a native field's. */
		get validity() {
			return this.#internals.validity;
		}
		/** The message shown when the editor is invalid. */
		get validationMessage() {
			return this.#internals.validationMessage;
		}
		/** Mark the editor invalid with a message, or valid again with `""`. */
		setCustomValidity(message) {
			this.#customValidity = String(message ?? "");
			this.#syncFormState();
		}
		/** Whether the editor is valid. Fires `invalid` when it isn't. */
		checkValidity() {
			return this.#internals.checkValidity();
		}
		/** Like `checkValidity()`, and shows the message to the user. */
		reportValidity() {
			return this.#internals.reportValidity();
		}
		/** @internal */
		connectedCallback() {
			this.#upgradeProperties();
			if (this.#mounted) {
				this.#syncFormState();
				return;
			}
			if (document.readyState === "loading") {
				if (!this.#waitingForParse) {
					this.#waitingForParse = true;
					document.addEventListener("DOMContentLoaded", () => {
						this.#waitingForParse = false;
						if (this.isConnected) this.connectedCallback();
					}, { once: true });
				}
				return;
			}
			if (this.#pendingValue !== null) {
				this.#initialHTML = this.#pendingValue;
				this.#pendingValue = null;
			} else if (this.hasAttribute("value")) this.#initialHTML = this.getAttribute("value") || "";
			else {
				const tpl = this.querySelector(":scope > template");
				this.#initialHTML = tpl ? tpl.innerHTML.trim() : this.innerHTML.trim();
			}
			this.#buildDOM();
			this.#initEditor();
			this.#mounted = true;
			const onHostClick = (e) => {
				if (e.target !== this || this.#isDisabled()) return;
				this.focus();
			};
			const onFocusIn = () => {
				if (!this.#hasFocus) {
					this.#hasFocus = true;
					this.#valueAtFocus = this.getHTML();
				}
			};
			const onFocusOut = (e) => {
				if (this.#suppressBlur > 0) return;
				const next = e.relatedTarget;
				if (next instanceof Node && this.contains(next)) return;
				if (!this.#hasFocus) return;
				this.#hasFocus = false;
				this.#commitChangeIfDirty();
			};
			this.addEventListener("click", onHostClick);
			this.addEventListener("focusin", onFocusIn);
			this.addEventListener("focusout", onFocusOut);
			this.#unsubscribers = [
				() => this.removeEventListener("click", onHostClick),
				() => this.removeEventListener("focusin", onFocusIn),
				() => this.removeEventListener("focusout", onFocusOut),
				onSetupChange(() => this.#refreshSetup()),
				onPluginsChange(() => this.#refreshSetup())
			];
			this.#refreshSetup();
			if (this.#initialHTML) this.setHTML(this.#initialHTML, { silent: true });
			this.#lastNotifiedHTML = this.getHTML();
			this.#defaultHTML = this.#lastNotifiedHTML;
			this.#applyEditableState();
			this.#syncFormState();
			this.#syncToolbar();
			this.#queueStateEvent();
		}
		/** @internal */
		disconnectedCallback() {
			if (this.#squire) this.#pendingValue = this.getHTML();
			this.#teardown();
		}
		/** @internal */
		attributeChangedCallback(name, oldVal, newVal) {
			if (!this.#mounted || oldVal === newVal) return;
			if (name === "placeholder") {
				this.#syncPlaceholder();
				this.#fireRefresh();
			} else if (name === "disabled" || name === "readonly") {
				this.#applyEditableState();
				this.#syncFormState();
			} else if (name === "required") this.#syncFormState();
			else if (name === "value") {
				if (newVal === oldVal) return;
				const pristine = this.getHTML() === this.#defaultHTML;
				this.#initialHTML = newVal ?? "";
				if (pristine) {
					this.setHTML(this.#initialHTML, { silent: true });
					this.#defaultHTML = this.getHTML();
				}
			} else if (name === "toolbar" || name === "bubble-menu" || name === "shortcuts") this.#renderButtons();
			else if (name === "plugins" || name === "mobile-fullscreen") this.#refreshSetup();
		}
		/** @internal */
		formDisabledCallback(disabled) {
			this.#formDisabled = disabled;
			this.#applyEditableState();
		}
		/** @internal */
		formResetCallback() {
			this.setHTML(this.#initialHTML || "");
			this.#defaultHTML = this.getHTML();
		}
		/** @internal */
		formStateRestoreCallback(state) {
			if (typeof state === "string") this.setHTML(state);
		}
		/** The content as clean HTML, `""` when empty. */
		getHTML() {
			if (!this.#squire) return this.#pendingValue || "";
			const normalized = normalizeExportHTML(this.#squire.getHTML());
			if (normalized === "<p><br></p>" || normalized === "<p></p>" || normalized === "<div><br></div>") return "";
			return normalized;
		}
		/** The content as HTML, indented for display. */
		getFormattedHTML() {
			return formatHTML(this.getHTML());
		}
		/** The content as plain text. */
		getText() {
			return (this.#surface?.textContent || "").trim();
		}
		/** Replace the content. `silent: true` skips the `input` event. */
		setHTML(html, { silent = false } = {}) {
			if (!this.#squire) {
				this.#pendingValue = html || "";
				return;
			}
			this.getPlugin("image")?.deselect();
			this.#squire.setHTML(html || "");
			this.#syncFormState();
			this.#syncToolbar();
			for (const handler of this.#contentChangeHandlers) handler();
			if (silent) {
				this.#lastNotifiedHTML = this.getHTML();
				this.#queueStateEvent();
			} else this.#emitUpdate();
		}
		/** Run a [command](/docs/commands), or the custom button of that name. `arg` is the URL for `makeLink`. */
		exec(command, arg) {
			if (!this.#squire || this.#isDisabled()) return;
			if (this.readOnly && !this.#allowsReadOnly(command)) return;
			for (const handler of this.#beforeExecHandlers) if (handler(command, arg)) {
				this.#syncToolbar();
				this.#queueStateEvent();
				return;
			}
			const button = this.#namedButton(command);
			if (button) {
				if (this.#safeCall(button, "isEnabled") === false) return;
				button.run(this);
				this.#syncToolbar();
				this.#queueStateEvent();
				return;
			}
			const cmd = this.#pluginCommands.get(command);
			if (cmd) {
				if (cmd.isEnabled && this.#safeCommand(cmd, "isEnabled") === false) return;
				cmd.run(this, arg);
				this.#syncToolbar();
				this.#queueStateEvent();
				return;
			}
		}
		/** Whether a format is active at the selection. `"heading"` takes an optional `{ level: 2 }`. */
		isActive(name, attrs) {
			return isActive(this.#squire, name, attrs);
		}
		/** Labels, icons, theme tokens, shortcuts, custom buttons and plugins for this editor. Same options as `vanilia.setup()`, and they win over it; each call merges. See [Configuration](/docs/setup). */
		setup(options = {}) {
			const theme = applySetup(this.#layer, options);
			if (theme) applyTokens(this.style, theme);
			this.#refreshSetup();
		}
		/** The shortcuts in effect, by command or button name: `{ bold: ["Mod+B"], ... }`. See [Keyboard shortcuts](/docs/shortcuts). */
		getShortcuts() {
			return Object.fromEntries(this.#effectiveShortcuts());
		}
		/** Insert an image at the cursor. Returns the `<img>`, or `null` for an unsafe URL. */
		insertImage(url, alt = "") {
			return this.getPlugin("image")?.insertImage(url, alt) ?? null;
		}
		/** Insert HTML at the cursor, replacing the selection. Sanitized like pasted content. */
		insertHTML(html) {
			if (!this.#squire) return;
			this.#squire.insertHTML(html);
			this.#afterChange();
		}
		/** Insert plain text at the cursor, replacing the selection. */
		insertText(text) {
			if (!this.#squire) return;
			this.#squire.insertPlainText(text, false);
			this.#afterChange();
		}
		/** The selected text, `""` when nothing is selected. */
		getSelectedText() {
			return this.#squire?.getSelectedText() ?? "";
		}
		/** Focus the editing area. */
		focus(options) {
			if (this.#isDisabled()) return;
			for (const handler of this.#focusHandlers) if (handler(options)) return;
			if (options || this.readOnly) this.#surface?.focus(options);
			else this.#squire?.focus();
		}
		/**
		* The live public API of an active plugin by name, e.g. `editor.getPlugin("image").setUpload(...)`.
		* `undefined` when the plugin is not active. Third-party plugins type their API by augmenting
		* `VaniliaPluginMap`.
		*/
		getPlugin(name) {
			return this.#pluginInstances.get(name)?.api;
		}
		/** Names of the plugins currently active on this editor. */
		getPlugins() {
			return [...this.#pluginInstances.keys()];
		}
		#upgradeProperties() {
			for (const prop of [
				"value",
				"name",
				"disabled",
				"required",
				"readOnly",
				"toolbar",
				"bubbleMenu",
				"theme",
				"onImageUpload"
			]) if (Object.prototype.hasOwnProperty.call(this, prop)) {
				const val = this[prop];
				delete this[prop];
				this[prop] = val;
			}
		}
		#isDisabled() {
			if (this.hasAttribute("disabled") || this.#formDisabled) return true;
			try {
				return this.matches(":disabled");
			} catch {
				return false;
			}
		}
		#allowsReadOnly(command) {
			return this.#pluginCommands.get(command)?.allowReadOnly === true;
		}
		#withInternalFocus(fn) {
			this.#suppressBlur += 1;
			try {
				return fn();
			} finally {
				this.#suppressBlur -= 1;
			}
		}
		#commitChangeIfDirty() {
			const current = this.getHTML();
			if (this.#valueAtFocus !== null && current !== this.#valueAtFocus) {
				this.#valueAtFocus = current;
				this.dispatchEvent(new Event("change", {
					bubbles: true,
					composed: true
				}));
			}
		}
		#buildDOM() {
			const root = document.createElement("div");
			root.className = "ve-root";
			root.setAttribute("data-ignore", "");
			const stopInternal = (e) => e.stopPropagation();
			for (const type of INTERNAL_EVENTS) root.addEventListener(type, stopInternal);
			const blockReadOnlyEdit = (e) => {
				if (!this.readOnly || !e.target.closest?.(".ve-surface")) return;
				if (e instanceof KeyboardEvent) {
					if (e.key === "Tab") {
						e.stopPropagation();
						return;
					}
					if (!(e.key.length === 1 && !e.ctrlKey && !e.metaKey) && !READONLY_BLOCKED_KEYS.has(e.key)) return;
				}
				e.preventDefault();
				e.stopPropagation();
			};
			const blockInactiveFormatting = (event) => {
				if (event instanceof InputEvent && this.#inactiveInputTypes.has(event.inputType) && this.#surface?.contains(event.target)) {
					event.preventDefault();
					event.stopPropagation();
				}
			};
			root.addEventListener("beforeinput", blockInactiveFormatting, true);
			for (const type of READONLY_BLOCKED_EVENTS) root.addEventListener(type, blockReadOnlyEdit, true);
			root.innerHTML = `
      <div class="ve-toolbar" role="toolbar" data-ve-aria-label="toolbar"></div>

      <div class="ve-find-slot"></div>

      <div class="ve-stage">
        <div
          class="ve-surface"
          role="textbox"
          aria-multiline="true"
          data-ve-aria-label="editor"
        ></div>
      </div>

      <div class="ve-footer">
        <span class="ve-status" data-status></span>
        <span class="ve-metrics" data-metrics></span>
      </div>
    `;
			this.replaceChildren(root);
			this.#root = root;
			this.#toolbar = root.querySelector(".ve-toolbar");
			this.#surface = root.querySelector(".ve-surface");
			this.#overlayHost = root.querySelector(".ve-stage");
			this.#findSlot = root.querySelector(".ve-find-slot");
			this.#statusEl = root.querySelector("[data-status]");
			applyLabels(root, this.#t);
			this.#syncPlaceholder();
			this.#renderToolbar();
			this.#bindToolbarEvents();
		}
		#initEditor() {
			const surface = this.#surface;
			const squire = new Squire(surface, {
				sanitizeToDOMFragment: (html) => sanitizeToDOMFragment(html, surface.ownerDocument),
				supportsRichHTML
			});
			this.#squire = squire;
			const onEditorMutate = () => this.#afterChange();
			const onSelectionState = () => {
				this.#syncToolbar();
				this.#queueStateEvent();
				this.#fireSelectionChange();
			};
			squire.addEventListener("input", onEditorMutate);
			squire.addEventListener("pathChange", onSelectionState);
			squire.addEventListener("select", onSelectionState);
			squire.addEventListener("cursor", onSelectionState);
			squire.addEventListener("undoStateChange", (e) => {
				const detail = e.detail;
				this.#canUndo = Boolean(detail?.canUndo);
				this.#canRedo = Boolean(detail?.canRedo);
				onSelectionState();
			});
		}
		#bindToolbarEvents() {
			const toolbar = this.#toolbar;
			toolbar.addEventListener("mousedown", (e) => {
				if (e.target.closest("button")) e.preventDefault();
			});
			toolbar.addEventListener("click", (e) => {
				const btn = e.target.closest("button[data-cmd]");
				if (!btn || btn.disabled) return;
				this.exec(btn.dataset.cmd);
			});
		}
		/** Whether a plugin is enabled on this editor, by name. */
		#isPluginEnabled(name, plugin, explicit, none) {
			if (explicit.has(name)) return explicit.get(name);
			if (none) return false;
			if (this.#layer.plugins.has(name)) return this.#layer.plugins.get(name);
			if (globalPluginStates.has(name)) return globalPluginStates.get(name);
			return plugin.defaultEnabled ?? (name === "mobileFullscreen" && this.hasAttribute("mobile-fullscreen"));
		}
		/** Reconcile the active plugins with the catalog and re-render. */
		#syncPlugins() {
			if (!this.#squire || !this.#root) return;
			if (this.#syncingPlugins) {
				if (!this.#pluginSyncQueued) {
					this.#pluginSyncQueued = true;
					queueMicrotask(() => {
						this.#pluginSyncQueued = false;
						if (this.#mounted) this.#refreshSetup();
					});
				}
				return;
			}
			this.#syncingPlugins = true;
			try {
				this.#reconcilePlugins();
			} finally {
				this.#syncingPlugins = false;
			}
		}
		#reconcilePlugins() {
			const squire = this.#squire;
			const catalog = getPluginCatalog();
			const tokens = parsePluginTokens(this.getAttribute("plugins"));
			const explicit = /* @__PURE__ */ new Map();
			let none = false;
			for (const token of tokens) if (token === "none") none = true;
			else if (token.startsWith("-")) explicit.set(token.slice(1), false);
			else explicit.set(token, true);
			const enabled = new Map([...catalog].filter(([name, plugin]) => this.#isPluginEnabled(name, plugin, explicit, none)));
			if (enabled.size === this.#pluginInstances.size && [...enabled].every(([name, plugin]) => this.#pluginInstances.get(name)?.plugin === plugin)) return;
			for (const [name, instance] of this.#pluginInstances) if (enabled.get(name) !== instance.plugin) {
				this.#pluginInstances.delete(name);
				instance.destroy();
			}
			if (this.#squire !== squire) return;
			squire.setAutoLink(enabled.has("link"));
			const applyResources = (plugins) => {
				this.#pluginIcons.clear();
				this.#pluginLabels.clear();
				for (const plugin of plugins) {
					if (plugin.icons) mergeIcons(this.#pluginIcons, plugin.icons);
					if (plugin.labels) mergeLabels(this.#pluginLabels, plugin.labels);
				}
			};
			applyResources(enabled.values());
			for (const [name, plugin] of enabled) if (!this.#pluginInstances.has(name)) {
				const instance = this.#mountPlugin(plugin);
				if (this.#squire !== squire) {
					instance?.destroy();
					return;
				}
				if (instance) this.#pluginInstances.set(name, instance);
			}
			squire.setAutoLink(this.#pluginInstances.has("link"));
			applyResources([...this.#pluginInstances.values()].map(({ plugin }) => plugin));
			this.#pluginButtons = /* @__PURE__ */ new Map();
			this.#pluginCommands = /* @__PURE__ */ new Map();
			this.#pluginShortcuts = /* @__PURE__ */ new Map();
			for (const { plugin } of this.#pluginInstances.values()) {
				for (const [buttonName, button] of Object.entries(plugin.buttons ?? {})) this.#pluginButtons.set(buttonName, {
					...button,
					name: buttonName
				});
				for (const [commandName, command] of Object.entries(plugin.commands ?? {})) this.#pluginCommands.set(commandName, command);
				for (const [shortcutName, keys] of parseShortcuts(plugin.shortcuts ?? {})) if (keys) this.#pluginShortcuts.set(shortcutName, keys);
			}
			this.#queueStateEvent();
		}
		#mountPlugin(plugin) {
			const engine = this.#squire;
			const surface = this.#surface;
			const subs = [];
			const controller = new AbortController();
			const subscribe = (set, handler) => {
				set.add(handler);
				const unsubscribe = () => set.delete(handler);
				subs.push(unsubscribe);
				return unsubscribe;
			};
			const listen = (type, handler) => {
				engine.addEventListener(type, handler);
				const unsubscribe = () => {
					engine.removeEventListener(type, handler);
				};
				subs.push(unsubscribe);
				return unsubscribe;
			};
			const isEditable = () => !controller.signal.aborted && !this.#isDisabled() && !this.readOnly;
			const ctx = {
				editor: this,
				root: this.#root,
				surface,
				overlayHost: this.#overlayHost,
				toolbar: this.#toolbar,
				barSlot: this.#findSlot,
				signal: controller.signal,
				sanitizeHTML: (html) => sanitizeToDOMFragment(html, surface.ownerDocument),
				runEditingCommand: (command) => {
					if (!isEditable()) return;
					execCommand(engine, command);
					this.#afterChange();
				},
				changeListLevel: (direction, range) => {
					if (!isEditable() || !surface.contains(range.commonAncestorContainer)) return;
					if (direction === "indent") engine.increaseListLevel(range);
					else engine.decreaseListLevel(range);
					this.#afterChange();
				},
				saveUndoState: () => {
					if (isEditable()) engine.saveUndoState();
				},
				insertImage: (src, { alt, style } = {}) => {
					if (!isEditable() || !isSafeUrl(src, "image")) return null;
					const attrs = {};
					if (alt !== void 0) attrs.alt = alt;
					if (style !== void 0) attrs.style = style;
					return engine.insertImage(src, attrs);
				},
				makeLink: (href, { target, rel, text } = {}) => {
					if (!isEditable() || !isSafeUrl(href, "link")) return;
					const attrs = {};
					if (target) attrs.target = target;
					if (rel) attrs.rel = rel;
					engine.makeLink(href, attrs, text);
					this.#afterChange();
				},
				removeLink: () => {
					if (!isEditable()) return;
					engine.removeLink();
					this.#afterChange();
				},
				onHTMLPaste: (handler) => listen("willPaste", (event) => {
					const { fragment } = event.detail;
					if (fragment && !event.defaultPrevented && handler(fragment) === false) event.preventDefault();
				}),
				onImagePaste: (handler) => listen("pasteImage", (event) => {
					const { clipboardData } = event.detail;
					for (const item of clipboardData.items) {
						if (!item.type.startsWith("image/")) continue;
						const file = item.getAsFile();
						if (!file) continue;
						handler(file);
						return;
					}
				}),
				icon: this.#icon,
				t: this.#t,
				isEditable,
				isDisabled: () => controller.signal.aborted || this.#isDisabled(),
				isReadOnly: () => this.readOnly,
				onEditingKey: (shortcut, handler) => subscribe(this.#editingKeys, {
					shortcut,
					handler
				}),
				withInternalFocus: (fn) => this.#withInternalFocus(fn),
				notifyChange: () => this.#afterChange(),
				syncUI: () => {
					this.#syncToolbar();
					this.#queueStateEvent();
				},
				commitChangeIfDirty: () => this.#commitChangeIfDirty(),
				setStatus: (message) => this.#setStatus(message),
				setMetric: (key, text) => this.#setMetric(`${plugin.name}:${key}`, text),
				renderToolbarItems: (items, iconSize = 16) => this.#renderItems(items, iconSize),
				syncButtons: (container) => this.#syncButtons(container),
				showPopover: (popover, anchor) => this.#showPopoverNearButton(popover, anchor ?? null),
				hidePopover: (popover) => this.#hidePopover(popover),
				saveSelection: () => engine.getSelection().cloneRange(),
				setSelection: (range) => {
					if (surface.contains(range.commonAncestorContainer)) engine.setSelection(range);
				},
				focusSurface: () => {
					engine.focus();
				},
				restoreSelection: (range) => this.#restoreRange(range),
				onBeforeExec: (handler) => subscribe(this.#beforeExecHandlers, handler),
				onActiveState: (handler) => subscribe(this.#activeStateHandlers, handler),
				onEditableChange: (handler) => subscribe(this.#editableChangeHandlers, handler),
				onSelectionChange: (handler) => subscribe(this.#selectionChangeHandlers, handler),
				onContentChange: (handler) => subscribe(this.#contentChangeHandlers, handler),
				onRefresh: (handler) => subscribe(this.#refreshHandlers, handler),
				onAttributeChange: (name, handler) => {
					const observer = new MutationObserver(([first]) => {
						const value = this.getAttribute(name);
						if (value !== first.oldValue) handler(value, first.oldValue);
					});
					observer.observe(this, {
						attributeFilter: [name],
						attributeOldValue: true
					});
					const unsubscribe = () => observer.disconnect();
					subs.push(unsubscribe);
					return unsubscribe;
				},
				onFocus: (handler) => subscribe(this.#focusHandlers, handler),
				setValidationAnchor: (getAnchor) => {
					subs.push(() => {
						if (this.#validationAnchorFn === getAnchor) this.#validationAnchorFn = null;
					});
					this.#validationAnchorFn = getAnchor;
				}
			};
			const cleanup = () => {
				controller.abort();
				for (const unsubscribe of subs) unsubscribe();
				for (const key of this.#metricSegments.keys()) if (key.startsWith(`${plugin.name}:`)) this.#metricSegments.delete(key);
			};
			try {
				const result = plugin.setup?.(ctx);
				return {
					plugin,
					api: typeof result === "object" ? result.api : void 0,
					destroy() {
						cleanup();
						try {
							if (typeof result === "function") result();
							else result?.destroy?.();
						} catch (error) {
							console.error(`[vanilia-editor] Plugin "${plugin.name}" cleanup failed`, error);
						}
					}
				};
			} catch (error) {
				cleanup();
				console.error(`[vanilia-editor] Plugin "${plugin.name}" setup failed`, error);
				return;
			}
		}
		#setStatus(message) {
			if (this.#statusEl) this.#statusEl.textContent = message || "";
		}
		#setMetric(key, text) {
			if (text) this.#metricSegments.set(key, text);
			else this.#metricSegments.delete(key);
			this.#syncToolbar();
		}
		#fireEditableChange() {
			for (const handler of this.#editableChangeHandlers) handler();
		}
		#fireSelectionChange() {
			for (const handler of this.#selectionChangeHandlers) handler();
		}
		/** Re-render after a `setup()` call: icons, labels, and plugin UI. */
		#refreshSetup() {
			if (!this.#mounted) return;
			this.#syncPlugins();
			this.#inactiveInputTypes.clear();
			for (const [name, plugin] of getPluginCatalog()) {
				if (this.#pluginInstances.has(name)) continue;
				for (const inputType of plugin.inputTypes ?? []) this.#inactiveInputTypes.add(inputType);
			}
			for (const { plugin } of this.#pluginInstances.values()) for (const inputType of plugin.inputTypes ?? []) this.#inactiveInputTypes.delete(inputType);
			this.#refreshIcons();
			this.#refreshLabels();
		}
		#refreshIcons() {
			if (!this.#root) return;
			for (const el of this.#root.querySelectorAll("[data-icon]")) el.outerHTML = this.#icon(el.dataset.icon ?? "", Number(el.dataset.size) || 16);
		}
		#hidePopover(popoverEl) {
			if (this.#positionedPopover === popoverEl) this.#stopPositioningPopover?.();
			try {
				if (popoverEl.matches(":popover-open")) popoverEl.hidePopover();
			} catch {
				popoverEl.hidden = true;
			}
		}
		#restoreRange(range) {
			if (range && this.#squire) try {
				this.#squire.setSelection(range).focus();
			} catch {
				this.#squire.focus();
			}
		}
		#selectionElement() {
			const node = this.#squire?.getSelection()?.commonAncestorContainer;
			if (!node) return null;
			return node instanceof Element ? node : node.parentElement;
		}
		#showPopoverNearButton(popoverEl, btnEl) {
			this.#stopPositioningPopover?.();
			this.#positionedPopover = popoverEl;
			try {
				if (!popoverEl.matches(":popover-open")) popoverEl.showPopover();
			} catch {
				popoverEl.hidden = false;
			}
			const viewport = window.visualViewport;
			const position = () => {
				if (this.#root && centerMobilePopup(popoverEl, this.#root)) return;
				const gap = popupGutter(popoverEl);
				const topEdge = (viewport?.offsetTop ?? 0) + gap;
				const leftEdge = (viewport?.offsetLeft ?? 0) + gap;
				const height = Math.max(0, (viewport?.height ?? window.innerHeight) - 2 * gap);
				const width = Math.max(0, (viewport?.width ?? window.innerWidth) - 2 * gap);
				popoverEl.style.maxHeight = `${height}px`;
				popoverEl.style.maxWidth = `${width}px`;
				const bRect = btnEl?.getClientRects().length ? btnEl.getBoundingClientRect() : this.#selectionRect();
				if (!bRect) return;
				const { offsetHeight, offsetWidth } = popoverEl;
				let top = bRect.bottom + gap;
				if (top + offsetHeight > topEdge + height) top = bRect.top - offsetHeight - gap;
				top = Math.max(topEdge, Math.min(top, topEdge + height - offsetHeight));
				const left = Math.max(leftEdge, Math.min(bRect.left, leftEdge + width - offsetWidth));
				popoverEl.style.top = `${Math.round(top)}px`;
				popoverEl.style.left = `${Math.round(left)}px`;
			};
			const onToggle = (event) => {
				if (event.newState === "closed") this.#stopPositioningPopover?.();
			};
			const resizeObserver = new ResizeObserver(position);
			resizeObserver.observe(popoverEl);
			if (this.#root) resizeObserver.observe(this.#root);
			this.#stopPositioningPopover = () => {
				resizeObserver.disconnect();
				viewport?.removeEventListener("resize", position);
				viewport?.removeEventListener("scroll", position);
				window.removeEventListener("resize", position);
				window.removeEventListener("scroll", position, true);
				popoverEl.removeEventListener("toggle", onToggle);
				this.#stopPositioningPopover = null;
				this.#positionedPopover = null;
			};
			viewport?.addEventListener("resize", position);
			viewport?.addEventListener("scroll", position);
			window.addEventListener("resize", position);
			window.addEventListener("scroll", position, true);
			popoverEl.addEventListener("toggle", onToggle);
			position();
		}
		#selectionRect() {
			const range = this.#squire?.getSelection();
			const rects = range?.getClientRects();
			const rect = rects?.length ? rects[rects.length - 1] : range?.getBoundingClientRect();
			if (rect && (rect.width || rect.height)) return rect;
			return this.#surface?.getBoundingClientRect() || null;
		}
		#getActiveAlignment() {
			if (!this.#surface) return null;
			const block = this.#selectionElement()?.closest("p, div, h1, h2, h3, h4, h5, h6, li, blockquote");
			if (!block || !this.#surface.contains(block)) return null;
			if (block.style.textAlign) return block.style.textAlign;
			if (block.classList.contains("align-center")) return "center";
			if (block.classList.contains("align-right")) return "right";
			if (block.classList.contains("align-left")) return "left";
			return null;
		}
		#getActiveState() {
			const activeAlign = this.#getActiveAlignment();
			const state = {
				...getActiveState(this.#squire),
				alignLeft: activeAlign === "left",
				alignCenter: activeAlign === "center",
				alignRight: activeAlign === "right"
			};
			for (const handler of this.#activeStateHandlers) Object.assign(state, handler(state) ?? {});
			return state;
		}
		#reflectLayout(attr, layout) {
			if (layout == null) {
				this.removeAttribute(attr);
				return;
			}
			const value = typeof layout === "string" ? layout : layout.join(" ");
			this.setAttribute(attr, value.trim() === "" ? "none" : value);
		}
		/** The toolbar layout in use: the `toolbar` attribute, or the default plus custom buttons. */
		#toolbarItems() {
			const explicit = toItems(this.getAttribute("toolbar"));
			if (explicit) return explicit;
			const custom = [.../* @__PURE__ */ new Set([
				...globalButtons.keys(),
				...this.#layer.buttons.keys(),
				...this.#pluginButtons.keys()
			])].filter((name) => !DEFAULT_TOOLBAR.includes(name));
			return custom.length ? [
				...DEFAULT_TOOLBAR,
				"|",
				...custom
			] : [...DEFAULT_TOOLBAR];
		}
		#bubbleItems() {
			return toItems(this.getAttribute("bubble-menu")) ?? [...DEFAULT_BUBBLE_MENU];
		}
		/** A button by name: this editor's setup, `vanilia.setup()`, then active plugins. */
		#namedButton(name) {
			return this.#layer.buttons.get(name) ?? globalButtons.get(name) ?? this.#pluginButtons.get(name);
		}
		/** Call a custom button's optional hook; errors are logged instead of breaking the editor. */
		#safeCall(button, hook) {
			try {
				return button[hook]?.(this);
			} catch (err) {
				console.error(`[vanilia-editor] ${hook}() of button "${button.name}" failed`, err);
				return;
			}
		}
		/** Call a plugin command's optional hook; errors are logged instead of breaking the editor. */
		#safeCommand(cmd, hook) {
			try {
				return cmd[hook]?.(this);
			} catch (err) {
				console.error(`[vanilia-editor] ${hook}() of a plugin command failed`, err);
				return;
			}
		}
		/** Markup for a layout: groups of buttons split by `|`, unknown names skipped. */
		#renderItems(items, size) {
			const groups = [[]];
			for (const item of items) if (item === "|") groups.push([]);
			else {
				const html = this.#renderButton(item, size);
				if (html) groups[groups.length - 1].push(html);
			}
			return groups.filter((group) => group.length).map((group) => `<div class="ve-btn-group">${group.join("")}</div>`).join(`<span class="ve-sep"></span>`);
		}
		#renderButton(name, size) {
			const small = size < 16 ? " ve-btn--sm" : "";
			const custom = this.#namedButton(name);
			if (!custom) return "";
			const iconHTML = !custom.icon ? "" : custom.icon.includes("<") ? `<span class="ve-icon ve-icon--custom" aria-hidden="true">${custom.icon}</span>` : this.#icon(custom.icon, size);
			const labelKey = `button.${name}.label`;
			const translatedLabel = this.#t(labelKey);
			const label = translatedLabel === labelKey ? custom.label : translatedLabel;
			const translatedText = custom.text ? this.#t(`button.${name}.text`) : "";
			const buttonText = custom.text ? translatedText && translatedText !== `button.${name}.text` ? translatedText : custom.text : "";
			const text = buttonText ? `<span class="ve-btn-text">${escapeAttr(buttonText)}</span>` : "";
			const featureButton = this.#pluginButtons.get(name) === custom && BUTTON_NAMES.includes(name);
			const accessibleLabel = featureButton ? this.#t(custom.label) : label;
			return this.#buttonMarkup({
				name,
				label: accessibleLabel,
				shortcut: this.#shortcutFor(name),
				iconHTML: iconHTML + text,
				className: `ve-btn${small}${custom.text ? " ve-btn--text" : ""}${featureButton ? "" : " ve-btn--custom"}`
			});
		}
		#buttonMarkup(b) {
			const title = b.shortcut ? this.#t("shortcutTitle", {
				label: b.label,
				shortcut: formatShortcut(b.shortcut, this.#t)
			}) : b.label;
			const keys = b.shortcut ? ` aria-keyshortcuts="${escapeAttr(ariaShortcut(b.shortcut))}"` : "";
			return `<button type="button" form="ve-no-form" class="${b.className}" data-cmd="${escapeAttr(b.name)}" title="${escapeAttr(title)}" aria-label="${escapeAttr(b.label)}"${keys}>${b.iconHTML}</button>`;
		}
		#renderToolbar() {
			const toolbar = this.#toolbar;
			if (!toolbar) return;
			toolbar.innerHTML = this.#renderItems(this.#toolbarItems(), 16);
			toolbar.hidden = !toolbar.querySelector("button");
			this.#syncButtons(toolbar);
		}
		/** Re-render the toolbar and the selection menu (layout, label or button changes). */
		#renderButtons() {
			if (!this.#mounted) return;
			this.#renderToolbar();
			this.#fireRefresh();
			this.#bindShortcuts();
		}
		#boundKeys = [];
		/**
		* The shortcuts in effect, by command or button name. Lookup order: this editor's
		* setup, `vanilia.setup()`, a button's own `shortcut`, then active plugins.
		* Empty when the `shortcuts` attribute is `"none"`.
		*/
		#effectiveShortcuts() {
			const result = /* @__PURE__ */ new Map();
			if (this.getAttribute("shortcuts") === "none") return result;
			for (const [name, keys] of this.#pluginShortcuts) result.set(name, [...keys]);
			const custom = new Map([
				...this.#pluginButtons,
				...globalButtons,
				...this.#layer.buttons
			]);
			for (const [name, button] of custom) if (button.shortcut) result.set(name, typeof button.shortcut === "string" ? [button.shortcut] : [...button.shortcut]);
			for (const [name, keys] of globalShortcuts) result.set(name, [...keys]);
			for (const [name, keys] of this.#layer.shortcuts) result.set(name, [...keys]);
			for (const [name, keys] of result) if (!keys.length || !this.#namedButton(name) && !this.#pluginCommands.has(name)) result.delete(name);
			return result;
		}
		/** First shortcut of a command or button, for its tooltip. */
		#shortcutFor(name) {
			return this.#effectiveShortcuts().get(name)?.[0];
		}
		/**
		* Bind the shortcut map. Squire's own defaults are replaced first: keys the browser
		* would edit with (bold, undo, ...) are blocked, the rest fall through to the browser.
		*/
		#bindShortcuts() {
			const squire = this.#squire;
			if (!squire) return;
			const block = (event) => event.preventDefault();
			const reset = (key) => squire.setKeyHandler(key, NATIVE_EDITING_KEYS.has(key) ? block : null);
			for (const key of this.#boundKeys) reset(key);
			for (const key of SQUIRE_DEFAULT_KEYS.flatMap(squireKeys)) reset(key);
			reset("Tab");
			reset("Shift-Tab");
			this.#boundKeys = [];
			if (!this.#pluginInstances.has("history") && this.getAttribute("shortcuts") !== "none") for (const [command, method] of [["undo", "undo"], ["redo", "redo"]]) {
				if (globalShortcuts.has(command) || this.#layer.shortcuts.has(command)) continue;
				if (this.#namedButton(command) || this.#pluginCommands.has(command)) continue;
				for (const key of (DEFAULT_SHORTCUTS[command] ?? []).flatMap(squireKeys)) {
					squire.setKeyHandler(key, (event) => {
						if (this.#isDisabled() || this.readOnly) return;
						event.preventDefault();
						squire[method]();
					});
					this.#boundKeys.push(key);
				}
			}
			for (const { shortcut, handler } of this.#editingKeys) for (const key of squireKeys(shortcut)) {
				squire.setKeyHandler(key, handler);
				this.#boundKeys.push(key);
			}
			for (const [name, shortcuts] of this.#effectiveShortcuts()) {
				const button = this.#namedButton(name);
				const cmd = this.#pluginCommands.get(name);
				if (!button && !cmd) continue;
				for (const key of shortcuts.flatMap(squireKeys)) {
					squire.setKeyHandler(key, (event) => {
						if (this.#isDisabled() || this.readOnly && !this.#allowsReadOnly(name)) return;
						if (cmd?.onShortcut && this.#safeCommand(cmd, "isEnabled") === false) return;
						event.preventDefault();
						if (cmd?.onShortcut) cmd.onShortcut(this);
						else this.exec(name);
					});
					this.#boundKeys.push(key);
				}
			}
		}
		/** Pressed and disabled state of the buttons in `container`. */
		#syncButtons(container) {
			const editorDisabled = this.#isDisabled();
			const editorReadOnly = this.readOnly;
			const active = this.#squire ? this.#getActiveState() : null;
			for (const btn of container.querySelectorAll("button[data-cmd]")) {
				const cmd = btn.dataset.cmd ?? "";
				let isOn;
				let enabled = true;
				const custom = this.#namedButton(cmd);
				if (custom) {
					isOn = custom.isActive ? this.#safeCall(custom, "isActive") : void 0;
					if (isOn === void 0 && active && cmd in active) isOn = active[cmd];
					enabled = this.#safeCall(custom, "isEnabled") !== false;
				} else if (active && cmd in active) isOn = active[cmd];
				if (cmd === "undo") enabled = this.#canUndo;
				if (cmd === "redo") enabled = this.#canRedo;
				btn.disabled = editorDisabled || editorReadOnly && !this.#allowsReadOnly(cmd) || !enabled;
				if (isOn !== void 0) {
					btn.classList.toggle("is-active", isOn);
					btn.setAttribute("aria-pressed", String(isOn));
				}
			}
		}
		#syncPlaceholder() {
			if (this.#surface) this.#surface.dataset.placeholder = this.getAttribute("placeholder") || this.#t("placeholder");
		}
		#refreshLabels() {
			if (!this.#root) return;
			applyLabels(this.#root, this.#t);
			this.#syncPlaceholder();
			this.#renderButtons();
			this.#syncToolbar();
			this.#syncFormState();
		}
		#fireRefresh() {
			for (const handler of this.#refreshHandlers) handler();
		}
		#afterChange() {
			this.#syncFormState();
			this.#syncToolbar();
			this.#emitUpdate();
			for (const handler of this.#contentChangeHandlers) handler();
		}
		#syncToolbar() {
			if (!this.#toolbar || !this.#squire) return;
			this.#syncButtons(this.#toolbar);
			const text = this.getText();
			const hasImg = Boolean(this.#surface?.querySelector("img"));
			const isEmpty = !text && !hasImg;
			this.#surface?.toggleAttribute("data-empty", isEmpty);
			const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
			const metricsEl = this.#root?.querySelector("[data-metrics]");
			if (metricsEl) {
				const imgCount = this.#surface?.querySelectorAll("img").length || 0;
				const parts = [this.#t("wordCount", { count: words })];
				if (imgCount) parts.push(this.#t("imageCount", { count: imgCount }));
				for (const text of this.#metricSegments.values()) if (text) parts.push(text);
				metricsEl.textContent = parts.join(" · ");
			}
		}
		#syncFormState() {
			const html = this.getHTML();
			this.#internals.setFormValue(html, html);
			const anchor = this.#validationAnchorFn?.() ?? this.#surface ?? void 0;
			if (this.readOnly) {
				this.#internals.setValidity({});
				return;
			}
			if (this.#customValidity) {
				this.#internals.setValidity({ customError: true }, this.#customValidity, anchor);
				return;
			}
			const isRequired = this.hasAttribute("required");
			const hasContent = Boolean(this.getText() || this.#surface?.querySelector("img"));
			if (isRequired && !hasContent) this.#internals.setValidity({ valueMissing: true }, this.#t("valueMissing"), anchor);
			else this.#internals.setValidity({});
		}
		#applyEditableState() {
			if (!this.#surface || !this.#toolbar) return;
			const disabled = this.#isDisabled();
			const readOnly = this.readOnly;
			this.#surface.setAttribute("contenteditable", disabled || readOnly ? "false" : "true");
			if (!disabled && readOnly) {
				this.#surface.setAttribute("aria-readonly", "true");
				this.#surface.setAttribute("tabindex", "0");
			} else {
				this.#surface.removeAttribute("aria-readonly");
				this.#surface.removeAttribute("tabindex");
			}
			this.#root?.classList.toggle("is-disabled", disabled);
			this.#root?.classList.toggle("is-readonly", !disabled && readOnly);
			this.#syncButtons(this.#toolbar);
			this.#fireEditableChange();
		}
		#buildDetail() {
			const text = this.getText();
			const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
			const images = this.#surface?.querySelectorAll("img").length || 0;
			return {
				html: this.getHTML(),
				text,
				words,
				images,
				active: this.#getActiveState(),
				canUndo: this.#canUndo,
				canRedo: this.#canRedo
			};
		}
		#queueStateEvent() {
			if (this.#stateEventQueued) return;
			this.#stateEventQueued = true;
			queueMicrotask(() => {
				this.#stateEventQueued = false;
				if (!this.#mounted || !this.#squire) return;
				this.#emitStateEvent();
			});
		}
		#emitStateEvent() {
			const detail = this.#buildDetail();
			const key = JSON.stringify(detail);
			if (key === this.#lastEmittedStateKey) return;
			this.#lastEmittedStateKey = key;
			this.dispatchEvent(new CustomEvent("ve:update", {
				detail,
				bubbles: true,
				composed: true
			}));
			this.dispatchEvent(new CustomEvent("editorupdate", {
				detail,
				bubbles: true,
				composed: true
			}));
		}
		#emitUpdate() {
			const html = this.getHTML();
			if (html !== this.#lastNotifiedHTML) {
				this.#lastNotifiedHTML = html;
				this.dispatchEvent(new Event("input", {
					bubbles: true,
					composed: true
				}));
			}
			this.#queueStateEvent();
		}
		#teardown() {
			this.#stopPositioningPopover?.();
			for (const instance of this.#pluginInstances.values()) instance.destroy();
			this.#pluginInstances.clear();
			this.#pluginButtons = /* @__PURE__ */ new Map();
			this.#pluginCommands = /* @__PURE__ */ new Map();
			this.#pluginShortcuts.clear();
			this.#pluginLabels.clear();
			this.#pluginIcons.clear();
			this.#beforeExecHandlers.clear();
			this.#editingKeys.clear();
			this.#inactiveInputTypes.clear();
			this.#activeStateHandlers.clear();
			this.#editableChangeHandlers.clear();
			this.#selectionChangeHandlers.clear();
			this.#contentChangeHandlers.clear();
			this.#refreshHandlers.clear();
			this.#focusHandlers.clear();
			this.#validationAnchorFn = null;
			this.#metricSegments.clear();
			this.#squire?.destroy();
			this.#squire = null;
			for (const unsubscribe of this.#unsubscribers) unsubscribe();
			this.#unsubscribers = [];
			this.#lastNotifiedHTML = null;
			this.#lastEmittedStateKey = null;
			this.#stateEventQueued = false;
			this.#hasFocus = false;
			this.#valueAtFocus = null;
			this.#suppressBlur = 0;
			this.#mounted = false;
		}
	};
	if (typeof customElements !== "undefined" && !customElements.get("vanilia-editor")) customElements.define("vanilia-editor", VaniliaEditorElement);
	function escapeAttr(str) {
		return str.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
	}
	return Object.freeze({
		setup,
		/**
		* Register a plugin globally for every `<vanilia-editor>` on the page. Enable it with
		* `setup({ plugins })` or the `plugins` attribute. See [Plugins](/docs/plugins).
		*/
		definePlugin,
		/** Unregister a globally defined plugin. */
		undefinePlugin,
		/** Names of all registered plugins (built-in and defined). */
		getDefinedPlugins,
		/** The element class, for `instanceof` checks and subclassing. */
		VaniliaEditorElement,
		/** The built-in defaults. */
		defaults: Object.freeze({
			labels: DEFAULT_LABELS,
			shortcuts: DEFAULT_SHORTCUTS,
			toolbar: DEFAULT_TOOLBAR,
			bubbleMenu: DEFAULT_BUBBLE_MENU
		}),
		/** Names of the built-in labels, icons, toolbar buttons and theme tokens. */
		names: Object.freeze({
			labels: LABEL_NAMES,
			icons: ICON_NAMES,
			buttons: BUTTON_NAMES,
			themeTokens: THEME_TOKENS
		}),
		icon,
		createTranslator,
		formatShortcut,
		tokenVar,
		formatHTML,
		isSafeUrl,
		sanitizeToDOMFragment,
		normalizeExportHTML
	});
})();
