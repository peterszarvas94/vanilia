/*! Vanilia | includes Squire (MIT) and DOMPurify (Apache-2.0) | see accompanying licenses */
var Vanilia = (function() {
	// node_modules/squire-rte/dist/squire-raw.mjs
	var SHOW_ELEMENT = 1;
	var SHOW_TEXT = 4;
	var SHOW_ELEMENT_OR_TEXT = 5;
	var always = () => true;
	var TreeIterator = class {
		constructor(root, nodeType, filter) {
			this.root = root;
			this.currentNode = root;
			this.nodeType = nodeType;
			this.filter = filter || always;
		}
		isAcceptableNode(node) {
			const nodeType = node.nodeType;
			return !!((nodeType === Node.ELEMENT_NODE ? SHOW_ELEMENT : nodeType === Node.TEXT_NODE ? SHOW_TEXT : 0) & this.nodeType) && this.filter(node);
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
	var ELEMENT_NODE = 1;
	var TEXT_NODE = 3;
	var COMMENT_NODE = 8;
	var DOCUMENT_FRAGMENT_NODE = 11;
	var ZWS = "​";
	var ua = navigator.userAgent;
	var isMac = /Mac OS X/.test(ua);
	var isWin = /Windows NT/.test(ua);
	var isIOS = /iP(?:ad|hone|od)/.test(ua) || isMac && !!navigator.maxTouchPoints;
	/Android/.test(ua);
	var isGecko = /Gecko\//.test(ua);
	var isLegacyEdge = /Edge\//.test(ua);
	var isWebKit = !isLegacyEdge && /WebKit\//.test(ua);
	var ctrlKey = isMac || isIOS ? "Meta-" : "Ctrl-";
	var cantFocusEmptyTextNodes = isWebKit;
	var supportsInputEvents = "onbeforeinput" in document && "inputType" in new InputEvent("input");
	var notWS = /[^ \t\r\n\u200B]/;
	var inlineNodeNames = /^(?:#text|A(?:BBR|CRONYM)?|B(?:R|D[IO])?|C(?:ITE|ODE)|D(?:ATA|EL|FN)|EM|FONT|HR|I(?:FRAME|MG|NPUT|NS)?|KBD|Q|R(?:P|T|UBY)|S(?:AMP|MALL|PAN|TR(?:IKE|ONG)|U[BP])?|TIME|U|VAR|WBR)$/;
	var leafNodeNames = /* @__PURE__ */ new Set([
		"BR",
		"HR",
		"IFRAME",
		"IMG",
		"INPUT"
	]);
	var UNKNOWN = 0;
	var INLINE = 1;
	var BLOCK = 2;
	var CONTAINER = 3;
	var cache = /* @__PURE__ */ new WeakMap();
	var resetNodeCategoryCache = () => {
		cache = /* @__PURE__ */ new WeakMap();
	};
	var isLeaf = (node) => {
		return leafNodeNames.has(node.nodeName);
	};
	var getNodeCategory = (node) => {
		switch (node.nodeType) {
			case COMMENT_NODE:
			case TEXT_NODE: return INLINE;
			case ELEMENT_NODE:
			case DOCUMENT_FRAGMENT_NODE:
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
	var isInline = (node) => {
		return getNodeCategory(node) === INLINE;
	};
	var isBlock = (node) => {
		return getNodeCategory(node) === BLOCK;
	};
	var isContainer = (node) => {
		return getNodeCategory(node) === CONTAINER;
	};
	var createElement = (tag, props, children) => {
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
	var areAlike = (node, node2) => {
		if (isLeaf(node)) return false;
		if (node.nodeType !== node2.nodeType || node.nodeName !== node2.nodeName) return false;
		if (node instanceof HTMLElement && node2 instanceof HTMLElement) return node.nodeName !== "A" && node.className === node2.className && node.style.cssText === node2.style.cssText;
		return true;
	};
	var hasTagAttributes = (node, tag, attributes) => {
		if (node.nodeName !== tag) return false;
		for (const attr in attributes) if (!("getAttribute" in node) || node.getAttribute(attr) !== attributes[attr]) return false;
		return true;
	};
	var getNearest = (node, root, tag, attributes) => {
		while (node && node !== root) {
			if (hasTagAttributes(node, tag, attributes)) return node;
			node = node.parentNode;
		}
		return null;
	};
	var getNodeBeforeOffset = (node, offset) => {
		let children = node.childNodes;
		while (offset && node instanceof Element) {
			node = children[offset - 1];
			children = node.childNodes;
			offset = children.length;
		}
		return node;
	};
	var getNodeAfterOffset = (node, offset) => {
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
	var getLength = (node) => {
		return node instanceof Element || node instanceof DocumentFragment ? node.childNodes.length : node instanceof CharacterData ? node.length : 0;
	};
	var empty = (node) => {
		const frag = document.createDocumentFragment();
		let child = node.firstChild;
		while (child) {
			frag.appendChild(child);
			child = node.firstChild;
		}
		return frag;
	};
	var detach = (node) => {
		const parent = node.parentNode;
		if (parent) parent.removeChild(node);
		return node;
	};
	var replaceWith = (node, node2) => {
		const parent = node.parentNode;
		if (parent) parent.replaceChild(node2, node);
	};
	var notWSTextNode = (node) => {
		return node instanceof Element ? node.nodeName === "BR" : notWS.test(node.data);
	};
	var isLineBreak = (br, isLBIfEmptyBlock) => {
		let block = br.parentNode;
		while (isInline(block)) block = block.parentNode;
		const walker = new TreeIterator(block, SHOW_ELEMENT_OR_TEXT, notWSTextNode);
		walker.currentNode = br;
		return !!walker.nextNode() || isLBIfEmptyBlock && !walker.previousNode();
	};
	var removeZWS = (root, keepNode) => {
		const walker = new TreeIterator(root, SHOW_TEXT);
		let textNode;
		let index;
		while (textNode = walker.nextNode()) while ((index = textNode.data.indexOf(ZWS)) > -1 && (!keepNode || textNode.parentNode !== keepNode)) if (textNode.length === 1) {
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
	var START_TO_START = 0;
	var START_TO_END = 1;
	var END_TO_END = 2;
	var END_TO_START = 3;
	var isNodeContainedInRange = (range, node, partial) => {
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
	var canDescendInto = (node) => node instanceof Text || node.nodeType === ELEMENT_NODE && !isLeaf(node);
	var moveRangeBoundariesDownTree = (range) => {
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
	var moveRangeBoundariesUpTree = (range, startMax, endMax, root) => {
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
			if (endContainer.nodeType !== TEXT_NODE && endContainer.childNodes[endOffset] && endContainer.childNodes[endOffset].nodeName === "BR" && !isLineBreak(endContainer.childNodes[endOffset], false)) endOffset += 1;
			if (endOffset !== getLength(endContainer)) break;
			parent = endContainer.parentNode;
			endOffset = Array.from(parent.childNodes).indexOf(endContainer) + 1;
			endContainer = parent;
		}
		range.setStart(startContainer, startOffset);
		range.setEnd(endContainer, endOffset);
	};
	var moveRangeBoundaryOutOf = (range, tag, root) => {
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
	var fixCursor = (node) => {
		let fixer = null;
		if (node instanceof Text) return node;
		if (isInline(node)) {
			let child = node.firstChild;
			if (cantFocusEmptyTextNodes) while (child && child instanceof Text && !child.data) {
				node.removeChild(child);
				child = node.firstChild;
			}
			if (!child) {
				if (cantFocusEmptyTextNodes) fixer = document.createTextNode(ZWS);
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
	var fixContainer = (container, root) => {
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
	var split = (node, offset, stopNode, root) => {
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
	var _mergeInlines = (node, fakeRange) => {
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
	var mergeInlines = (node, range) => {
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
	var mergeWithBlock = (block, next, range, root) => {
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
	var mergeContainers = (node, root) => {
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
	var styleToSemantic = {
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
	var replaceStyles = (node, _, config) => {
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
	var replaceWithTag = (tag) => {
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
	var fontSizes = {
		"1": "10",
		"2": "13",
		"3": "16",
		"4": "18",
		"5": "24",
		"6": "32",
		"7": "48"
	};
	var stylesRewriters = {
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
	var allowedBlock = /^(?:A(?:DDRESS|RTICLE|SIDE|UDIO)?|BLOCKQUOTE|CAPTION|D(?:[DLT]|IV)|F(?:IGURE|IGCAPTION|OOTER)|H[1-6]|HEADER|L(?:ABEL|EGEND|I)|O(?:L|UTPUT)|P(?:RE)?|SECTION|T(?:ABLE|BODY|D|FOOT|H|HEAD|R)|COL(?:GROUP)?|UL)$/;
	var blacklist = /^(?:HEAD|META|STYLE)$/;
	var hasInlineContent = (walker, start, forwards, cache2) => {
		const visited = [];
		let result = false;
		let cacheable = true;
		let node;
		walker.currentNode = start;
		while (node = forwards ? walker.nextNode() : walker.previousPONode()) {
			const cached = cache2.get(node);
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
		if (cacheable) for (const visitedNode of visited) cache2.set(visitedNode, result);
		return result;
	};
	var cleanTree = (node, config, preserveWS, wsCache = {
		before: /* @__PURE__ */ new WeakMap(),
		after: /* @__PURE__ */ new WeakMap()
	}) => {
		const children = node.childNodes;
		let nonInlineParent = node;
		while (isInline(nonInlineParent)) nonInlineParent = nonInlineParent.parentNode;
		const walker = new TreeIterator(nonInlineParent, SHOW_ELEMENT_OR_TEXT);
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
	var removeEmptyInlines = (node) => {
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
	var cleanupBRs = (node, root, keepForBlankLine) => {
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
	var escapeHTML = (text) => {
		return text.split("&").join("&amp;").split("<").join("&lt;").split(">").join("&gt;").split("\"").join("&quot;");
	};
	var getBlockWalker = (node, root) => {
		const walker = new TreeIterator(root, SHOW_ELEMENT, isBlock);
		walker.currentNode = node;
		return walker;
	};
	var getPreviousBlock = (node, root) => {
		const block = getBlockWalker(node, root).previousNode();
		return block !== root ? block : null;
	};
	var getNextBlock = (node, root) => {
		const block = getBlockWalker(node, root).nextNode();
		return block !== root ? block : null;
	};
	var isEmptyBlock = (block) => {
		return !block.textContent && !block.querySelector("IMG");
	};
	var getStartBlockOfRange = (range, root) => {
		const container = range.startContainer;
		let block;
		if (isInline(container)) block = getPreviousBlock(container, root);
		else if (container !== root && container instanceof HTMLElement && isBlock(container)) block = container;
		else block = getNextBlock(getNodeBeforeOffset(container, range.startOffset), root);
		return block && isNodeContainedInRange(range, block, true) ? block : null;
	};
	var getEndBlockOfRange = (range, root) => {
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
	var isContent = (node) => {
		return node instanceof Text ? notWS.test(node.data) : node.nodeName === "IMG";
	};
	var rangeDoesStartAtBlockBoundary = (range, root) => {
		const startContainer = range.startContainer;
		const startOffset = range.startOffset;
		let nodeAfterCursor;
		if (startContainer instanceof Text) {
			const text = startContainer.data;
			for (let i = startOffset; i > 0; i -= 1) if (text.charAt(i - 1) !== ZWS) return false;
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
		const contentWalker = new TreeIterator(block, SHOW_ELEMENT_OR_TEXT, isContent);
		contentWalker.currentNode = nodeAfterCursor;
		return !contentWalker.previousNode();
	};
	var rangeDoesEndAtBlockBoundary = (range, root) => {
		const endContainer = range.endContainer;
		const endOffset = range.endOffset;
		let currentNode;
		if (endContainer instanceof Text) {
			const text = endContainer.data;
			const length = text.length;
			for (let i = endOffset; i < length; i += 1) if (text.charAt(i) !== ZWS) return false;
			currentNode = endContainer;
		} else currentNode = getNodeBeforeOffset(endContainer, endOffset);
		const block = getEndBlockOfRange(range, root);
		if (!block) return false;
		const contentWalker = new TreeIterator(block, SHOW_ELEMENT_OR_TEXT, isContent);
		contentWalker.currentNode = currentNode;
		return !contentWalker.nextNode();
	};
	var expandRangeToBlockBoundaries = (range, root) => {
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
	function createRange(startContainer, startOffset, endContainer, endOffset) {
		const range = document.createRange();
		range.setStart(startContainer, startOffset);
		if (endContainer && typeof endOffset === "number") range.setEnd(endContainer, endOffset);
		else range.setEnd(startContainer, startOffset);
		return range;
	}
	var insertNodeInRange = (range, node) => {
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
	var extractContentsOfRange = (range, common, root) => {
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
	var getAdjacentInlineNode = (iterator, method, node) => {
		iterator.currentNode = node;
		let nextNode;
		while (nextNode = iterator[method]()) {
			if (nextNode instanceof Text || isLeaf(nextNode)) return nextNode;
			if (!isInline(nextNode)) return null;
		}
		return null;
	};
	var deleteContentsOfRange = (range, root) => {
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
		const iterator = new TreeIterator(root, SHOW_ELEMENT_OR_TEXT);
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
	var insertTreeFragmentIntoRange = (range, frag, root) => {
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
	var getTextContentsOfRange = (range) => {
		if (range.collapsed) return "";
		const startContainer = range.startContainer;
		const endContainer = range.endContainer;
		const walker = new TreeIterator(range.commonAncestorContainer, SHOW_ELEMENT_OR_TEXT, (node2) => {
			return isNodeContainedInRange(range, node2, true);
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
	var indexOf = Array.prototype.indexOf;
	var extractRange = (range, root, removeRangeFromDocument, toCleanHTML, toPlainText) => {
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
	var extractRangeToClipboard = (event, range, root, removeRangeFromDocument, toCleanHTML, toPlainText, plainTextOnly) => {
		const clipboardData = event.clipboardData;
		if (isLegacyEdge || !clipboardData) return false;
		let [text, html] = extractRange(range, root, removeRangeFromDocument, toCleanHTML, toPlainText);
		event.preventDefault();
		if (!plainTextOnly && html) clipboardData.setData("text/html", html);
		clipboardData.setData("text/plain", text);
		return true;
	};
	var _onCut = function(event) {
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
	var _onCopy = function(event) {
		extractRangeToClipboard(event, this.getSelection(), this._root, false, this._config.willCutCopy, this._config.toPlainText, false);
	};
	var _monitorShiftKey = function(event) {
		this._isShiftDown = event.shiftKey;
	};
	var _onPaste = function(event) {
		const clipboardData = event.clipboardData;
		const items = clipboardData?.items;
		const choosePlain = this._isShiftDown || !!getNearest(this.getSelection().commonAncestorContainer, this._root, "PRE");
		let hasRTF = false;
		let hasImage = false;
		let plainItem = null;
		let htmlItem = null;
		if (items) {
			let l = items.length;
			while (l--) {
				const item = items[l];
				const type = item.type;
				if (type === "text/html") htmlItem = item;
				else if (type === "text/plain" || type === "text/uri-list") plainItem = item;
				else if (type === "text/rtf") hasRTF = true;
				else if (/^image\/.*/.test(type)) hasImage = true;
			}
			if (hasImage && !(hasRTF && htmlItem) && !plainItem) {
				event.preventDefault();
				this.fireEvent("pasteImage", { clipboardData });
				return;
			}
			if (!isLegacyEdge) {
				event.preventDefault();
				if (htmlItem && (!choosePlain || !plainItem)) htmlItem.getAsString((html) => {
					this.insertHTML(html, true);
				});
				else if (plainItem) plainItem.getAsString((text) => {
					const range2 = this.getSelection();
					if (!range2.collapsed && notWS.test(range2.toString())) {
						const match = this.linkRegExp.exec(text);
						if (!!match && match[0].length === text.length) {
							const href = match[1] ? /^(?:ht|f)tps?:/i.test(match[1]) ? match[1] : "http://" + match[1] : "mailto:" + match[0];
							this.makeLink(href);
							return;
						}
					}
					this.insertPlainText(text, true);
				});
				return;
			}
		}
		const types = clipboardData?.types;
		if (!isLegacyEdge && types && (indexOf.call(types, "text/html") > -1 || !isGecko && indexOf.call(types, "text/plain") > -1 && indexOf.call(types, "text/rtf") < 0)) {
			event.preventDefault();
			let data;
			if (!choosePlain && (data = clipboardData.getData("text/html"))) this.insertHTML(data, true);
			else if ((data = clipboardData.getData("text/plain")) || (data = clipboardData.getData("text/uri-list"))) this.insertPlainText(data, true);
			return;
		}
		const body = document.body;
		const range = this.getSelection();
		const startContainer = range.startContainer;
		const startOffset = range.startOffset;
		const endContainer = range.endContainer;
		const endOffset = range.endOffset;
		let pasteArea = createElement("DIV", {
			contenteditable: "true",
			style: "position:fixed; overflow:hidden; top:0; right:100%; width:1px; height:1px;"
		});
		body.appendChild(pasteArea);
		range.selectNodeContents(pasteArea);
		this.setSelection(range);
		setTimeout(() => {
			try {
				let html = "";
				let next = pasteArea;
				let first;
				while (pasteArea = next) {
					next = pasteArea.nextSibling;
					detach(pasteArea);
					first = pasteArea.firstChild;
					if (first && first === pasteArea.lastChild && first instanceof HTMLDivElement) pasteArea = first;
					html += pasteArea.innerHTML;
				}
				this.setSelection(createRange(startContainer, startOffset, endContainer, endOffset));
				if (html) this.insertHTML(html, true);
			} catch (error) {
				this._config.didError(error);
			}
		}, 0);
	};
	var _onDragStart = function() {
		const range = this.getSelection();
		if (range && !range.collapsed && this._root.contains(range.commonAncestorContainer)) this._dragRange = range.cloneRange();
		else this._dragRange = null;
	};
	var _onDragEnd = function() {
		this._dragRange = null;
	};
	var getCaretRangeFromPoint = (x, y, root) => {
		let range = null;
		const doc = document;
		if (doc.caretPositionFromPoint) {
			const pos = doc.caretPositionFromPoint(x, y);
			if (pos) {
				range = document.createRange();
				range.setStart(pos.offsetNode, pos.offset);
				range.collapse(true);
			}
		} else if (doc.caretRangeFromPoint) range = doc.caretRangeFromPoint(x, y);
		if (range && !root.contains(range.commonAncestorContainer)) return null;
		return range;
	};
	var pointIsWithinRange = (point, source) => {
		return point.compareBoundaryPoints(Range.START_TO_START, source) >= 0 && point.compareBoundaryPoints(Range.END_TO_END, source) <= 0;
	};
	var _onDrop = function(event) {
		const dataTransfer = event.dataTransfer;
		if (!dataTransfer) return;
		const types = dataTransfer.types;
		let hasPlain = false;
		let hasHTML = false;
		for (let i = 0, l = types.length; i < l; i += 1) switch (types[i]) {
			case "text/plain":
				hasPlain = true;
				break;
			case "text/html": hasHTML = true;
		}
		if (!hasPlain && !hasHTML) return;
		event.preventDefault();
		const root = this._root;
		let dropRange = getCaretRangeFromPoint(event.clientX, event.clientY, root);
		const dragRange = this._dragRange;
		this._dragRange = null;
		if (!dropRange) return;
		let text, html;
		if (dragRange) {
			if (pointIsWithinRange(dropRange, dragRange)) return;
			this._recordUndoState(dragRange, this._isInUndoState);
			const bookmark = document.createComment("");
			dropRange.insertNode(bookmark);
			this._getRangeAndRemoveBookmark(dragRange);
			[text, html] = extractRange(dragRange, root, dataTransfer.dropEffect !== "copy", this._config.willCutCopy, this._config.toPlainText);
			bookmark.replaceWith(createElement("INPUT", {
				id: this.startSelectionId,
				type: "hidden"
			}), createElement("INPUT", {
				id: this.endSelectionId,
				type: "hidden"
			}));
			this._getRangeAndRemoveBookmark(dropRange);
			resetNodeCategoryCache();
		} else {
			this.saveUndoState(dropRange);
			if (hasHTML) html = dataTransfer.getData("text/html");
			else text = dataTransfer.getData("text/plain");
		}
		this.setSelection(dropRange);
		if (html !== void 0) this.insertHTML(html, true);
		else if (text !== void 0) this.insertPlainText(text, true);
	};
	var Enter = (self, event, range) => {
		event.preventDefault();
		self.splitBlock(event.shiftKey, range);
	};
	var afterDelete = (self, range) => {
		try {
			if (!range) range = self.getSelection();
			let node = range.startContainer;
			if (node instanceof Text) node = node.parentNode;
			let parent = node;
			while (isInline(parent) && (!parent.textContent || parent.textContent === ZWS)) {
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
	var detachUneditableNode = (node, root) => {
		let parent;
		while (parent = node.parentNode) {
			if (parent === root || parent.isContentEditable) break;
			node = parent;
		}
		detach(node);
	};
	var linkifyText = (self, textNode, offset) => {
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
	var Backspace = (self, event, range) => {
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
	var Delete = (self, event, range) => {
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
	var Tab = (self, event, range) => {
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
	var ShiftTab = (self, event, range) => {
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
	var Space = (self, event, range) => {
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
				const text = block.textContent?.trimEnd().replace(ZWS, "");
				if (text === "*" || text === "1.") {
					event.preventDefault();
					self.insertPlainText(" ", false);
					self._docWasChanged();
					self.saveUndoState(range);
					const walker = new TreeIterator(block, SHOW_TEXT);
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
	var _onKey = function(event) {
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
	var keyHandlers = {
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
	var mapKeyToFormat = (tag, remove) => {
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
	var RESIZE_HANDLE_SIZE = 8;
	var MIN_IMAGE_SIZE = 40;
	var MAX_IMAGE_SIZE = 1200;
	var handlePositions = [
		{
			pos: "nw",
			cursor: "nwse-resize"
		},
		{
			pos: "n",
			cursor: "ns-resize"
		},
		{
			pos: "ne",
			cursor: "nesw-resize"
		},
		{
			pos: "e",
			cursor: "ew-resize"
		},
		{
			pos: "se",
			cursor: "nwse-resize"
		},
		{
			pos: "s",
			cursor: "ns-resize"
		},
		{
			pos: "sw",
			cursor: "nesw-resize"
		},
		{
			pos: "w",
			cursor: "ew-resize"
		}
	];
	var keyHandlers2 = {
		ArrowUp: (editor, range, root) => {
			const block = getStartBlockOfRange(range, root);
			if (block) {
				const prev = getPreviousBlock(block, root);
				if (prev) {
					range.selectNodeContents(prev);
					range.collapse(false);
					editor.setSelection(range).focus();
				}
			}
		},
		ArrowDown: (editor, range, root) => {
			const block = getStartBlockOfRange(range, root);
			if (block) {
				const next = getNextBlock(block, root);
				if (next) {
					range.selectNodeContents(next);
					range.collapse(true);
					editor.setSelection(range).focus();
				}
			}
		},
		Delete: (editor, range) => {
			editor.replaceWithBlankLine(range);
		},
		Backspace: (editor, range) => {
			editor.replaceWithBlankLine(range);
		}
	};
	var ImageResizer = class {
		constructor(root, editor) {
			this._currentImage = null;
			this._resizeContainer = null;
			this._handles = null;
			this._currentHandle = null;
			this._startX = 0;
			this._startY = 0;
			this._startWidth = 0;
			this._startHeight = 0;
			this._maxWidth = MAX_IMAGE_SIZE;
			this._originalRatio = 1;
			this._editor = editor;
			this._root = root;
			document.addEventListener("click", this);
			editor.addEventListener("drop", this);
		}
		destroy() {
			this._deselectImage();
			this._editor.removeEventListener("drop", this);
			document.removeEventListener("click", this);
		}
		handleEvent(event) {
			switch (event.type) {
				case "click":
					this._onClick(event);
					break;
				case "pointerdown":
					this._onPointerDown(event);
					break;
				case "pointermove":
					this._onPointerMove(event);
					break;
				case "pointercancel":
				case "pointerup":
					this._onPointerUp(event);
					break;
				case "keydown":
					this._onKeyDown(event);
					break;
				case "drop": this._deselectImage();
			}
		}
		_onClick(event) {
			const target = event.target;
			if (target.nodeName === "IMG" && this._root.contains(target)) {
				event.stopPropagation();
				this._selectImage(target);
			} else if (this._currentImage && this._handles && !this._handles.some((handle) => handle.element === target)) this._deselectImage();
		}
		_deselectImage() {
			if (!this._currentImage) return;
			document.removeEventListener("keydown", this, true);
			if (this._currentHandle) this._onPointerUp({
				preventDefault() {},
				target: this._currentHandle.element
			});
			if (this._handles) this._handles.forEach(({ element }) => element.removeEventListener("pointerdown", this));
			if (this._resizeContainer) this._resizeContainer.remove();
			this._currentImage.removeAttribute("tabindex");
			this._handles = null;
			this._resizeContainer = null;
			this._currentImage = null;
		}
		_selectImage(image) {
			if (this._currentImage === image) return;
			this._deselectImage();
			this._root.blur();
			const handles = handlePositions.map(({ pos, cursor }) => {
				const offset = RESIZE_HANDLE_SIZE / 2;
				let positionStyle = "";
				switch (pos) {
					case "nw":
						positionStyle = `left: -${offset}px; top: -${offset}px;`;
						break;
					case "n":
						positionStyle = `left: calc(50% - ${offset}px); top: -${offset}px;`;
						break;
					case "ne":
						positionStyle = `right: -${offset}px; top: -${offset}px;`;
						break;
					case "e":
						positionStyle = `right: -${offset}px; top: calc(50% - ${offset}px);`;
						break;
					case "se":
						positionStyle = `right: -${offset}px; bottom: -${offset}px;`;
						break;
					case "s":
						positionStyle = `left: calc(50% - ${offset}px); bottom: -${offset}px;`;
						break;
					case "sw":
						positionStyle = `left: -${offset}px; bottom: -${offset}px;`;
						break;
					case "w": positionStyle = `left: -${offset}px; top: calc(50% - ${offset}px);`;
				}
				const handle = createElement("div", {
					class: `squire-resize-handle squire-resize-handle-${pos}`,
					style: `
                    position: absolute;
                    width: ${RESIZE_HANDLE_SIZE}px;
                    height: ${RESIZE_HANDLE_SIZE}px;
                    background: #0067b9;
                    border: 1px solid #fff;
                    cursor: ${cursor};
                    pointer-events: auto;
                    touch-action: none;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.3);
                    ${positionStyle}
                `
				});
				handle.addEventListener("pointerdown", this);
				return {
					element: handle,
					cursor,
					position: pos
				};
			});
			const resizeContainer = createElement("div", {
				class: "squire-image-resize-container",
				style: "position: absolute; pointer-events: none; z-index: 1000;"
			}, handles.map((handle) => handle.element));
			this._currentImage = image;
			this._resizeContainer = resizeContainer;
			this._handles = handles;
			this._root.appendChild(this._resizeContainer);
			const naturalWidth = image.naturalWidth;
			this._originalRatio = naturalWidth / image.naturalHeight;
			this._maxWidth = Math.min(naturalWidth * 2, image.parentElement ? image.parentElement.offsetWidth : MAX_IMAGE_SIZE, MAX_IMAGE_SIZE);
			this._positionResizeContainer();
			image.tabIndex = -1;
			image.focus();
			document.addEventListener("keydown", this, true);
		}
		_positionResizeContainer() {
			const resizeContainer = this._resizeContainer;
			const root = this._root;
			const currentImage = this._currentImage;
			if (!resizeContainer || !currentImage) return;
			const rootRect = root.getBoundingClientRect();
			const imageRect = currentImage.getBoundingClientRect();
			const top = imageRect.top - rootRect.top + root.scrollTop;
			const left = imageRect.left - rootRect.left + root.scrollLeft;
			const width = imageRect.width;
			const height = imageRect.height;
			resizeContainer.style.top = top + "px";
			resizeContainer.style.left = left + "px";
			resizeContainer.style.width = width + "px";
			resizeContainer.style.height = height + "px";
		}
		_onPointerDown(event) {
			if (this._currentHandle || !this._handles) return;
			const target = event.target;
			const currentHandle = this._handles.find((h) => h.element === target) || null;
			if (!currentHandle) return;
			const currentImage = this._currentImage;
			if (!currentImage) return;
			event.preventDefault();
			event.stopPropagation();
			target.addEventListener("pointermove", this);
			target.addEventListener("pointerup", this);
			target.addEventListener("pointercancel", this);
			target.setPointerCapture(event.pointerId);
			this._currentHandle = currentHandle;
			this._startX = event.clientX;
			this._startY = event.clientY;
			const style = getComputedStyle(currentImage);
			this._startWidth = parseFloat(style.width);
			this._startHeight = parseFloat(style.height);
			document.body.style.cursor = currentHandle.cursor;
		}
		_onPointerMove(event) {
			event.preventDefault();
			const currentHandle = this._currentHandle;
			const currentImage = this._currentImage;
			if (!currentHandle || !currentImage) return;
			const deltaX = event.clientX - this._startX;
			const deltaY = event.clientY - this._startY;
			const maxWidth = this._maxWidth;
			const originalRatio = this._originalRatio;
			let newWidth = this._startWidth;
			let newHeight = this._startHeight;
			switch (currentHandle.position) {
				case "sw":
				case "nw":
				case "w":
					newWidth -= 2 * deltaX;
					break;
				case "se":
				case "ne":
				case "e":
					newWidth += 2 * deltaX;
					break;
				case "n":
					newHeight -= deltaY;
					newWidth = newHeight * originalRatio;
					break;
				case "s":
					newHeight += deltaY;
					newWidth = newHeight * originalRatio;
			}
			if (newWidth < MIN_IMAGE_SIZE) newWidth = MIN_IMAGE_SIZE;
			else if (newWidth > maxWidth) newWidth = maxWidth;
			const currentImageStyle = currentImage.style;
			currentImageStyle.width = newWidth + "px";
			currentImageStyle.height = "auto";
			this._positionResizeContainer();
		}
		_onPointerUp(event) {
			event.preventDefault();
			const target = event.target;
			if (target) {
				target.removeEventListener("pointermove", this);
				target.removeEventListener("pointerup", this);
				target.removeEventListener("pointercancel", this);
			}
			this._currentHandle = null;
			document.body.style.cursor = "";
		}
		_onKeyDown(event) {
			event.preventDefault();
			event.stopPropagation();
			const keyHandler = keyHandlers2[event.key];
			if (!keyHandler) return;
			const image = this._currentImage;
			if (!image) return;
			const editor = this._editor;
			const root = this._root;
			this._deselectImage();
			const range = editor.getSelection();
			range.selectNode(image);
			keyHandler(editor, range, root);
		}
	};
	var Squire = class {
		constructor(root, config) {
			/**
			* Subscribing to these events won't automatically add a listener to the
			* document node, since these events are fired in a custom manner by the
			* editor code.
			*/
			this.customEvents = /* @__PURE__ */ new Set([
				"pathChange",
				"select",
				"input",
				"pasteImage",
				"undoStateChange"
			]);
			this.startSelectionId = "squire-selection-start";
			this.endSelectionId = "squire-selection-end";
			this.linkRegExp = /\b(?:((?:(?:ht|f)tps?:\/\/|www\d{0,3}[.]|[a-z0-9][a-z0-9.\-]{0,252}[.][a-z]{2,}\/)(?:[^\s()<>]|\([^\s()<>]+\))+(?:[^\s?&`!()\[\]{};:'".,<>«»“”‘’]|\([^\s()<>]+\)))|([\w\-.%+]{1,64}@(?:[\w\-]+\.)+[a-z]{2,}\b(?:[?][^&?\s]+=[^\s?&`!()\[\]{};:'".,<>«»“”‘’]+(?:&[^&?\s]+=[^\s?&`!()\[\]{};:'".,<>«»“”‘’]+)*)?))/i;
			this.tagAfterSplit = {
				DT: "DD",
				DD: "DT",
				LI: "LI",
				PRE: "PRE"
			};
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
			this._imageResizer = new ImageResizer(root, this);
			this.setHTML("");
		}
		destroy() {
			this._events.forEach((_, type) => {
				this.removeEventListener(type);
			});
			this._mutation.disconnect();
			this._imageResizer.destroy();
			this._undoIndex = -1;
			this._undoStack = [];
			this._undoStackLength = 0;
		}
		_makeConfig(userConfig) {
			const config = {
				blockTag: "DIV",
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
				addLinks: true,
				willCutCopy: null,
				toPlainText: null,
				sanitizeToDOMFragment: (html) => {
					const frag = DOMPurify.sanitize(html, {
						ALLOW_UNKNOWN_PROTOCOLS: true,
						WHOLE_DOCUMENT: false,
						RETURN_DOM: true,
						RETURN_DOM_FRAGMENT: true,
						FORCE_BODY: false
					});
					return frag ? document.importNode(frag, true) : document.createDocumentFragment();
				},
				didError: (error) => console.log(error)
			};
			if (userConfig) {
				Object.assign(config, userConfig);
				config.blockTag = config.blockTag.toUpperCase();
			}
			return config;
		}
		setKeyHandler(key, fn) {
			this._keyHandlers[key] = fn;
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
		getCursorPosition() {
			const range = this.getSelection();
			let rect = range.getBoundingClientRect();
			if (rect && !rect.top) {
				this._ignoreChange = true;
				const node = createElement("SPAN");
				node.textContent = ZWS;
				insertNodeInRange(range, node);
				rect = node.getBoundingClientRect();
				const parent = node.parentNode;
				parent.removeChild(node);
				mergeInlines(parent, range);
			}
			return rect;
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
			const frag = this._config.sanitizeToDOMFragment(html, this);
			const root = this._root;
			cleanTree(frag, this._config);
			cleanupBRs(frag, root, false);
			fixContainer(frag, root);
			let node = frag;
			let child = node.firstChild;
			if (!child || child.nodeName === "BR") {
				const block = this.createDefaultBlock();
				if (child) node.replaceChild(block, child);
				else node.appendChild(block);
			} else while (node = getNextBlock(node, root)) fixCursor(node);
			this._ignoreChange = true;
			while (child = root.lastChild) root.removeChild(child);
			root.appendChild(frag);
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
		insertHTML(html, isPaste) {
			const config = this._config;
			let frag = config.sanitizeToDOMFragment(html, this);
			const range = this.getSelection();
			this.saveUndoState(range);
			try {
				const root = this._root;
				if (config.addLinks) this.addDetectedLinks(frag, frag);
				cleanTree(frag, this._config);
				cleanupBRs(frag, root, false);
				removeEmptyInlines(frag);
				frag.normalize();
				let node = frag;
				while (node = getNextBlock(node, frag)) fixCursor(node);
				let doInsert = true;
				if (isPaste) {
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
		insertPlainText(plainText, isPaste) {
			const range = this.getSelection();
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
			const lines = plainText.split("\n");
			const config = this._config;
			const tag = config.blockTag;
			const attributes = config.blockAttributes;
			const closeBlock = "</" + tag + ">";
			let openBlock = "<" + tag;
			for (const attr in attributes) openBlock += " " + attr + "=\"" + escapeHTML(attributes[attr]) + "\"";
			openBlock += ">";
			for (let i = 0, l = lines.length; i < l; i += 1) {
				let line = lines[i];
				line = escapeHTML(line).replace(/ (?=(?: |$))/g, "&nbsp;");
				if (i) line = openBlock + (line || "<BR>") + closeBlock;
				lines[i] = line;
			}
			return this.insertHTML(lines.join(""), isPaste);
		}
		getSelectedText(range) {
			return getTextContentsOfRange(range || this.getSelection());
		}
		/**
		* Extracts the font-family and font-size (if any) of the element
		* holding the cursor. If there's a selection, returns an empty object.
		*/
		getFontInfo(range) {
			const fontInfo = {
				color: void 0,
				backgroundColor: void 0,
				fontFamily: void 0,
				fontSize: void 0
			};
			if (!range) range = this.getSelection();
			moveRangeBoundariesDownTree(range);
			let seenAttributes = 0;
			let element = range.commonAncestorContainer;
			if (range.collapsed || element instanceof Text) {
				if (element instanceof Text) element = element.parentNode;
				while (seenAttributes < 4 && element) {
					const style = element.style;
					if (style) {
						const color = style.color;
						if (!fontInfo.color && color) {
							fontInfo.color = color;
							seenAttributes += 1;
						}
						const backgroundColor = style.backgroundColor;
						if (!fontInfo.backgroundColor && backgroundColor) {
							fontInfo.backgroundColor = backgroundColor;
							seenAttributes += 1;
						}
						const fontFamily = style.fontFamily;
						if (!fontInfo.fontFamily && fontFamily) {
							fontInfo.fontFamily = fontFamily;
							seenAttributes += 1;
						}
						const fontSize = style.fontSize;
						if (!fontInfo.fontSize && fontSize) {
							fontInfo.fontSize = fontSize;
							seenAttributes += 1;
						}
					}
					element = element.parentNode;
				}
			}
			return fontInfo;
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
			const walker = new TreeIterator(common, SHOW_TEXT, (node2) => {
				return isNodeContainedInRange(range, node2, true);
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
				const walker = new TreeIterator(range.commonAncestorContainer, SHOW_ELEMENT_OR_TEXT, (node) => {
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
				if (cantFocusEmptyTextNodes) fixer = document.createTextNode(ZWS);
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
		makeLink(url, attributes) {
			const range = this.getSelection();
			if (range.collapsed) {
				let protocolEnd = url.indexOf(":") + 1;
				if (protocolEnd) while (url[protocolEnd] === "/") protocolEnd += 1;
				insertNodeInRange(range, document.createTextNode(url.slice(protocolEnd)));
			}
			attributes = Object.assign({ href: url }, this._config.tagAttributes.a, attributes);
			return this.changeFormat({
				tag: "A",
				attributes
			}, { tag: "A" }, range);
		}
		removeLink() {
			return this.changeFormat(null, { tag: "A" }, this.getSelection(), true);
		}
		addDetectedLinks(searchInNode, root) {
			const walker = new TreeIterator(searchInNode, SHOW_TEXT, (node2) => !getNearest(node2, root || this._root, "A"));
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
		setFontSize(size) {
			const className = this._config.classNames.fontSize;
			return this.changeFormat(size ? {
				tag: "SPAN",
				attributes: {
					class: className,
					style: "font-size: " + (typeof size === "number" ? size + "px" : size)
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
				const offset2 = range.startOffset;
				setTimeout(() => {
					linkifyText(this, textNode, offset2);
				}, 0);
			}
			block = getStartBlockOfRange(range, root);
			if (block && (parent = getNearest(block, root, "PRE"))) {
				moveRangeBoundariesDownTree(range);
				node = range.startContainer;
				let offset2 = range.startOffset;
				if (!(node instanceof Text)) {
					node = document.createTextNode("");
					parent.insertBefore(node, parent.firstChild);
					offset2 = 0;
				}
				if (!lineBreakOnly && node instanceof Text && (node.data.charAt(offset2 - 1) === "\n" || rangeDoesStartAtBlockBoundary(range, root)) && (node.data.charAt(offset2) === "\n" || rangeDoesEndAtBlockBoundary(range, root))) {
					node.deleteData(offset2 && offset2 - 1, offset2 ? 2 : 1);
					nodeAfterSplit = split(node, offset2 && offset2 - 1, root, root);
					node = nodeAfterSplit.previousSibling;
					if (!node.textContent) detach(node);
					node = this.createDefaultBlock();
					nodeAfterSplit.parentNode.insertBefore(node, nodeAfterSplit);
					if (!nodeAfterSplit.textContent) detach(nodeAfterSplit);
					range.setStart(node, 0);
				} else {
					node.insertData(offset2, "\n");
					if (!node.nextSibling) parent.appendChild(createElement("BR"));
					if (node.length === offset2 + 1) range.setStartAfter(node);
					else range.setStart(node, offset2 + 1);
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
				if (nodeAfterSplit.nodeName === "A" && (!nodeAfterSplit.textContent || nodeAfterSplit.textContent === ZWS)) {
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
					const textWalker = new TreeIterator(output, SHOW_TEXT);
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
						const walker = new TreeIterator(pre, SHOW_TEXT);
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
	var Squire_default = Squire;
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
		linkUrl: "Link URL",
		linkUrlPlaceholder: "https://example.com",
		removeLink: "Remove",
		cancel: "Cancel",
		apply: "Apply",
		chooseImageFile: "Choose image file...",
		orPasteUrl: "or paste URL",
		imageUrl: "Image URL",
		imageUrlPlaceholder: "https://...",
		altText: "Alt text (optional)",
		altTextPlaceholder: "Describe the image",
		insert: "Insert",
		imageOptions: "Image options",
		imageWidth: "Image width",
		imageAlignment: "Image alignment",
		widthPreset: "Width {width}",
		resizeImage: "Resize image ({handle})",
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
	function formatShortcut(shortcut) {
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
		return [...[
			"Ctrl",
			"Meta",
			"Alt",
			"Shift"
		].filter((m) => mods.has(m)), label].join("+");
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
	// node_modules/dompurify/dist/purify.es.mjs
	/*! @license DOMPurify 3.5.1 | (c) Cure53 and other contributors | Released under the Apache license 2.0 and Mozilla Public License 2.0 | github.com/cure53/DOMPurify/blob/3.5.1/LICENSE */
	function _OverloadYield(e, d) {
		this.v = e, this.k = d;
	}
	function _arrayLikeToArray(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	function _iterableToArrayLimit(r, t) {
		var e = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (Array.isArray(r) && (null == e || e === ("undefined" != typeof Symbol && [][Symbol.iterator]) || e === []["@@iterator"])) return r;
		if (null != e) {
			var l, n, i, a, u = [], o = !0, f = !1;
			try {
				if (i = (e = e.call(r)).next, 0 === t) {
					if (Object(e) !== e) return;
					o = !1;
				} else for (; !(o = (l = i.call(e)).done) && (u.push(l.value), u.length !== t); o = !0);
			} catch (r) {
				f = !0, n = r;
			} finally {
				try {
					if (!o && null != e.return && (a = e.return(), Object(a) !== a)) return;
				} finally {
					if (f) throw n;
				}
			}
			return u;
		}
	}
	function _nonIterableRest() {
		throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
	}
	/*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */
	function _slicedToArray(r, e) {
		return _iterableToArrayLimit(r, e) || _unsupportedIterableToArray(r, e) || _nonIterableRest();
	}
	function _unsupportedIterableToArray(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0;
		}
	}
	function AsyncGenerator(e) {
		var t, n;
		function resume(t, n) {
			try {
				var r = e[t](n), o = r.value, u = o instanceof _OverloadYield;
				Promise.resolve(u ? o.v : o).then(function(n) {
					if (u) {
						var i = "return" === t && o.k ? t : "next";
						if (!o.k || n.done) return resume(i, n);
						n = e[i](n).value;
					}
					settle(!!r.done, n);
				}, function(e) {
					resume("throw", e);
				});
			} catch (e) {
				settle(2, e);
			}
		}
		function settle(e, r) {
			2 === e ? t.reject(r) : t.resolve({
				value: r,
				done: e
			}), (t = t.next) ? resume(t.key, t.arg) : n = null;
		}
		this._invoke = function(e, r) {
			return new Promise(function(o, u) {
				var i = {
					key: e,
					arg: r,
					resolve: o,
					reject: u,
					next: null
				};
				n ? n = n.next = i : (t = n = i, resume(e, r));
			});
		}, "function" != typeof e.return && (this.return = void 0);
	}
	AsyncGenerator.prototype["function" == typeof Symbol && Symbol.asyncIterator || "@@asyncIterator"] = function() {
		return this;
	}, AsyncGenerator.prototype.next = function(e) {
		return this._invoke("next", e);
	}, AsyncGenerator.prototype.throw = function(e) {
		return this._invoke("throw", e);
	}, AsyncGenerator.prototype.return = function(e) {
		return this._invoke("return", e);
	};
	const entries = Object.entries;
	const objectKeys = Object.keys;
	const setPrototypeOf = Object.setPrototypeOf;
	const isFrozen = Object.isFrozen;
	const getPrototypeOf = Object.getPrototypeOf;
	const getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
	let freeze = Object.freeze;
	let seal = Object.seal;
	let create = Object.create;
	let _ref = typeof Reflect !== "undefined" && Reflect;
	let apply = _ref.apply;
	let construct = _ref.construct;
	if (!freeze) freeze = function freeze(x) {
		return x;
	};
	if (!seal) seal = function seal(x) {
		return x;
	};
	if (!apply) apply = function apply(func, thisArg) {
		for (var _len = arguments.length, args = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) args[_key - 2] = arguments[_key];
		return func.apply(thisArg, args);
	};
	if (!construct) construct = function construct(Func) {
		for (var _len2 = arguments.length, args = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) args[_key2 - 1] = arguments[_key2];
		return new Func(...args);
	};
	const arrayForEach = unapply(Array.prototype.forEach);
	const arrayLastIndexOf = unapply(Array.prototype.lastIndexOf);
	const arrayPop = unapply(Array.prototype.pop);
	const arrayPush = unapply(Array.prototype.push);
	const arraySlice = unapply(Array.prototype.slice);
	const arraySplice = unapply(Array.prototype.splice);
	const arrayIsArray = Array.isArray;
	const setCreate = unconstruct(Set);
	const setAdd = unapply(Set.prototype.add);
	const setHas = unapply(Set.prototype.has);
	const setDelete = unapply(Set.prototype.delete);
	const mapCreate = unconstruct(Map);
	const mapGet = unapply(Map.prototype.get);
	const mapSet = unapply(Map.prototype.set);
	const stringToLowerCase = unapply(String.prototype.toLowerCase);
	const stringToString = unapply(String.prototype.toString);
	const stringMatch = unapply(String.prototype.match);
	const stringReplace = unapply(String.prototype.replace);
	const stringIndexOf = unapply(String.prototype.indexOf);
	const stringTrim = unapply(String.prototype.trim);
	const numberToString = unapply(Number.prototype.toString);
	const booleanToString = unapply(Boolean.prototype.toString);
	const bigintToString = typeof BigInt === "undefined" ? null : unapply(BigInt.prototype.toString);
	const symbolToString = typeof Symbol === "undefined" ? null : unapply(Symbol.prototype.toString);
	const objectHasOwnProperty = unapply(Object.prototype.hasOwnProperty);
	const objectToString = unapply(Object.prototype.toString);
	const regExpTestRaw = RegExp.prototype.test;
	const regExpTest = function regExpTest(regExp, value) {
		if (regExp instanceof RegExp) regExp.lastIndex = 0;
		return apply(regExpTestRaw, regExp, [value]);
	};
	const typeErrorCreate = unconstruct(TypeError);
	/**
	* Creates a new function that calls the given function with a specified thisArg and arguments.
	*
	* @param func - The function to be wrapped and called.
	* @returns A new function that calls the given function with a specified thisArg and arguments.
	*/
	function unapply(func) {
		return function(thisArg) {
			for (var _len3 = arguments.length, args = new Array(_len3 > 1 ? _len3 - 1 : 0), _key3 = 1; _key3 < _len3; _key3++) args[_key3 - 1] = arguments[_key3];
			return apply(func, thisArg, args);
		};
	}
	/**
	* Creates a new function that constructs an instance of the given constructor function with the provided arguments.
	*
	* @param func - The constructor function to be wrapped and called.
	* @returns A new function that constructs an instance of the given constructor function with the provided arguments.
	*/
	function unconstruct(Func) {
		return function() {
			for (var _len4 = arguments.length, args = new Array(_len4), _key4 = 0; _key4 < _len4; _key4++) args[_key4] = arguments[_key4];
			return construct(Func, args);
		};
	}
	/**
	* Add properties to a lookup table
	*
	* @param set - The set to which elements will be added.
	* @param array - The array containing elements to be added to the set.
	* @param transformCaseFunc - An optional function to transform the case of each element before adding to the set.
	* @returns The modified set with added elements.
	*/
	function addToSet(set, array) {
		let transformCaseFunc = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : stringToLowerCase;
		if (setPrototypeOf) setPrototypeOf(set, null);
		if (!arrayIsArray(array)) return set;
		let l = array.length;
		while (l--) {
			let element = array[l];
			if (typeof element === "string") {
				const lcElement = transformCaseFunc(element);
				if (lcElement !== element) {
					if (!isFrozen(array)) array[l] = lcElement;
					element = lcElement;
				}
			}
			set[element] = true;
		}
		return set;
	}
	/**
	* Clean up an array to harden against CSPP
	*
	* @param array - The array to be cleaned.
	* @returns The cleaned version of the array
	*/
	function cleanArray(array) {
		for (let index = 0; index < array.length; index++) if (!objectHasOwnProperty(array, index)) array[index] = null;
		return array;
	}
	/**
	* Shallow clone an object
	*
	* @param object - The object to be cloned.
	* @returns A new object that copies the original.
	*/
	function clone(object) {
		const newObject = create(null);
		for (const _ref2 of entries(object)) {
			var _ref3 = _slicedToArray(_ref2, 2);
			const property = _ref3[0];
			const value = _ref3[1];
			if (objectHasOwnProperty(object, property)) {
				if (arrayIsArray(value)) newObject[property] = cleanArray(value);
				else if (value && typeof value === "object" && value.constructor === Object) newObject[property] = clone(value);
				else newObject[property] = value;
			}
		}
		return newObject;
	}
	/**
	* Copy a flat lookup table
	*
	* @param set - The set to copy.
	* @returns A new prototype-free set with the same entries.
	*/
	function cloneSet(set) {
		const newSet = create(null);
		const keys = objectKeys(set);
		let l = keys.length;
		while (l--) newSet[keys[l]] = set[keys[l]];
		return newSet;
	}
	/**
	* Convert non-node values into strings without depending on direct property access.
	*
	* @param value - The value to stringify.
	* @returns A string representation of the provided value.
	*/
	function stringifyValue(value) {
		switch (typeof value) {
			case "string": return value;
			case "number": return numberToString(value);
			case "boolean": return booleanToString(value);
			case "bigint": return bigintToString ? bigintToString(value) : "0";
			case "symbol": return symbolToString ? symbolToString(value) : "Symbol()";
			case "undefined": return objectToString(value);
			case "function":
			case "object": {
				if (value === null) return objectToString(value);
				const valueAsRecord = value;
				const valueToString = lookupGetter(valueAsRecord, "toString");
				if (typeof valueToString === "function") {
					const stringified = valueToString(valueAsRecord);
					return typeof stringified === "string" ? stringified : objectToString(stringified);
				}
				return objectToString(value);
			}
			default: return objectToString(value);
		}
	}
	/**
	* This method automatically checks if the prop is function or getter and behaves accordingly.
	*
	* @param object - The object to look up the getter function in its prototype chain.
	* @param prop - The property name for which to find the getter function.
	* @returns The getter function found in the prototype chain or a fallback function.
	*/
	function lookupGetter(object, prop) {
		while (object !== null) {
			const desc = getOwnPropertyDescriptor(object, prop);
			if (desc) {
				if (desc.get) return unapply(desc.get);
				if (typeof desc.value === "function") return unapply(desc.value);
			}
			object = getPrototypeOf(object);
		}
		function fallbackValue() {
			return null;
		}
		return fallbackValue;
	}
	/**
	* Like lookupGetter, but for accessor properties only, and returns null
	* instead of a null-returning fallback when no getter exists on the chain.
	* Lets a caller fall back to a direct property read in environments that
	* lack the getter, where a fallback returning null would be indistinguishable
	* from a legitimate null value (e.g. namespaceURI of a no-namespace element).
	*
	* @param object - The object (usually a prototype) to start the lookup at.
	* @param prop - The accessor property name.
	* @returns The unapplied getter, or null if none was found.
	*/
	function lookupAccessor(object, prop) {
		while (object !== null) {
			const desc = getOwnPropertyDescriptor(object, prop);
			if (desc) return desc.get ? unapply(desc.get) : null;
			object = getPrototypeOf(object);
		}
		return null;
	}
	function isRegex(value) {
		if (!value) return false;
		try {
			regExpTest(value, "");
			return true;
		} catch (_unused) {
			return false;
		}
	}
	const html$1 = freeze([
		"a",
		"abbr",
		"acronym",
		"address",
		"area",
		"article",
		"aside",
		"audio",
		"b",
		"bdi",
		"bdo",
		"big",
		"blink",
		"blockquote",
		"body",
		"br",
		"button",
		"canvas",
		"caption",
		"center",
		"cite",
		"code",
		"col",
		"colgroup",
		"content",
		"data",
		"datalist",
		"dd",
		"decorator",
		"del",
		"details",
		"dfn",
		"dialog",
		"dir",
		"div",
		"dl",
		"dt",
		"element",
		"em",
		"fieldset",
		"figcaption",
		"figure",
		"font",
		"footer",
		"form",
		"h1",
		"h2",
		"h3",
		"h4",
		"h5",
		"h6",
		"head",
		"header",
		"hgroup",
		"hr",
		"html",
		"i",
		"img",
		"input",
		"ins",
		"kbd",
		"label",
		"legend",
		"li",
		"main",
		"map",
		"mark",
		"marquee",
		"menu",
		"menuitem",
		"meter",
		"nav",
		"nobr",
		"ol",
		"optgroup",
		"option",
		"output",
		"p",
		"picture",
		"pre",
		"progress",
		"q",
		"rp",
		"rt",
		"ruby",
		"s",
		"samp",
		"search",
		"section",
		"select",
		"shadow",
		"slot",
		"small",
		"source",
		"spacer",
		"span",
		"strike",
		"strong",
		"style",
		"sub",
		"summary",
		"sup",
		"table",
		"tbody",
		"td",
		"template",
		"textarea",
		"tfoot",
		"th",
		"thead",
		"time",
		"tr",
		"track",
		"tt",
		"u",
		"ul",
		"var",
		"video",
		"wbr"
	]);
	const svg$1 = freeze([
		"svg",
		"a",
		"altglyph",
		"altglyphdef",
		"altglyphitem",
		"animatecolor",
		"animatemotion",
		"animatetransform",
		"circle",
		"clippath",
		"defs",
		"desc",
		"ellipse",
		"filter",
		"font",
		"g",
		"glyph",
		"glyphref",
		"hkern",
		"image",
		"line",
		"lineargradient",
		"marker",
		"mask",
		"metadata",
		"mpath",
		"path",
		"pattern",
		"polygon",
		"polyline",
		"radialgradient",
		"rect",
		"stop",
		"style",
		"switch",
		"symbol",
		"text",
		"textpath",
		"title",
		"tref",
		"tspan",
		"view",
		"vkern"
	]);
	const svgFilters = freeze([
		"feBlend",
		"feColorMatrix",
		"feComponentTransfer",
		"feComposite",
		"feConvolveMatrix",
		"feDiffuseLighting",
		"feDisplacementMap",
		"feDistantLight",
		"feDropShadow",
		"feFlood",
		"feFuncA",
		"feFuncB",
		"feFuncG",
		"feFuncR",
		"feGaussianBlur",
		"feImage",
		"feMerge",
		"feMergeNode",
		"feMorphology",
		"feOffset",
		"fePointLight",
		"feSpecularLighting",
		"feSpotLight",
		"feTile",
		"feTurbulence"
	]);
	const svgDisallowed = freeze([
		"animate",
		"color-profile",
		"cursor",
		"discard",
		"font-face",
		"font-face-format",
		"font-face-name",
		"font-face-src",
		"font-face-uri",
		"foreignobject",
		"hatch",
		"hatchpath",
		"mesh",
		"meshgradient",
		"meshpatch",
		"meshrow",
		"missing-glyph",
		"script",
		"set",
		"solidcolor",
		"unknown",
		"use"
	]);
	const mathMl$1 = freeze([
		"math",
		"menclose",
		"merror",
		"mfenced",
		"mfrac",
		"mglyph",
		"mi",
		"mlabeledtr",
		"mmultiscripts",
		"mn",
		"mo",
		"mover",
		"mpadded",
		"mphantom",
		"mroot",
		"mrow",
		"ms",
		"mspace",
		"msqrt",
		"mstyle",
		"msub",
		"msup",
		"msubsup",
		"mtable",
		"mtd",
		"mtext",
		"mtr",
		"munder",
		"munderover",
		"mprescripts"
	]);
	const mathMlDisallowed = freeze([
		"maction",
		"maligngroup",
		"malignmark",
		"mlongdiv",
		"mscarries",
		"mscarry",
		"msgroup",
		"mstack",
		"msline",
		"msrow",
		"semantics",
		"annotation",
		"annotation-xml",
		"mprescripts",
		"none"
	]);
	const text = freeze(["#text"]);
	const html = freeze([
		"accept",
		"action",
		"align",
		"alt",
		"autocapitalize",
		"autocomplete",
		"autopictureinpicture",
		"autoplay",
		"background",
		"bgcolor",
		"border",
		"capture",
		"cellpadding",
		"cellspacing",
		"checked",
		"cite",
		"class",
		"clear",
		"color",
		"cols",
		"colspan",
		"command",
		"commandfor",
		"controls",
		"controlslist",
		"coords",
		"crossorigin",
		"datetime",
		"decoding",
		"default",
		"dir",
		"disabled",
		"disablepictureinpicture",
		"disableremoteplayback",
		"download",
		"draggable",
		"enctype",
		"enterkeyhint",
		"exportparts",
		"face",
		"for",
		"headers",
		"height",
		"hidden",
		"high",
		"href",
		"hreflang",
		"id",
		"inert",
		"inputmode",
		"integrity",
		"ismap",
		"kind",
		"label",
		"lang",
		"list",
		"loading",
		"loop",
		"low",
		"max",
		"maxlength",
		"media",
		"method",
		"min",
		"minlength",
		"multiple",
		"muted",
		"name",
		"nonce",
		"noshade",
		"novalidate",
		"nowrap",
		"open",
		"optimum",
		"part",
		"pattern",
		"placeholder",
		"playsinline",
		"popover",
		"popovertarget",
		"popovertargetaction",
		"poster",
		"preload",
		"pubdate",
		"radiogroup",
		"readonly",
		"rel",
		"required",
		"rev",
		"reversed",
		"role",
		"rows",
		"rowspan",
		"spellcheck",
		"scope",
		"selected",
		"shape",
		"size",
		"sizes",
		"slot",
		"span",
		"srclang",
		"start",
		"src",
		"srcset",
		"step",
		"style",
		"summary",
		"tabindex",
		"title",
		"translate",
		"type",
		"usemap",
		"valign",
		"value",
		"width",
		"wrap",
		"xmlns"
	]);
	const svg = freeze([
		"accent-height",
		"accumulate",
		"additive",
		"alignment-baseline",
		"amplitude",
		"ascent",
		"attributename",
		"attributetype",
		"azimuth",
		"basefrequency",
		"baseline-shift",
		"begin",
		"bias",
		"by",
		"class",
		"clip",
		"clippathunits",
		"clip-path",
		"clip-rule",
		"color",
		"color-interpolation",
		"color-interpolation-filters",
		"color-profile",
		"color-rendering",
		"cx",
		"cy",
		"d",
		"dx",
		"dy",
		"diffuseconstant",
		"direction",
		"display",
		"divisor",
		"dominant-baseline",
		"dur",
		"edgemode",
		"elevation",
		"end",
		"exponent",
		"fill",
		"fill-opacity",
		"fill-rule",
		"filter",
		"filterunits",
		"flood-color",
		"flood-opacity",
		"font-family",
		"font-size",
		"font-size-adjust",
		"font-stretch",
		"font-style",
		"font-variant",
		"font-weight",
		"fx",
		"fy",
		"g1",
		"g2",
		"glyph-name",
		"glyphref",
		"gradientunits",
		"gradienttransform",
		"height",
		"href",
		"id",
		"image-rendering",
		"in",
		"in2",
		"intercept",
		"k",
		"k1",
		"k2",
		"k3",
		"k4",
		"kerning",
		"keypoints",
		"keysplines",
		"keytimes",
		"lang",
		"lengthadjust",
		"letter-spacing",
		"kernelmatrix",
		"kernelunitlength",
		"lighting-color",
		"local",
		"marker-end",
		"marker-mid",
		"marker-start",
		"markerheight",
		"markerunits",
		"markerwidth",
		"maskcontentunits",
		"maskunits",
		"max",
		"mask",
		"mask-type",
		"media",
		"method",
		"mode",
		"min",
		"name",
		"numoctaves",
		"offset",
		"operator",
		"opacity",
		"order",
		"orient",
		"orientation",
		"origin",
		"overflow",
		"paint-order",
		"path",
		"pathlength",
		"patterncontentunits",
		"patterntransform",
		"patternunits",
		"pointer-events",
		"points",
		"preservealpha",
		"preserveaspectratio",
		"primitiveunits",
		"r",
		"rx",
		"ry",
		"radius",
		"refx",
		"refy",
		"repeatcount",
		"repeatdur",
		"restart",
		"result",
		"rotate",
		"scale",
		"seed",
		"shape-rendering",
		"slope",
		"specularconstant",
		"specularexponent",
		"spreadmethod",
		"startoffset",
		"stddeviation",
		"stitchtiles",
		"stop-color",
		"stop-opacity",
		"stroke-dasharray",
		"stroke-dashoffset",
		"stroke-linecap",
		"stroke-linejoin",
		"stroke-miterlimit",
		"stroke-opacity",
		"stroke",
		"stroke-width",
		"style",
		"surfacescale",
		"systemlanguage",
		"tabindex",
		"tablevalues",
		"targetx",
		"targety",
		"transform",
		"transform-origin",
		"text-anchor",
		"text-decoration",
		"text-orientation",
		"text-rendering",
		"textlength",
		"type",
		"u1",
		"u2",
		"unicode",
		"values",
		"vector-effect",
		"viewbox",
		"visibility",
		"version",
		"vert-adv-y",
		"vert-origin-x",
		"vert-origin-y",
		"width",
		"word-spacing",
		"wrap",
		"writing-mode",
		"xchannelselector",
		"ychannelselector",
		"x",
		"x1",
		"x2",
		"xmlns",
		"y",
		"y1",
		"y2",
		"z",
		"zoomandpan"
	]);
	const mathMl = freeze([
		"accent",
		"accentunder",
		"align",
		"bevelled",
		"close",
		"columnalign",
		"columnlines",
		"columnspacing",
		"columnspan",
		"denomalign",
		"depth",
		"dir",
		"display",
		"displaystyle",
		"encoding",
		"fence",
		"frame",
		"height",
		"href",
		"id",
		"largeop",
		"length",
		"linethickness",
		"lquote",
		"lspace",
		"mathbackground",
		"mathcolor",
		"mathsize",
		"mathvariant",
		"maxsize",
		"minsize",
		"movablelimits",
		"notation",
		"numalign",
		"open",
		"rowalign",
		"rowlines",
		"rowspacing",
		"rowspan",
		"rspace",
		"rquote",
		"scriptlevel",
		"scriptminsize",
		"scriptsizemultiplier",
		"selection",
		"separator",
		"separators",
		"stretchy",
		"subscriptshift",
		"supscriptshift",
		"symmetric",
		"voffset",
		"width",
		"xmlns"
	]);
	const xml = freeze([
		"xlink:href",
		"xml:id",
		"xlink:title",
		"xml:space",
		"xmlns:xlink"
	]);
	const MUSTACHE_EXPR = seal(/{{[\w\W]*|^[\w\W]*}}/g);
	const ERB_EXPR = seal(/<%[\w\W]*|^[\w\W]*%>/g);
	const TMPLIT_EXPR = seal(/\${[\w\W]*/g);
	const TMPL_MARKER = seal(/{{|}}|\${|<%|%>/);
	const NON_WHITESPACE = seal(/[^\t\n\f\r ]/);
	const NUL = seal(/\u0000/g);
	const DATA_ATTR = seal(/^data-[\-\w.\u00B7-\uFFFF]+$/);
	const ARIA_ATTR = seal(/^aria-[\-\w]+$/);
	const IS_ALLOWED_URI = seal(/^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i);
	const IS_SCRIPT_OR_DATA = seal(/^(?:\w+script|data):/i);
	const ATTR_WHITESPACE = seal(/[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g);
	const DOCTYPE_NAME = seal(/^html$/i);
	const CUSTOM_ELEMENT = seal(/^[a-z][.\w]*(-[.\w]+)+$/i);
	const ELEMENT_MARKUP_PROBE = seal(/<[/\w!]/g);
	const COMMENT_MARKUP_PROBE = seal(/<[/\w]/g);
	const COMMENT_UNSAFE = seal(/<[/\w]|^-?>|--!?>|<!-$/g);
	const FALLBACK_TAG_CLOSE = seal(/<\/no(script|embed|frames)/i);
	const SELF_CLOSING_TAG = seal(/\/>/i);
	const ATTR_VALUE_BREAKOUT = seal(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i);
	const LEADING_WHITESPACE = seal(/^[\r\n\t ]+/);
	const NODE_TYPE = {
		element: 1,
		text: 3,
		processingInstruction: 7,
		comment: 8,
		document: 9,
		documentFragment: 11
	};
	const LITERAL_TEXT_ELEMENTS = freeze(addToSet({}, [
		"style",
		"script",
		"xmp",
		"iframe",
		"noembed",
		"noframes",
		"plaintext",
		"noscript"
	]));
	const ESCAPABLE_TEXT_ELEMENTS = freeze(addToSet({}, ["textarea", "title"]));
	const VOID_ELEMENTS = freeze(addToSet({}, [
		"area",
		"base",
		"basefont",
		"bgsound",
		"br",
		"col",
		"embed",
		"frame",
		"hr",
		"img",
		"input",
		"keygen",
		"link",
		"meta",
		"param",
		"source",
		"track",
		"wbr"
	]));
	const getGlobal = function getGlobal() {
		return typeof window === "undefined" ? null : window;
	};
	/**
	* Creates a no-op policy for internal use only.
	* Don't export this function outside this module!
	* @param trustedTypes The policy factory.
	* @param purifyHostElement The Script element used to load DOMPurify (to determine policy name suffix).
	* @return The policy created (or null, if Trusted Types
	* are not supported or creating the policy failed).
	*/
	const _createTrustedTypesPolicy = function _createTrustedTypesPolicy(trustedTypes, purifyHostElement) {
		if (typeof trustedTypes !== "object" || typeof trustedTypes.createPolicy !== "function") return null;
		let suffix = null;
		const ATTR_NAME = "data-tt-policy-suffix";
		if (purifyHostElement && purifyHostElement.hasAttribute(ATTR_NAME)) suffix = purifyHostElement.getAttribute(ATTR_NAME);
		const policyName = "dompurify" + (suffix ? "#" + suffix : "");
		try {
			return trustedTypes.createPolicy(policyName, {
				createHTML(html) {
					return html;
				},
				createScriptURL(scriptUrl) {
					return scriptUrl;
				}
			});
		} catch (_) {
			console.warn("TrustedTypes policy " + policyName + " could not be created.");
			return null;
		}
	};
	const _createHooksMap = function _createHooksMap() {
		return {
			afterSanitizeAttributes: [],
			afterSanitizeElements: [],
			afterSanitizeShadowDOM: [],
			beforeSanitizeAttributes: [],
			beforeSanitizeElements: [],
			beforeSanitizeShadowDOM: [],
			uponSanitizeAttribute: [],
			uponSanitizeElement: [],
			uponSanitizeShadowNode: []
		};
	};
	/**
	* Resolve a set-valued configuration option.
	*
	* @param cfg the cloned, prototype-free configuration object
	* @param key the configuration property to read
	* @param fallback the set to use when the option is absent or not an array
	* @param options case transform, and an optional base set to extend a copy of
	* @returns a fresh set built from cfg[key], or the fallback
	*/
	const _resolveSetOption = function _resolveSetOption(cfg, key, fallback, options) {
		return objectHasOwnProperty(cfg, key) && arrayIsArray(cfg[key]) ? addToSet(options.base ? cloneSet(options.base) : {}, cfg[key], options.transform) : fallback;
	};
	/**
	* Resolve an object-valued configuration option.
	*
	* @param cfg the cloned, prototype-free configuration object
	* @param key the configuration property to read
	* @param fallback the read-only value to use when the option is absent
	* @returns a prototype-free clone of cfg[key], or the fallback
	*/
	const _resolveObjectOption = function _resolveObjectOption(cfg, key, fallback) {
		const value = objectHasOwnProperty(cfg, key) ? cfg[key] : void 0;
		return value && typeof value === "object" ? clone(value) : fallback;
	};
	function createDOMPurify() {
		let window = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : getGlobal();
		const DOMPurify = (root) => createDOMPurify(root);
		DOMPurify.version = "3.5.1";
		DOMPurify.removed = [];
		if (!window || !window.document || window.document.nodeType !== NODE_TYPE.document || !window.Element) {
			DOMPurify.isSupported = false;
			return DOMPurify;
		}
		let document = window.document;
		const originalDocument = document;
		const currentScript = originalDocument.currentScript;
		const HTMLTemplateElement = window.HTMLTemplateElement, Node = window.Node, Element = window.Element, NodeFilter = window.NodeFilter, DOMParser = window.DOMParser, MutationObserver = window.MutationObserver, trustedTypes = window.trustedTypes;
		const ElementPrototype = Element.prototype;
		const remove = lookupGetter(ElementPrototype, "remove");
		const removeChild = lookupGetter(ElementPrototype, "removeChild");
		const removeAttributeNode = lookupGetter(ElementPrototype, "removeAttributeNode");
		const getNextSibling = lookupGetter(ElementPrototype, "nextSibling");
		const getChildNodes = lookupGetter(ElementPrototype, "childNodes");
		const getParentNode = lookupGetter(ElementPrototype, "parentNode");
		const getShadowRoot = lookupGetter(ElementPrototype, "shadowRoot");
		const getAttributes = lookupGetter(ElementPrototype, "attributes");
		const getNodeType = Node && Node.prototype ? lookupGetter(Node.prototype, "nodeType") : null;
		const getNodeName = Node && Node.prototype ? lookupGetter(Node.prototype, "nodeName") : null;
		const getOwnerDocument = Node && Node.prototype ? lookupGetter(Node.prototype, "ownerDocument") : null;
		const _readNodeType = function _readNodeType(node) {
			return getNodeType ? getNodeType(node) : node.nodeType;
		};
		const _readNodeName = function _readNodeName(node) {
			return getNodeName ? getNodeName(node) : node.nodeName;
		};
		const getNamespaceURI = lookupAccessor(ElementPrototype, "namespaceURI");
		const _readNamespaceURI = function _readNamespaceURI(element) {
			return getNamespaceURI ? getNamespaceURI(element) : element.namespaceURI;
		};
		const _readAttributes = function _readAttributes(node) {
			return _readNodeType(node) === NODE_TYPE.element ? getAttributes(node) : null;
		};
		if (typeof HTMLTemplateElement === "function") {
			const template = document.createElement("template");
			if (template.content && template.content.ownerDocument) document = template.content.ownerDocument;
		}
		let trustedTypesPolicy;
		let emptyHTML = "";
		let defaultTrustedTypesPolicy;
		let defaultTrustedTypesPolicyResolved = false;
		let IN_TRUSTED_TYPES_POLICY = 0;
		const _assertNotInTrustedTypesPolicy = function _assertNotInTrustedTypesPolicy() {
			if (IN_TRUSTED_TYPES_POLICY > 0) throw typeErrorCreate("A configured TRUSTED_TYPES_POLICY callback (createHTML or createScriptURL) must not call DOMPurify.sanitize, as that causes infinite recursion. Do not pass a policy whose callbacks wrap DOMPurify as TRUSTED_TYPES_POLICY; see the \"DOMPurify and Trusted Types\" section of the README.");
		};
		const _createTrustedHTML = function _createTrustedHTML(html) {
			_assertNotInTrustedTypesPolicy();
			IN_TRUSTED_TYPES_POLICY++;
			try {
				return trustedTypesPolicy.createHTML(html);
			} finally {
				IN_TRUSTED_TYPES_POLICY--;
			}
		};
		const _signOutput = function _signOutput(html) {
			return trustedTypesPolicy && RETURN_TRUSTED_TYPE ? _createTrustedHTML(html) : html;
		};
		const _createTrustedScriptURL = function _createTrustedScriptURL(scriptUrl) {
			_assertNotInTrustedTypesPolicy();
			IN_TRUSTED_TYPES_POLICY++;
			try {
				return trustedTypesPolicy.createScriptURL(scriptUrl);
			} finally {
				IN_TRUSTED_TYPES_POLICY--;
			}
		};
		const _getDefaultTrustedTypesPolicy = function _getDefaultTrustedTypesPolicy() {
			if (!defaultTrustedTypesPolicyResolved) {
				defaultTrustedTypesPolicy = _createTrustedTypesPolicy(trustedTypes, currentScript);
				defaultTrustedTypesPolicyResolved = true;
			}
			return defaultTrustedTypesPolicy;
		};
		const _document = document, implementation = _document.implementation, createNodeIterator = _document.createNodeIterator, createDocumentFragment = _document.createDocumentFragment, getElementsByTagName = _document.getElementsByTagName;
		const importNode = originalDocument.importNode;
		let hooks = _createHooksMap();
		/**
		* Expose whether this browser supports running the full DOMPurify.
		*/
		DOMPurify.isSupported = typeof entries === "function" && typeof getParentNode === "function" && implementation && implementation.createHTMLDocument !== void 0;
		const MUSTACHE_EXPR$1 = MUSTACHE_EXPR, ERB_EXPR$1 = ERB_EXPR, TMPLIT_EXPR$1 = TMPLIT_EXPR, DATA_ATTR$1 = DATA_ATTR, ARIA_ATTR$1 = ARIA_ATTR, IS_SCRIPT_OR_DATA$1 = IS_SCRIPT_OR_DATA, ATTR_WHITESPACE$1 = ATTR_WHITESPACE, CUSTOM_ELEMENT$1 = CUSTOM_ELEMENT;
		let IS_ALLOWED_URI$1 = IS_ALLOWED_URI;
		/**
		* We consider the elements and attributes below to be safe. Ideally
		* don't add any new ones but feel free to remove unwanted ones.
		*/
		let ALLOWED_TAGS = null;
		const DEFAULT_ALLOWED_TAGS = addToSet({}, [
			...html$1,
			...svg$1,
			...svgFilters,
			...mathMl$1,
			...text
		]);
		let ALLOWED_ATTR = null;
		const DEFAULT_ALLOWED_ATTR = addToSet({}, [
			...html,
			...svg,
			...mathMl,
			...xml
		]);
		let CUSTOM_ELEMENT_HANDLING = null;
		let FORBID_TAGS = null;
		let FORBID_ATTR = null;
		const EXTRA_ELEMENT_HANDLING = Object.seal(create(null, {
			tagCheck: {
				writable: true,
				configurable: false,
				enumerable: true,
				value: null
			},
			attributeCheck: {
				writable: true,
				configurable: false,
				enumerable: true,
				value: null
			}
		}));
		let ALLOW_ARIA_ATTR = true;
		let ALLOW_DATA_ATTR = true;
		let ALLOW_UNKNOWN_PROTOCOLS = false;
		let ALLOW_SELF_CLOSE_IN_ATTR = true;
		let SAFE_FOR_TEMPLATES = false;
		let SAFE_FOR_XML = true;
		let WHOLE_DOCUMENT = false;
		let SET_CONFIG = false;
		let SET_CONFIG_ALLOWED_TAGS = null;
		let SET_CONFIG_ALLOWED_ATTR = null;
		let FORCE_BODY = false;
		let RETURN_DOM = false;
		let RETURN_DOM_FRAGMENT = false;
		let RETURN_TRUSTED_TYPE = false;
		let SANITIZE_DOM = true;
		let SANITIZE_NAMED_PROPS = false;
		const SANITIZE_NAMED_PROPS_PREFIX = "user-content-";
		let KEEP_CONTENT = true;
		let IN_PLACE = false;
		let IN_PLACE_VISITED = null;
		let IN_PLACE_RETURNS = null;
		let USE_PROFILES = false;
		let FORBID_CONTENTS = null;
		const DEFAULT_FORBID_CONTENTS = addToSet({}, [
			"annotation-xml",
			"audio",
			"colgroup",
			"desc",
			"foreignobject",
			"head",
			"iframe",
			"math",
			"mi",
			"mn",
			"mo",
			"ms",
			"mtext",
			"noembed",
			"noframes",
			"noscript",
			"plaintext",
			"script",
			"selectedcontent",
			"style",
			"svg",
			"template",
			"thead",
			"title",
			"video",
			"xmp"
		]);
		let DATA_URI_TAGS = null;
		const DEFAULT_DATA_URI_TAGS = addToSet({}, [
			"audio",
			"video",
			"img",
			"source",
			"image",
			"track"
		]);
		let URI_SAFE_ATTRIBUTES = null;
		const DEFAULT_URI_SAFE_ATTRIBUTES = addToSet({}, [
			"alt",
			"class",
			"for",
			"id",
			"label",
			"name",
			"pattern",
			"placeholder",
			"role",
			"summary",
			"title",
			"value",
			"style",
			"xmlns"
		]);
		const MATHML_NAMESPACE = "http://www.w3.org/1998/Math/MathML";
		const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
		const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
		let NAMESPACE = HTML_NAMESPACE;
		let IS_EMPTY_INPUT = false;
		let ALLOWED_NAMESPACES = null;
		const DEFAULT_ALLOWED_NAMESPACES = addToSet({}, [
			MATHML_NAMESPACE,
			SVG_NAMESPACE,
			HTML_NAMESPACE
		], stringToString);
		const DEFAULT_MATHML_TEXT_INTEGRATION_POINTS = freeze(addToSet({}, [
			"mi",
			"mo",
			"mn",
			"ms",
			"mtext"
		]));
		let MATHML_TEXT_INTEGRATION_POINTS = null;
		const DEFAULT_HTML_INTEGRATION_POINTS = freeze(addToSet({}, ["annotation-xml"]));
		let HTML_INTEGRATION_POINTS = null;
		const DEFAULT_CUSTOM_ELEMENT_HANDLING = freeze(create(null));
		const COMMON_SVG_AND_HTML_ELEMENTS = addToSet({}, [
			"title",
			"style",
			"font",
			"a",
			"script"
		]);
		let PARSER_MEDIA_TYPE = null;
		const SUPPORTED_PARSER_MEDIA_TYPES = ["application/xhtml+xml", "text/html"];
		const DEFAULT_PARSER_MEDIA_TYPE = "text/html";
		let transformCaseFunc = null;
		let CONFIG = null;
		let ACTIVE_CONFIG = null;
		const formElement = document.createElement("form");
		const isRegexOrFunction = function isRegexOrFunction(testValue) {
			return testValue instanceof RegExp || testValue instanceof Function;
		};
		/**
		* _parseConfig
		*
		* @param cfg optional config literal
		*/
		const _parseConfig = function _parseConfig() {
			let cfg = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
			if (!cfg || typeof cfg !== "object") cfg = {};
			cfg = clone(cfg);
			PARSER_MEDIA_TYPE = SUPPORTED_PARSER_MEDIA_TYPES.indexOf(cfg.PARSER_MEDIA_TYPE) === -1 ? DEFAULT_PARSER_MEDIA_TYPE : cfg.PARSER_MEDIA_TYPE;
			transformCaseFunc = PARSER_MEDIA_TYPE === "application/xhtml+xml" ? stringToString : stringToLowerCase;
			ALLOWED_TAGS = _resolveSetOption(cfg, "ALLOWED_TAGS", DEFAULT_ALLOWED_TAGS, { transform: transformCaseFunc });
			ALLOWED_ATTR = _resolveSetOption(cfg, "ALLOWED_ATTR", DEFAULT_ALLOWED_ATTR, { transform: transformCaseFunc });
			ALLOWED_NAMESPACES = _resolveSetOption(cfg, "ALLOWED_NAMESPACES", DEFAULT_ALLOWED_NAMESPACES, { transform: stringToString });
			URI_SAFE_ATTRIBUTES = _resolveSetOption(cfg, "ADD_URI_SAFE_ATTR", DEFAULT_URI_SAFE_ATTRIBUTES, {
				transform: transformCaseFunc,
				base: DEFAULT_URI_SAFE_ATTRIBUTES
			});
			DATA_URI_TAGS = _resolveSetOption(cfg, "ADD_DATA_URI_TAGS", DEFAULT_DATA_URI_TAGS, {
				transform: transformCaseFunc,
				base: DEFAULT_DATA_URI_TAGS
			});
			FORBID_CONTENTS = _resolveSetOption(cfg, "FORBID_CONTENTS", DEFAULT_FORBID_CONTENTS, { transform: transformCaseFunc });
			FORBID_TAGS = _resolveSetOption(cfg, "FORBID_TAGS", create(null), { transform: transformCaseFunc });
			FORBID_ATTR = _resolveSetOption(cfg, "FORBID_ATTR", create(null), { transform: transformCaseFunc });
			USE_PROFILES = objectHasOwnProperty(cfg, "USE_PROFILES") ? cfg.USE_PROFILES && typeof cfg.USE_PROFILES === "object" ? clone(cfg.USE_PROFILES) : cfg.USE_PROFILES : false;
			ALLOW_ARIA_ATTR = cfg.ALLOW_ARIA_ATTR !== false;
			ALLOW_DATA_ATTR = cfg.ALLOW_DATA_ATTR !== false;
			ALLOW_UNKNOWN_PROTOCOLS = cfg.ALLOW_UNKNOWN_PROTOCOLS || false;
			ALLOW_SELF_CLOSE_IN_ATTR = cfg.ALLOW_SELF_CLOSE_IN_ATTR !== false;
			SAFE_FOR_TEMPLATES = cfg.SAFE_FOR_TEMPLATES || false;
			SAFE_FOR_XML = cfg.SAFE_FOR_XML !== false;
			WHOLE_DOCUMENT = cfg.WHOLE_DOCUMENT || false;
			RETURN_DOM = cfg.RETURN_DOM || false;
			RETURN_DOM_FRAGMENT = cfg.RETURN_DOM_FRAGMENT || false;
			RETURN_TRUSTED_TYPE = cfg.RETURN_TRUSTED_TYPE || false;
			FORCE_BODY = cfg.FORCE_BODY || false;
			SANITIZE_DOM = cfg.SANITIZE_DOM !== false;
			SANITIZE_NAMED_PROPS = cfg.SANITIZE_NAMED_PROPS || false;
			KEEP_CONTENT = cfg.KEEP_CONTENT !== false;
			IN_PLACE = cfg.IN_PLACE || false;
			IS_ALLOWED_URI$1 = isRegex(cfg.ALLOWED_URI_REGEXP) ? cfg.ALLOWED_URI_REGEXP : IS_ALLOWED_URI;
			NAMESPACE = typeof cfg.NAMESPACE === "string" ? cfg.NAMESPACE : HTML_NAMESPACE;
			MATHML_TEXT_INTEGRATION_POINTS = _resolveObjectOption(cfg, "MATHML_TEXT_INTEGRATION_POINTS", DEFAULT_MATHML_TEXT_INTEGRATION_POINTS);
			HTML_INTEGRATION_POINTS = _resolveObjectOption(cfg, "HTML_INTEGRATION_POINTS", DEFAULT_HTML_INTEGRATION_POINTS);
			const customElementHandling = _resolveObjectOption(cfg, "CUSTOM_ELEMENT_HANDLING", DEFAULT_CUSTOM_ELEMENT_HANDLING);
			CUSTOM_ELEMENT_HANDLING = create(null);
			if (objectHasOwnProperty(customElementHandling, "tagNameCheck") && isRegexOrFunction(customElementHandling.tagNameCheck)) CUSTOM_ELEMENT_HANDLING.tagNameCheck = customElementHandling.tagNameCheck;
			if (objectHasOwnProperty(customElementHandling, "attributeNameCheck") && isRegexOrFunction(customElementHandling.attributeNameCheck)) CUSTOM_ELEMENT_HANDLING.attributeNameCheck = customElementHandling.attributeNameCheck;
			if (objectHasOwnProperty(customElementHandling, "allowCustomizedBuiltInElements") && typeof customElementHandling.allowCustomizedBuiltInElements === "boolean") CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements = customElementHandling.allowCustomizedBuiltInElements;
			seal(CUSTOM_ELEMENT_HANDLING);
			if (SAFE_FOR_TEMPLATES) ALLOW_DATA_ATTR = false;
			if (RETURN_DOM_FRAGMENT) RETURN_DOM = true;
			if (USE_PROFILES) {
				if ((objectHasOwnProperty(cfg, "ALLOWED_TAGS") || objectHasOwnProperty(cfg, "ALLOWED_ATTR")) && typeof console !== "undefined" && typeof console.warn === "function") console.warn("DOMPurify: USE_PROFILES overrides ALLOWED_TAGS and ALLOWED_ATTR. Do not use these options together.");
				ALLOWED_TAGS = addToSet({}, text);
				ALLOWED_ATTR = create(null);
				if (USE_PROFILES.html === true) {
					addToSet(ALLOWED_TAGS, html$1);
					addToSet(ALLOWED_ATTR, html);
				}
				if (USE_PROFILES.svg === true) {
					addToSet(ALLOWED_TAGS, svg$1);
					addToSet(ALLOWED_ATTR, svg);
					addToSet(ALLOWED_ATTR, xml);
				}
				if (USE_PROFILES.svgFilters === true) {
					addToSet(ALLOWED_TAGS, svgFilters);
					addToSet(ALLOWED_ATTR, svg);
					addToSet(ALLOWED_ATTR, xml);
				}
				if (USE_PROFILES.mathMl === true) {
					addToSet(ALLOWED_TAGS, mathMl$1);
					addToSet(ALLOWED_ATTR, mathMl);
					addToSet(ALLOWED_ATTR, xml);
				}
			}
			EXTRA_ELEMENT_HANDLING.tagCheck = null;
			EXTRA_ELEMENT_HANDLING.attributeCheck = null;
			if (objectHasOwnProperty(cfg, "ADD_TAGS")) {
				if (typeof cfg.ADD_TAGS === "function") EXTRA_ELEMENT_HANDLING.tagCheck = cfg.ADD_TAGS;
				else if (arrayIsArray(cfg.ADD_TAGS)) {
					if (ALLOWED_TAGS === DEFAULT_ALLOWED_TAGS) ALLOWED_TAGS = cloneSet(ALLOWED_TAGS);
					addToSet(ALLOWED_TAGS, cfg.ADD_TAGS, transformCaseFunc);
				}
			}
			if (objectHasOwnProperty(cfg, "ADD_ATTR")) {
				if (typeof cfg.ADD_ATTR === "function") EXTRA_ELEMENT_HANDLING.attributeCheck = cfg.ADD_ATTR;
				else if (arrayIsArray(cfg.ADD_ATTR)) {
					if (ALLOWED_ATTR === DEFAULT_ALLOWED_ATTR) ALLOWED_ATTR = cloneSet(ALLOWED_ATTR);
					addToSet(ALLOWED_ATTR, cfg.ADD_ATTR, transformCaseFunc);
				}
			}
			if (objectHasOwnProperty(cfg, "ADD_FORBID_CONTENTS") && arrayIsArray(cfg.ADD_FORBID_CONTENTS)) {
				if (FORBID_CONTENTS === DEFAULT_FORBID_CONTENTS) FORBID_CONTENTS = cloneSet(FORBID_CONTENTS);
				addToSet(FORBID_CONTENTS, cfg.ADD_FORBID_CONTENTS, transformCaseFunc);
			}
			if (KEEP_CONTENT) ALLOWED_TAGS["#text"] = true;
			if (WHOLE_DOCUMENT) addToSet(ALLOWED_TAGS, [
				"html",
				"head",
				"body"
			]);
			if (ALLOWED_TAGS.table) {
				ALLOWED_TAGS.tbody = true;
				delete FORBID_TAGS.tbody;
			}
			if (cfg.TRUSTED_TYPES_POLICY) {
				if (typeof cfg.TRUSTED_TYPES_POLICY.createHTML !== "function") throw typeErrorCreate("TRUSTED_TYPES_POLICY configuration option must provide a \"createHTML\" hook.");
				if (typeof cfg.TRUSTED_TYPES_POLICY.createScriptURL !== "function") throw typeErrorCreate("TRUSTED_TYPES_POLICY configuration option must provide a \"createScriptURL\" hook.");
				const previousTrustedTypesPolicy = trustedTypesPolicy;
				trustedTypesPolicy = cfg.TRUSTED_TYPES_POLICY;
				try {
					emptyHTML = _createTrustedHTML("");
				} catch (error) {
					trustedTypesPolicy = previousTrustedTypesPolicy;
					throw error;
				}
			} else if (cfg.TRUSTED_TYPES_POLICY === null) {
				trustedTypesPolicy = void 0;
				emptyHTML = "";
			} else {
				if (trustedTypesPolicy === void 0) trustedTypesPolicy = _getDefaultTrustedTypesPolicy();
				if (trustedTypesPolicy && typeof emptyHTML === "string") emptyHTML = _createTrustedHTML("");
			}
			CONFIG = freeze(cfg);
		};
		const ALL_SVG_TAGS = addToSet({}, [
			...svg$1,
			...svgFilters,
			...svgDisallowed
		]);
		const ALL_MATHML_TAGS = addToSet({}, [...mathMl$1, ...mathMlDisallowed]);
		/**
		* Namespace rules for an element in the SVG namespace.
		*
		* @param tagName the element's lowercase tag name
		* @param parentNamespace the (possibly simulated) parent's namespace
		* @param parentTagName the parent's lowercase tag name
		* @returns true if a spec-compliant parser could produce this element
		*/
		const _checkSvgNamespace = function _checkSvgNamespace(tagName, parentNamespace, parentTagName) {
			if (parentNamespace === HTML_NAMESPACE) return tagName === "svg";
			if (parentNamespace === MATHML_NAMESPACE) return tagName === "svg" && (parentTagName === "annotation-xml" || MATHML_TEXT_INTEGRATION_POINTS[parentTagName]);
			return Boolean(ALL_SVG_TAGS[tagName]);
		};
		/**
		* Namespace rules for an element in the MathML namespace.
		*
		* @param tagName the element's lowercase tag name
		* @param parentNamespace the (possibly simulated) parent's namespace
		* @param parentTagName the parent's lowercase tag name
		* @returns true if a spec-compliant parser could produce this element
		*/
		const _checkMathMlNamespace = function _checkMathMlNamespace(tagName, parentNamespace, parentTagName) {
			if (parentNamespace === HTML_NAMESPACE) return tagName === "math";
			if (parentNamespace === SVG_NAMESPACE) return tagName === "math" && HTML_INTEGRATION_POINTS[parentTagName];
			return Boolean(ALL_MATHML_TAGS[tagName]);
		};
		/**
		* Namespace rules for an element in the HTML namespace.
		*
		* @param tagName the element's lowercase tag name
		* @param parentNamespace the (possibly simulated) parent's namespace
		* @param parentTagName the parent's lowercase tag name
		* @returns true if a spec-compliant parser could produce this element
		*/
		const _checkHtmlNamespace = function _checkHtmlNamespace(tagName, parentNamespace, parentTagName) {
			if (parentNamespace === SVG_NAMESPACE && !HTML_INTEGRATION_POINTS[parentTagName]) return false;
			if (parentNamespace === MATHML_NAMESPACE && !MATHML_TEXT_INTEGRATION_POINTS[parentTagName]) return false;
			return !ALL_MATHML_TAGS[tagName] && (COMMON_SVG_AND_HTML_ELEMENTS[tagName] || !ALL_SVG_TAGS[tagName]);
		};
		/**
		* @param element a DOM element whose namespace is being checked
		* @returns Return false if the element has a
		*  namespace that a spec-compliant parser would never
		*  return. Return true otherwise.
		*/
		const _checkValidNamespace = function _checkValidNamespace(element) {
			const elementNamespace = _readNamespaceURI(element);
			const tagName = stringToLowerCase(_readNodeName(element));
			const parentNode = getParentNode(element);
			let parentNamespace = NAMESPACE;
			let parentTagName = "template";
			if (parentNode && _readNodeType(parentNode) === NODE_TYPE.element) {
				parentNamespace = _readNamespaceURI(parentNode);
				parentTagName = stringToLowerCase(_readNodeName(parentNode));
			}
			if (!ALLOWED_NAMESPACES[elementNamespace]) return false;
			if (elementNamespace === SVG_NAMESPACE) return _checkSvgNamespace(tagName, parentNamespace, parentTagName);
			if (elementNamespace === MATHML_NAMESPACE) return _checkMathMlNamespace(tagName, parentNamespace, parentTagName);
			if (elementNamespace === HTML_NAMESPACE) return _checkHtmlNamespace(tagName, parentNamespace, parentTagName);
			return PARSER_MEDIA_TYPE === "application/xhtml+xml";
		};
		/**
		* _forceRemove
		*
		* @param node a DOM node
		*/
		const _forceRemove = function _forceRemove(node) {
			arrayPush(DOMPurify.removed, { element: node });
			_unmarkVisited(node);
			try {
				getParentNode(node).removeChild(node);
			} catch (_) {
				remove(node);
				if (!getParentNode(node)) throw typeErrorCreate("a node selected for removal could not be detached from its tree and cannot be safely returned; refusing to sanitize in place");
			}
		};
		/**
		* Removes an Attr node as that exact node, without book-keeping. Name-based
		* removal lowercases the name in HTML documents and would miss a
		* case-preserved one such as `ONERROR`, so it is only the fallback for
		* clobbered or detached nodes.
		*
		* @param element the element to strip the attribute from
		* @param attribute the Attr node to remove
		* @param name the attribute's name, for the fallback path
		*/
		const _stripAttributeNode = function _stripAttributeNode(element, attribute, name) {
			try {
				removeAttributeNode(element, attribute);
			} catch (_) {
				try {
					element.removeAttribute(name);
				} catch (_) {}
			}
		};
		/**
		* Fail-closed teardown of an in-place root: strip every disallowed attribute
		* in the subtree first, so nothing armed is left behind, then remove all
		* children and the root's own attributes.
		*
		* @param root the in-place root to empty
		*/
		const _neutralizeRoot = function _neutralizeRoot(root) {
			_neutralizeSubtree(root);
			const childNodes = getChildNodes(root);
			if (childNodes) arrayForEach(arraySlice(childNodes), (child) => {
				try {
					removeChild(root, child);
				} catch (_) {}
			});
			if (_readNodeType(root) === NODE_TYPE.element) _stripAttributes(root, false);
		};
		/**
		* Removes an attribute, preferably as its exact Attr node: name-based
		* removal lowercases the name in HTML documents and misses case-preserved
		* names, e.g. from imported XHTML.
		*
		* @param name an Attribute name
		* @param element a DOM node
		* @param attr the exact Attr node to remove, when the caller has it
		*/
		const _removeAttribute = function _removeAttribute(name, element, attr) {
			if (!attr) try {
				attr = element.getAttributeNode(name);
			} catch (_) {
				attr = null;
			}
			arrayPush(DOMPurify.removed, {
				attribute: attr || null,
				from: element
			});
			if (attr) _stripAttributeNode(element, attr, name);
			else try {
				element.removeAttribute(name);
			} catch (_) {}
			if (name === "is") {
				if (RETURN_DOM || RETURN_DOM_FRAGMENT) try {
					_forceRemove(element);
				} catch (_) {}
				else try {
					element.setAttribute(name, "");
				} catch (_) {}
			}
		};
		/**
		* Removes an element's attributes without book-keeping. Used to neutralize
		* nodes discarded from an in-place tree.
		*
		* @param element the element to strip
		* @param keepAllowed whether attributes on the allowlist stay
		*/
		const _stripAttributes = function _stripAttributes(element, keepAllowed) {
			const attributes = getAttributes(element);
			if (!attributes) return;
			for (let i = attributes.length - 1; i >= 0; --i) {
				const attribute = attributes[i];
				const name = attribute && attribute.name;
				if (typeof name === "string" && !(keepAllowed && ALLOWED_ATTR[transformCaseFunc(name)])) _stripAttributeNode(element, attribute, name);
			}
		};
		/**
		* Iterative depth-first walk, so deep trees cannot overflow the call stack,
		* reading through the cached getters, so clobbering cannot hide children.
		* When `visit` returns false, the node's children are skipped. With
		* `intoShadow`, open shadow roots are walked after their host's children.
		*
		* @param root where to start
		* @param visit called for every node
		* @param intoShadow whether to enter open shadow roots
		*/
		const _walkTree = function _walkTree(root, visit) {
			let intoShadow = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : false;
			const stack = [root];
			while (stack.length > 0) {
				const node = stack.pop();
				if (visit(node) === false) continue;
				if (intoShadow && _readNodeType(node) === NODE_TYPE.element) {
					const shadowRoot = getShadowRoot(node);
					if (_isDocumentFragment(shadowRoot)) stack.push(shadowRoot);
				}
				const childNodes = getChildNodes(node);
				if (childNodes) for (let i = childNodes.length - 1; i >= 0; --i) stack.push(childNodes[i]);
			}
		};
		/**
		* Strips disallowed attributes from every element of a discarded subtree,
		* so a handler that is already queued (a loading image) cannot fire.
		*
		* @param root the root of a removed subtree
		*/
		const _neutralizeSubtree = function _neutralizeSubtree(root) {
			_walkTree(root, (node) => {
				if (_readNodeType(node) === NODE_TYPE.element) _stripAttributes(node, true);
			});
		};
		/**
		* All nodes under `root`, root first, including open shadow roots. Template
		* content is not entered, it is inert.
		*
		* @param root the in-place root
		* @return the nodes
		*/
		const _collectLiveNodes = function _collectLiveNodes(root) {
			const nodes = [];
			_walkTree(root, (node) => {
				nodes.push(node);
			}, true);
			return nodes;
		};
		/**
		* Watches every <selectedcontent> under the in-place root. The engine
		* re-mirrors the selected <option> into it whenever the walk changes the
		* selection, and drops the previous copy armed and otherwise out of reach.
		*
		* @param before the root's nodes, collected before the walk
		* @return the observer, or null if there is nothing to watch
		*/
		const _observeMirrorTargets = function _observeMirrorTargets(before) {
			let observer = null;
			if (!MutationObserver) return observer;
			arrayForEach(before, (node) => {
				if (_readNodeType(node) === NODE_TYPE.element && transformCaseFunc(_readNodeName(node)) === "selectedcontent") {
					observer = observer || new MutationObserver(() => void 0);
					observer.observe(node, { childList: true });
				}
			});
			return observer;
		};
		/**
		* Neutralizes every mirror copy that entered or left a watched
		* <selectedcontent>, wherever it is now.
		*
		* @param observer the observer from _observeMirrorTargets
		*/
		const _neutralizeMirrorCopies = function _neutralizeMirrorCopies(observer) {
			arrayForEach(observer.takeRecords(), (record) => {
				arrayForEach(record.addedNodes, _neutralizeSubtree);
				arrayForEach(record.removedNodes, _neutralizeSubtree);
			});
			observer.disconnect();
		};
		/**
		* Strips disallowed attributes from every element that was under the
		* in-place root when the call started and no longer is, whatever removed
		* or moved it.
		*
		* @param root the in-place root
		* @param before the root's nodes, collected before the walk
		*/
		const _neutralizeEscapedElements = function _neutralizeEscapedElements(root, before) {
			const reachable = setCreate();
			arrayForEach(_collectLiveNodes(root), (node) => {
				if (_readNodeType(node) === NODE_TYPE.element) setAdd(reachable, node);
			});
			arrayForEach(before, (node) => {
				if (_readNodeType(node) === NODE_TYPE.element && !setHas(reachable, node)) _stripAttributes(node, true);
			});
		};
		/**
		* Neutralizes everything that left the in-place tree during the call: what
		* DOMPurify removed, and what hooks or custom elements removed or moved out.
		*
		* @param root the in-place root
		* @param before the root's nodes, collected before the walk
		* @return true if the root itself was removed
		*/
		const _neutralizeDiscarded = function _neutralizeDiscarded(root, before) {
			let rootRemoved = false;
			arrayForEach(DOMPurify.removed, (entry) => {
				if (entry.element) {
					rootRemoved = rootRemoved || entry.element === root;
					_neutralizeSubtree(entry.element);
				}
			});
			_neutralizeEscapedElements(root, before);
			return rootRemoved;
		};
		/**
		* Fail-closed teardown of an in-place tree that cannot be returned: empties
		* the root and neutralizes everything that was under it, open shadow roots
		* included.
		*
		* @param root the in-place root
		* @param before the root's nodes, collected before the walk
		*/
		const _failClosed = function _failClosed(root, before) {
			_neutralizeRoot(root);
			_neutralizeDiscarded(root, before);
		};
		const MAX_UNVISITED_ROUNDS = 8;
		/**
		* The walk only moves forward, so a node moved to a position it already
		* passed is never visited. Give every original node that is still in the
		* tree but unvisited the normal treatment, hooks included. Nodes created
		* during the call are left alone. Fails closed if the tree keeps changing.
		*
		* @param root the in-place root
		* @param before the root's nodes, collected before the walk
		*/
		const _sanitizeUnvisitedNodes = function _sanitizeUnvisitedNodes(root, before) {
			const visited = IN_PLACE_VISITED;
			let original = null;
			const getOriginal = () => {
				if (!original) {
					original = setCreate();
					arrayForEach(before, (beforeNode) => {
						setAdd(original, beforeNode);
					});
				}
				return original;
			};
			for (let round = 0;; round++) {
				const live = _collectLiveNodes(root);
				const containers = [root];
				let pending = false;
				arrayForEach(live, (node) => {
					if (_readNodeType(node) === NODE_TYPE.documentFragment) arrayPush(containers, node);
					else if (!pending && !setHas(visited, node)) pending = setHas(getOriginal(), node);
				});
				if (!pending) return;
				if (round >= MAX_UNVISITED_ROUNDS) throw typeErrorCreate("the tree kept changing during in-place sanitization; refusing to return it");
				arrayForEach(containers, (container, index) => {
					_sanitizeUnvisitedIn(container, index > 0, root, getOriginal());
				});
			}
		};
		/**
		* One _sanitizeUnvisitedNodes pass over the root or an open shadow root.
		*
		* @param container the root or an open shadow root
		* @param inShadow whether container is a shadow root
		* @param root the in-place root
		* @param original the root's nodes collected before the walk, as a set
		*/
		const _sanitizeUnvisitedIn = function _sanitizeUnvisitedIn(container, inShadow, root, original) {
			const iterator = _createNodeIterator(container);
			let node;
			while (node = iterator.nextNode()) {
				if (!setHas(original, node) || setHas(IN_PLACE_VISITED, node)) continue;
				if (inShadow) _executeHooks(hooks.uponSanitizeShadowNode, node, null);
				_sanitizeNode(node, root);
			}
		};
		/**
		* Records that _sanitizeElements processed `node`. No-op outside IN_PLACE.
		* Fails closed when a node that left the tree comes back too often.
		*
		* @param node the node being processed
		*/
		const _markVisited = function _markVisited(node) {
			if (!IN_PLACE_VISITED) return;
			setAdd(IN_PLACE_VISITED, node);
			const returns = mapGet(IN_PLACE_RETURNS, node);
			if (returns === void 0) return;
			if (returns >= MAX_UNVISITED_ROUNDS) throw typeErrorCreate("the tree kept changing during in-place sanitization; refusing to return it");
			mapSet(IN_PLACE_RETURNS, node, returns + 1);
		};
		/**
		* Forgets that `node` was processed: it was removed or detached. If a hook
		* or custom element puts it back, _sanitizeUnvisitedNodes handles it again.
		*
		* @param node the node that left the tree
		*/
		const _unmarkVisited = function _unmarkVisited(node) {
			if (!IN_PLACE_VISITED) return;
			setDelete(IN_PLACE_VISITED, node);
			if (mapGet(IN_PLACE_RETURNS, node) === void 0) mapSet(IN_PLACE_RETURNS, node, 0);
		};
		/**
		* Patch-linkage attributes (declarative partial updates): `patchsrc`
		* always, `for` everywhere except on <label> and <output>. Gated on
		* SAFE_FOR_XML. Shared by the IN_PLACE pre-pass and _isValidAttribute.
		*
		* @param lcName the transformCaseFunc'd attribute name
		* @param lcTag the transformCaseFunc'd tag name of the carrying element
		* @return true if the attribute is patch linkage and must be dropped
		*/
		const _isPatchLinkageAttribute = function _isPatchLinkageAttribute(lcName, lcTag) {
			if (!SAFE_FOR_XML) return false;
			if (lcName === "patchsrc") return true;
			return lcName === "for" && lcTag !== "label" && lcTag !== "output";
		};
		/**
		* IN_PLACE pre-pass: sever all patch linkage before the walk, so no patch
		* can fire mid-walk into a part of the tree the walker already passed.
		* Removes range markers (processing instructions, comments with markup)
		* and strips linkage attributes. It cannot undo a patch that already fired.
		*
		* TODO: if the shipped feature can patch through `for` on <label>/<output>,
		* drop that pair here too.
		*
		* @param root the in-place root to sweep
		*/
		const _neutralizePatchLinkage = function _neutralizePatchLinkage(root) {
			if (!SAFE_FOR_XML) return;
			_walkTree(root, (node) => {
				const nodeType = _readNodeType(node);
				if (nodeType === NODE_TYPE.processingInstruction || nodeType === NODE_TYPE.comment && regExpTest(COMMENT_MARKUP_PROBE, node.data)) {
					try {
						remove(node);
					} catch (_) {}
					return false;
				}
				if (nodeType === NODE_TYPE.element) {
					const element = node;
					const lcTag = transformCaseFunc(_readNodeName(node));
					try {
						if (element.hasAttribute && element.hasAttribute("patchsrc")) element.removeAttribute("patchsrc");
						if (element.hasAttribute && element.hasAttribute("for") && _isPatchLinkageAttribute("for", lcTag)) element.removeAttribute("for");
					} catch (_) {}
				}
				return true;
			});
		};
		/**
		* _initDocument
		*
		* @param dirty - a string of dirty markup
		* @return a DOM, filled with the dirty markup
		*/
		const _initDocument = function _initDocument(dirty) {
			let doc = null;
			let leadingWhitespace = null;
			if (FORCE_BODY) dirty = "<remove></remove>" + dirty;
			else {
				const matches = stringMatch(dirty, LEADING_WHITESPACE);
				leadingWhitespace = matches && matches[0];
			}
			if (PARSER_MEDIA_TYPE === "application/xhtml+xml" && NAMESPACE === HTML_NAMESPACE) dirty = "<html xmlns=\"http://www.w3.org/1999/xhtml\"><head></head><body>" + dirty + "</body></html>";
			const dirtyPayload = trustedTypesPolicy ? _createTrustedHTML(dirty) : dirty;
			if (NAMESPACE === HTML_NAMESPACE) try {
				doc = new DOMParser().parseFromString(dirtyPayload, PARSER_MEDIA_TYPE);
			} catch (_) {}
			if (!doc || !doc.documentElement) {
				doc = implementation.createDocument(NAMESPACE, "template", null);
				try {
					doc.documentElement.innerHTML = IS_EMPTY_INPUT ? emptyHTML : dirtyPayload;
				} catch (_) {}
			}
			const body = doc.body || doc.documentElement;
			if (dirty && leadingWhitespace) body.insertBefore(document.createTextNode(leadingWhitespace), body.childNodes[0] || null);
			if (NAMESPACE === HTML_NAMESPACE) return getElementsByTagName.call(doc, WHOLE_DOCUMENT ? "html" : "body")[0];
			return WHOLE_DOCUMENT ? doc.documentElement : body;
		};
		/**
		* Creates a NodeIterator over `root`. ownerDocument is read through the
		* cached getter: a form child named "ownerDocument" shadows the direct
		* read and would make createNodeIterator throw.
		*
		* @param root The node to start traversing on.
		* @param characterDataOnly whether to skip elements
		* @return The created NodeIterator
		*/
		const _createNodeIterator = function _createNodeIterator(root) {
			let characterDataOnly = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : false;
			const doc = getOwnerDocument ? getOwnerDocument(root) : root.ownerDocument;
			return createNodeIterator.call(doc || root, root, (characterDataOnly ? 0 : NodeFilter.SHOW_ELEMENT) | NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_TEXT | NodeFilter.SHOW_PROCESSING_INSTRUCTION | NodeFilter.SHOW_CDATA_SECTION, null);
		};
		/**
		* Replace template expression syntax (mustache, ERB, template
		* literal) with a space; shared by all SAFE_FOR_TEMPLATES scrub
		* sites. Order matters: mustache, then ERB, then template literal.
		*
		* @param value the string to scrub
		* @returns the scrubbed string
		*/
		const _stripTemplateExpressions = function _stripTemplateExpressions(value) {
			value = stringReplace(value, MUSTACHE_EXPR$1, " ");
			value = stringReplace(value, ERB_EXPR$1, " ");
			value = stringReplace(value, TMPLIT_EXPR$1, " ");
			return value;
		};
		/**
		* Strips template expressions from the character data under `node`,
		* template contents included. Runs after the walk, since an expression can
		* also form when a removed element leaves two text nodes adjacent. Works on
		* the nodes rather than on markup, which keeps node references intact and
		* sees `<%` unescaped. Attribute values are handled in _sanitizeAttributes.
		*
		* @param node The root element whose character data should be scrubbed.
		*/
		const _scrubTemplateExpressions2 = function _scrubTemplateExpressions(node) {
			var _node$querySelectorAl;
			_scrubOwnCharacterData(node);
			const templates = (_node$querySelectorAl = node.querySelectorAll) === null || _node$querySelectorAl === void 0 ? void 0 : _node$querySelectorAl.call(node, "template");
			if (templates) arrayForEach(templates, (tmpl) => {
				if (_isDocumentFragment(tmpl.content)) _scrubTemplateExpressions2(tmpl.content);
			});
		};
		const TABLE_STRUCTURE = "table,tbody,thead,tfoot,tr,colgroup";
		const TABLE_CONTENT = addToSet({}, [
			"caption",
			"colgroup",
			"col",
			"thead",
			"tbody",
			"tfoot",
			"tr",
			"td",
			"th",
			"style",
			"script",
			"template"
		]);
		/**
		* Moves content the HTML parser would foster-parent to where it would put
		* it: in front of the table. Only a tree the parser did not build, or one
		* changed after the parse, holds such content. Without this, a reparse
		* reorders the text and can join fragments that were not neighbours.
		*
		* @param root The root whose tables should be checked.
		*/
		const _fosterTableContent = function _fosterTableContent(root) {
			var _root$querySelectorAl;
			if (PARSER_MEDIA_TYPE === "application/xhtml+xml") return;
			const structures = (_root$querySelectorAl = root.querySelectorAll) === null || _root$querySelectorAl === void 0 ? void 0 : _root$querySelectorAl.call(root, TABLE_STRUCTURE);
			if (!structures || structures.length === 0) return;
			arrayForEach(structures, (structure) => {
				arrayForEach(arraySlice(getChildNodes(structure)), (child) => {
					const nodeType = _readNodeType(child);
					if (!(nodeType === NODE_TYPE.text ? regExpTest(NON_WHITESPACE, child.data) : nodeType === NODE_TYPE.element && !TABLE_CONTENT[stringToLowerCase(_readNodeName(child))])) return;
					let table = structure;
					while (table && stringToLowerCase(_readNodeName(table)) !== "table") table = table === root ? null : getParentNode(table);
					const tableParent = table && table !== root ? getParentNode(table) : null;
					if (tableParent) try {
						tableParent.insertBefore(child, table);
					} catch (_) {}
				});
			});
		};
		/**
		* Normalizes `node` and strips template expressions from its own character
		* data. Template contents and shadow roots are not entered, their own
		* _sanitizeShadowDOM call scrubs them.
		*
		* @param node The root whose own character data should be scrubbed.
		*/
		const _scrubOwnCharacterData = function _scrubOwnCharacterData(node) {
			_fosterTableContent(node);
			node.normalize();
			const walker = _createNodeIterator(node, true);
			let previousText = null;
			let currentNode = walker.nextNode();
			while (currentNode) {
				let data = currentNode.data;
				if (regExpTest(NUL, data)) {
					data = stringReplace(data, NUL, "");
					currentNode.data = data;
				}
				if (regExpTest(TMPL_MARKER, data)) {
					data = _stripTemplateExpressions(data);
					currentNode.data = data;
				}
				if (data && _readNodeType(currentNode) === NODE_TYPE.text) {
					if (previousText) {
						const tail = previousText.data;
						const boundary = tail[tail.length - 1] + data[0];
						if (regExpTest(TMPL_MARKER, boundary)) previousText.data = _stripTemplateExpressions(tail + data[0]);
					}
					previousText = currentNode;
				}
				currentNode = walker.nextNode();
			}
		};
		/**
		* Detects DOM clobbering on a form, the only element whose named children
		* shadow its own properties. Each probe compares a direct read with what
		* the property has to be.
		*
		* @param element element to check for clobbering attacks
		* @return true if clobbered, false if safe
		*/
		const _isClobbered = function _isClobbered(element) {
			const realTagName = getNodeName ? getNodeName(element) : null;
			if (typeof realTagName !== "string") return false;
			if (transformCaseFunc(realTagName) !== "form") return false;
			return typeof element.nodeName !== "string" || typeof element.textContent !== "string" || typeof element.removeChild !== "function" || element.attributes !== getAttributes(element) || typeof element.removeAttribute !== "function" || typeof element.removeAttributeNode !== "function" || typeof element.getAttributeNode !== "function" || typeof element.setAttribute !== "function" || typeof element.namespaceURI !== "string" || typeof element.insertBefore !== "function" || typeof element.hasChildNodes !== "function" || element.nodeType !== getNodeType(element) || element.childNodes !== getChildNodes(element);
		};
		/**
		* Reads nodeType through the cached getter, so the result holds for nodes
		* from any realm (GHSA-4w3q-35jp-p934) and cannot be clobbered.
		*
		* @param value anything
		* @return the node type, or null if value is not a DOM node
		*/
		const _nodeTypeOf = function _nodeTypeOf(value) {
			if (!getNodeType || typeof value !== "object" || value === null) return null;
			try {
				const nodeType = getNodeType(value);
				return typeof nodeType === "number" ? nodeType : null;
			} catch (_) {
				return null;
			}
		};
		const _isDocumentFragment = function _isDocumentFragment(value) {
			return _nodeTypeOf(value) === NODE_TYPE.documentFragment;
		};
		const _isNode = function _isNode(value) {
			return _nodeTypeOf(value) !== null;
		};
		function _executeHooks(hooks, currentNode, data) {
			if (hooks.length === 0) return;
			arrayForEach(hooks, (hook) => {
				hook.call(DOMPurify, currentNode, data, CONFIG);
			});
		}
		/**
		* Elements in a state the HTML parser never produces: a void element with
		* children, a text-only element with an element child or, for literal-text
		* elements, with markup-like text. See VOID_ELEMENTS, LITERAL_TEXT_ELEMENTS
		* and ESCAPABLE_TEXT_ELEMENTS. Reads textContent, as an XML document
		* escapes innerHTML. Elements only: a processing instruction's nodeName is
		* its target and can collide with these names.
		*
		* @param currentNode the element to inspect
		* @param tagName the element's transformCaseFunc'd tag name
		* @return true if the element must be removed
		*/
		const _isMalformedElement = function _isMalformedElement(currentNode, tagName) {
			const isVoid = Boolean(VOID_ELEMENTS[tagName]);
			const literal = Boolean(LITERAL_TEXT_ELEMENTS[tagName]);
			if (!isVoid && !literal && !ESCAPABLE_TEXT_ELEMENTS[tagName]) return false;
			if (_readNamespaceURI(currentNode) !== HTML_NAMESPACE) return false;
			if (isVoid) return currentNode.hasChildNodes();
			if (_isNode(currentNode.firstElementChild)) return true;
			return literal && typeof currentNode.textContent === "string" && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.textContent);
		};
		/**
		* Structural-threat checks that condemn a node regardless of the
		* allowlists: mXSS via namespace confusion, risky CSS construction,
		* processing instructions, markup-bearing comments. Pure predicate;
		* the caller removes. Check order is load-bearing.
		*
		* @param currentNode the node to inspect
		* @param tagName the node's transformCaseFunc'd tag name
		* @param nodeType the node's type, read through the cached getter
		* @param root the current walk root
		* @return true if the node must be removed
		*/
		const _isUnsafeNode = function _isUnsafeNode(currentNode, tagName, nodeType, root) {
			if (SAFE_FOR_XML && nodeType === NODE_TYPE.element && !(tagName === "body" && getParentNode(currentNode) === root) && currentNode.hasChildNodes() && !_isNode(currentNode.firstElementChild) && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.textContent) && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.innerHTML)) return true;
			if (SAFE_FOR_XML && nodeType === NODE_TYPE.element && _isMalformedElement(currentNode, tagName)) return true;
			if (nodeType === NODE_TYPE.processingInstruction) return true;
			if (SAFE_FOR_XML && nodeType === NODE_TYPE.comment && regExpTest(COMMENT_UNSAFE, currentNode.data)) return true;
			return false;
		};
		/**
		* Evaluate a CUSTOM_ELEMENT_HANDLING check (a RegExp or a predicate
		* function, per the validation in _parseConfig) against a name.
		* Additional arguments are forwarded to predicate functions - the
		* attributeNameCheck predicate receives the tag name as its second
		* argument. A null/absent check never matches.
		*
		* @param check the configured tagNameCheck / attributeNameCheck value
		* @param name the name to test
		* @param args extra arguments forwarded to a predicate function
		* @return true if the check matches the name
		*/
		const _matchesNameCheck = function _matchesNameCheck(check, name) {
			if (check instanceof RegExp) return regExpTest(check, name);
			if (check instanceof Function) {
				for (var _len = arguments.length, args = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) args[_key - 2] = arguments[_key];
				return Boolean(check(name, ...args));
			}
			return false;
		};
		/**
		* Handles a node whose tag is forbidden or not allowlisted: hoists its
		* content per KEEP_CONTENT and removes it. The one exception is a custom
		* element allowed via CUSTOM_ELEMENT_HANDLING, which is kept.
		*
		* @param currentNode the disallowed node
		* @param tagName the node's transformCaseFunc'd tag name
		* @return true if the node was removed, false if kept
		*/
		const _sanitizeDisallowedNode = function _sanitizeDisallowedNode(currentNode, tagName, root) {
			if (!FORBID_TAGS[tagName] && _isBasicCustomElement(tagName) && _matchesNameCheck(CUSTOM_ELEMENT_HANDLING.tagNameCheck, tagName)) return false;
			if (KEEP_CONTENT && !FORBID_CONTENTS[tagName] && !FORBID_CONTENTS[stringToLowerCase(tagName)]) {
				const parentNode = getParentNode(currentNode);
				const childNodes = getChildNodes(currentNode);
				if (childNodes && parentNode && currentNode !== root) {
					const childCount = childNodes.length;
					for (let i = childCount - 1; i >= 0; --i) parentNode.insertBefore(childNodes[i], getNextSibling(currentNode));
				}
			}
			_forceRemove(currentNode);
			return true;
		};
		/**
		* Forks an allowlist off its shared binding (the instance default or the
		* setConfig() capture) before a hook sees it, so a hook's widening stays
		* within the call. A set that is already call-local is returned as is.
		*
		* @param hookList the uponSanitize* hook array for this event
		* @param set the current ALLOWED_TAGS / ALLOWED_ATTR binding
		* @param defaultSet the per-instance DEFAULT_ALLOWED_* constant
		* @param setConfigSet the captured setConfig() binding, or null
		* @return a call-local clone if a hook is present and set is still shared,
		*   else set unchanged
		*/
		const _forkSharedAllowlist = function _forkSharedAllowlist(hookList, set, defaultSet, setConfigSet) {
			if (hookList.length === 0) return set;
			return set === defaultSet || set === setConfigSet ? cloneSet(set) : set;
		};
		/**
		* A hook may have detached the node it was called for. If so, treat it as
		* removed and stop processing it; the walk root is exempt. On the IN_PLACE
		* path the detached subtree is neutralized right away.
		*
		* @param currentNode the node a hook may have detached
		* @param root the current walk root
		* @return true if the node was detached
		*/
		const _handleHookDetachedNode = function _handleHookDetachedNode(currentNode, root) {
			if (currentNode === root || getParentNode(currentNode) !== null) return false;
			if (IN_PLACE) _neutralizeSubtree(currentNode);
			_unmarkVisited(currentNode);
			return true;
		};
		/**
		* _sanitizeElements
		*
		* @protect nodeName
		* @protect textContent
		* @protect removeChild
		* @param currentNode to check for permission to exist
		* @return true if node was killed, false if left alive
		*/
		const _sanitizeElements = function _sanitizeElements(currentNode, root) {
			_markVisited(currentNode);
			_executeHooks(hooks.beforeSanitizeElements, currentNode, null);
			if (_handleHookDetachedNode(currentNode, root)) return true;
			if (_isClobbered(currentNode)) {
				_forceRemove(currentNode);
				return true;
			}
			const tagName = transformCaseFunc(_readNodeName(currentNode));
			const nodeType = _readNodeType(currentNode);
			ALLOWED_TAGS = _forkSharedAllowlist(hooks.uponSanitizeElement, ALLOWED_TAGS, DEFAULT_ALLOWED_TAGS, SET_CONFIG_ALLOWED_TAGS);
			_executeHooks(hooks.uponSanitizeElement, currentNode, {
				tagName,
				allowedTags: ALLOWED_TAGS
			});
			if (_handleHookDetachedNode(currentNode, root)) return true;
			if (_isUnsafeNode(currentNode, tagName, nodeType, root)) {
				_forceRemove(currentNode);
				return true;
			}
			if ((FORBID_TAGS[tagName] || !(EXTRA_ELEMENT_HANDLING.tagCheck instanceof Function && EXTRA_ELEMENT_HANDLING.tagCheck(tagName)) && !ALLOWED_TAGS[tagName]) && _sanitizeDisallowedNode(currentNode, tagName, root)) return true;
			if (nodeType === NODE_TYPE.element && !_checkValidNamespace(currentNode)) {
				_forceRemove(currentNode);
				return true;
			}
			if ((tagName === "noscript" || tagName === "noembed" || tagName === "noframes") && regExpTest(FALLBACK_TAG_CLOSE, currentNode.innerHTML)) {
				_forceRemove(currentNode);
				return true;
			}
			if (SAFE_FOR_TEMPLATES && nodeType === NODE_TYPE.text) {
				const text = currentNode.textContent;
				const content = _stripTemplateExpressions(text);
				if (text !== content) {
					arrayPush(DOMPurify.removed, { element: currentNode.cloneNode() });
					currentNode.textContent = content;
				}
			}
			_executeHooks(hooks.afterSanitizeElements, currentNode, null);
			return _handleHookDetachedNode(currentNode, root);
		};
		/**
		* _isValidAttribute
		*
		* @param lcTag Lowercase tag name of containing element.
		* @param lcName Lowercase attribute name.
		* @param value Attribute value.
		* @return Returns true if `value` is valid, otherwise false.
		*/
		const _isValidAttribute = function _isValidAttribute(lcTag, lcName, value) {
			if (FORBID_ATTR[lcName]) return false;
			if (_isPatchLinkageAttribute(lcName, lcTag)) return false;
			if (SANITIZE_DOM && (lcName === "id" || lcName === "name") && (value in document || value in formElement)) return false;
			const nameIsPermitted = ALLOWED_ATTR[lcName] || EXTRA_ELEMENT_HANDLING.attributeCheck instanceof Function && EXTRA_ELEMENT_HANDLING.attributeCheck(lcName, lcTag);
			if (ALLOW_DATA_ATTR && regExpTest(DATA_ATTR$1, lcName)) return true;
			if (ALLOW_ARIA_ATTR && regExpTest(ARIA_ATTR$1, lcName)) return true;
			if (!nameIsPermitted) return _isBasicCustomElement(lcTag) && _matchesNameCheck(CUSTOM_ELEMENT_HANDLING.tagNameCheck, lcTag) && _matchesNameCheck(CUSTOM_ELEMENT_HANDLING.attributeNameCheck, lcName, lcTag) || lcName === "is" && CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements && _matchesNameCheck(CUSTOM_ELEMENT_HANDLING.tagNameCheck, value);
			if (URI_SAFE_ATTRIBUTES[lcName]) return true;
			const compactValue = stringReplace(value, ATTR_WHITESPACE$1, "");
			if (regExpTest(IS_ALLOWED_URI$1, compactValue)) return true;
			if ((lcName === "src" || lcName === "xlink:href" || lcName === "href") && lcTag !== "script" && stringIndexOf(value, "data:") === 0 && DATA_URI_TAGS[lcTag]) return true;
			if (ALLOW_UNKNOWN_PROTOCOLS && !regExpTest(IS_SCRIPT_OR_DATA$1, compactValue)) return true;
			return !value;
		};
		const RESERVED_CUSTOM_ELEMENT_NAMES = addToSet({}, [
			"annotation-xml",
			"color-profile",
			"font-face",
			"font-face-format",
			"font-face-name",
			"font-face-src",
			"font-face-uri",
			"missing-glyph"
		]);
		/**
		* _isBasicCustomElement
		* checks if at least one dash is included in tagName, and it's not the first char
		* for more sophisticated checking see https://github.com/sindresorhus/validate-element-name
		*
		* @param tagName name of the tag of the node to sanitize
		* @returns Returns true if the tag name meets the basic criteria for a custom element, otherwise false.
		*/
		const _isBasicCustomElement = function _isBasicCustomElement(tagName) {
			return !RESERVED_CUSTOM_ELEMENT_NAMES[stringToLowerCase(tagName)] && regExpTest(CUSTOM_ELEMENT$1, tagName);
		};
		/**
		* Wrap an attribute value in the matching Trusted Types object when
		* the active policy requires it. Namespaced attributes pass through
		* unchanged (no TT support yet, see
		* https://bugs.chromium.org/p/chromium/issues/detail?id=1305293).
		*
		* @param lcTag lowercase tag name of the containing element
		* @param lcName lowercase attribute name
		* @param namespaceURI the attribute's namespace, if any
		* @param value the attribute value to wrap
		* @return the value, wrapped when Trusted Types demand it
		*/
		const _applyTrustedTypesToAttribute = function _applyTrustedTypesToAttribute(lcTag, lcName, namespaceURI, value) {
			if (trustedTypesPolicy && typeof trustedTypes === "object" && typeof trustedTypes.getAttributeType === "function" && !namespaceURI) switch (trustedTypes.getAttributeType(lcTag, lcName)) {
				case "TrustedHTML": return _createTrustedHTML(value);
				case "TrustedScriptURL": return _createTrustedScriptURL(value);
			}
			return value;
		};
		/**
		* Writes a changed attribute value back. If the new value clobbers, the
		* element is removed; if the write fails, the attribute is.
		*
		* @param currentNode the element carrying the attribute
		* @param name the attribute name as present on the element
		* @param namespaceURI the attribute's namespace, if any
		* @param value the new attribute value
		* @return true if the value was written without introducing clobbering
		*/
		const _setAttributeValue = function _setAttributeValue(currentNode, name, namespaceURI, value) {
			try {
				if (namespaceURI) currentNode.setAttributeNS(namespaceURI, name, value);
				else currentNode.setAttribute(name, value);
				if (_isClobbered(currentNode)) {
					_forceRemove(currentNode);
					return false;
				}
				return true;
			} catch (_) {
				_removeAttribute(name, currentNode);
				return false;
			}
		};
		/**
		* Value checks that apply before a hook can force-keep an attribute. Also
		* used by isValidAttribute(), so it never approves a value that sanitize()
		* would strip.
		*
		* @param name the attribute name as found on the node (case preserved)
		* @param value the attribute value
		* @returns true if the attribute must be removed because of its value
		*/
		const _isUnsafeAttributeValue = function _isUnsafeAttributeValue(name, value) {
			if (SAFE_FOR_XML && regExpTest(ATTR_VALUE_BREAKOUT, value)) return true;
			return stringToLowerCase(name) === "attributename" && stringIndexOf(value, "href") !== -1;
		};
		/**
		* _sanitizeAttributes
		*
		* @protect attributes
		* @protect nodeName
		* @protect removeAttribute
		* @protect setAttribute
		*
		* @param currentNode to sanitize
		* @param root the current walk root
		*/
		const _sanitizeAttributes = function _sanitizeAttributes(currentNode, root) {
			_executeHooks(hooks.beforeSanitizeAttributes, currentNode, null);
			if (_handleHookDetachedNode(currentNode, root)) return;
			const attributes = _readAttributes(currentNode);
			if (!attributes || _isClobbered(currentNode)) return;
			ALLOWED_ATTR = _forkSharedAllowlist(hooks.uponSanitizeAttribute, ALLOWED_ATTR, DEFAULT_ALLOWED_ATTR, SET_CONFIG_ALLOWED_ATTR);
			const hookEvent = {
				attrName: "",
				attrValue: "",
				keepAttr: true,
				allowedAttributes: ALLOWED_ATTR,
				forceKeepAttr: void 0
			};
			let l = attributes.length;
			const lcTag = transformCaseFunc(_readNodeName(currentNode));
			while (l--) {
				const attr = attributes[l];
				if (!attr) continue;
				const name = attr.name, namespaceURI = attr.namespaceURI, attrValue = attr.value;
				const lcName = transformCaseFunc(name);
				const initValue = attrValue;
				let value = name === "value" ? initValue : stringTrim(initValue);
				let recreatedNamedProp = false;
				hookEvent.attrName = lcName;
				hookEvent.attrValue = value;
				hookEvent.keepAttr = true;
				hookEvent.forceKeepAttr = void 0;
				_executeHooks(hooks.uponSanitizeAttribute, currentNode, hookEvent);
				value = hookEvent.attrValue;
				if (SANITIZE_NAMED_PROPS && (lcName === "id" || lcName === "name") && stringIndexOf(value, SANITIZE_NAMED_PROPS_PREFIX) !== 0) {
					_removeAttribute(name, currentNode, attr);
					value = SANITIZE_NAMED_PROPS_PREFIX + value;
					recreatedNamedProp = true;
				}
				if (_isUnsafeAttributeValue(name, value)) {
					_removeAttribute(name, currentNode, attr);
					continue;
				}
				if (hookEvent.forceKeepAttr) continue;
				if (!hookEvent.keepAttr) {
					_removeAttribute(name, currentNode, attr);
					continue;
				}
				if (!ALLOW_SELF_CLOSE_IN_ATTR && regExpTest(SELF_CLOSING_TAG, value)) {
					_removeAttribute(name, currentNode, attr);
					continue;
				}
				if (SAFE_FOR_TEMPLATES) value = _stripTemplateExpressions(value);
				if (!_isValidAttribute(lcTag, lcName, value)) {
					_removeAttribute(name, currentNode, attr);
					continue;
				}
				value = _applyTrustedTypesToAttribute(lcTag, lcName, namespaceURI, value);
				if (value !== initValue) {
					if (_setAttributeValue(currentNode, name, namespaceURI, value) && recreatedNamedProp) arrayPop(DOMPurify.removed);
				}
			}
			_executeHooks(hooks.afterSanitizeAttributes, currentNode, null);
			_handleHookDetachedNode(currentNode, root);
		};
		/**
		* Sanitizes one node: the node itself, its attributes and, for a
		* template, its content.
		*
		* @param node the node to sanitize
		* @param root the current walk root
		*/
		const _sanitizeNode = function _sanitizeNode(node, root) {
			_sanitizeElements(node, root);
			_sanitizeAttributes(node, root);
			if (_isDocumentFragment(node.content)) _sanitizeShadowDOM2(node.content);
		};
		/**
		* _sanitizeShadowDOM
		*
		* @param fragment to iterate over recursively
		*/
		const _sanitizeShadowDOM2 = function _sanitizeShadowDOM(fragment) {
			let shadowNode = null;
			const shadowIterator = _createNodeIterator(fragment);
			_executeHooks(hooks.beforeSanitizeShadowDOM, fragment, null);
			while (shadowNode = shadowIterator.nextNode()) {
				_executeHooks(hooks.uponSanitizeShadowNode, shadowNode, null);
				_sanitizeNode(shadowNode, fragment);
				if (_readNodeType(shadowNode) === NODE_TYPE.element) {
					const innerSr = getShadowRoot(shadowNode);
					if (_isDocumentFragment(innerSr)) {
						_sanitizeAttachedShadowRoots(innerSr);
						_sanitizeShadowDOM2(innerSr);
					}
				}
			}
			if (SAFE_FOR_TEMPLATES) _scrubOwnCharacterData(fragment);
			_executeHooks(hooks.afterSanitizeShadowDOM, fragment, null);
		};
		/**
		* Sanitizes every attached shadow root under `root`, since the node
		* iterator does not enter shadow trees. Needed for IN_PLACE input and for
		* DOM input whose clonable shadow roots were copied by importNode().
		*
		* @param root the subtree root to walk for attached shadow roots
		*/
		const _sanitizeAttachedShadowRoots = function _sanitizeAttachedShadowRoots(root) {
			const stack = [{
				node: root,
				shadow: null
			}];
			while (stack.length > 0) {
				const item = stack.pop();
				if (item.shadow) {
					_sanitizeShadowDOM2(item.shadow);
					continue;
				}
				const node = item.node;
				const isElement = _readNodeType(node) === NODE_TYPE.element;
				const childNodes = getChildNodes(node);
				if (childNodes) for (let i = childNodes.length - 1; i >= 0; --i) stack.push({
					node: childNodes[i],
					shadow: null
				});
				if (isElement) {
					const rootName = getNodeName ? getNodeName(node) : null;
					if (typeof rootName === "string" && transformCaseFunc(rootName) === "template") {
						const content = node.content;
						if (_isDocumentFragment(content)) stack.push({
							node: content,
							shadow: null
						});
					}
				}
				if (isElement) {
					const sr = getShadowRoot(node);
					if (_isDocumentFragment(sr)) stack.push({
						node: null,
						shadow: sr
					}, {
						node: sr,
						shadow: null
					});
				}
			}
		};
		const _sanitize = function _sanitize(dirty) {
			let cfg = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
			let body = null;
			let importedNode = null;
			let currentNode = null;
			let returnNode = null;
			IS_EMPTY_INPUT = !dirty;
			if (IS_EMPTY_INPUT) dirty = "<!-->";
			if (typeof dirty !== "string" && !_isNode(dirty)) {
				dirty = stringifyValue(dirty);
				if (typeof dirty !== "string") throw typeErrorCreate("dirty is not a string, aborting");
			}
			if (!DOMPurify.isSupported) return dirty;
			if (SET_CONFIG) {
				ALLOWED_TAGS = SET_CONFIG_ALLOWED_TAGS;
				ALLOWED_ATTR = SET_CONFIG_ALLOWED_ATTR;
			} else _parseConfig(cfg);
			ACTIVE_CONFIG = CONFIG;
			DOMPurify.removed = [];
			const inPlace = IN_PLACE && typeof dirty !== "string" && _isNode(dirty);
			let inPlaceNodes = [];
			const outerVisited = IN_PLACE_VISITED;
			const outerReturns = IN_PLACE_RETURNS;
			if (inPlace) {
				_neutralizePatchLinkage(dirty);
				inPlaceNodes = _collectLiveNodes(dirty);
				const nn = _readNodeName(dirty);
				if (typeof nn === "string") {
					const tagName = transformCaseFunc(nn);
					if (!ALLOWED_TAGS[tagName] || FORBID_TAGS[tagName]) {
						_failClosed(dirty, inPlaceNodes);
						throw typeErrorCreate("root node is forbidden and cannot be sanitized in-place");
					}
				}
				if (_isClobbered(dirty)) {
					_failClosed(dirty, inPlaceNodes);
					throw typeErrorCreate("root node is clobbered and cannot be sanitized in-place");
				}
				IN_PLACE_VISITED = setCreate();
				IN_PLACE_RETURNS = mapCreate();
			} else if (_isNode(dirty)) {
				body = _initDocument("<!---->");
				const scratchDocument = body.ownerDocument;
				importedNode = scratchDocument.importNode(dirty, true);
				const isHtmlElement = importedNode.nodeType === NODE_TYPE.element && _readNamespaceURI(importedNode) === HTML_NAMESPACE;
				if (isHtmlElement && scratchDocument.body && importedNode.nodeName === "BODY") {
					scratchDocument.documentElement.replaceChild(importedNode, scratchDocument.body);
					body = importedNode;
				} else if (isHtmlElement && importedNode.nodeName === "HTML") {
					scratchDocument.replaceChild(importedNode, scratchDocument.documentElement);
					body = importedNode;
				} else body.appendChild(importedNode);
				_sanitizeAttachedShadowRoots(body);
			} else {
				if (!RETURN_DOM && !SAFE_FOR_TEMPLATES && !WHOLE_DOCUMENT && dirty.indexOf("<") === -1) return _signOutput(dirty);
				body = _initDocument(dirty);
				if (!body) return RETURN_DOM ? null : RETURN_TRUSTED_TYPE ? emptyHTML : "";
			}
			if (body && FORCE_BODY) _forceRemove(body.firstChild);
			const walkRoot = inPlace ? dirty : body;
			let mirrorObserver = null;
			try {
				if (inPlace) {
					mirrorObserver = _observeMirrorTargets(inPlaceNodes);
					_sanitizeAttachedShadowRoots(dirty);
				}
				const nodeIterator = _createNodeIterator(walkRoot);
				while (currentNode = nodeIterator.nextNode()) _sanitizeNode(currentNode, walkRoot);
				if (inPlace) _sanitizeUnvisitedNodes(dirty, inPlaceNodes);
			} catch (error) {
				if (inPlace) _failClosed(dirty, inPlaceNodes);
				throw error;
			} finally {
				if (mirrorObserver) _neutralizeMirrorCopies(mirrorObserver);
				IN_PLACE_VISITED = outerVisited;
				IN_PLACE_RETURNS = outerReturns;
			}
			if (inPlace) {
				if (_neutralizeDiscarded(dirty, inPlaceNodes)) throw typeErrorCreate("a node selected for removal could not be safely returned; refusing to sanitize in place");
				if (SAFE_FOR_TEMPLATES) _scrubTemplateExpressions2(dirty);
				return dirty;
			}
			if (RETURN_DOM) {
				if (SAFE_FOR_TEMPLATES) _scrubTemplateExpressions2(body);
				if (RETURN_DOM_FRAGMENT) {
					returnNode = createDocumentFragment.call(body.ownerDocument);
					while (body.firstChild) returnNode.appendChild(body.firstChild);
				} else returnNode = body;
				if (ALLOWED_ATTR.shadowroot || ALLOWED_ATTR.shadowrootmode) returnNode = importNode.call(originalDocument, returnNode, true);
				return returnNode;
			}
			if (SAFE_FOR_TEMPLATES) _scrubOwnCharacterData(body);
			let serializedHTML = WHOLE_DOCUMENT ? body.outerHTML : body.innerHTML;
			if (WHOLE_DOCUMENT && ALLOWED_TAGS["!doctype"] && body.ownerDocument && body.ownerDocument.doctype && body.ownerDocument.doctype.name && regExpTest(DOCTYPE_NAME, body.ownerDocument.doctype.name)) serializedHTML = "<!DOCTYPE " + body.ownerDocument.doctype.name + ">\n" + serializedHTML;
			return _signOutput(serializedHTML);
		};
		DOMPurify.sanitize = function(dirty) {
			let cfg = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
			const outerConfig = ACTIVE_CONFIG;
			const outerTags = ALLOWED_TAGS;
			const outerAttr = ALLOWED_ATTR;
			const outerRemoved = DOMPurify.removed;
			ACTIVE_CONFIG = null;
			try {
				return _sanitize(dirty, cfg);
			} finally {
				ACTIVE_CONFIG = outerConfig;
				if (outerConfig) {
					if (!SET_CONFIG) _parseConfig(outerConfig);
					ALLOWED_TAGS = outerTags;
					ALLOWED_ATTR = outerAttr;
					DOMPurify.removed = outerRemoved;
				}
			}
		};
		DOMPurify.setConfig = function() {
			let cfg = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
			_parseConfig(cfg);
			SET_CONFIG = true;
			SET_CONFIG_ALLOWED_TAGS = ALLOWED_TAGS;
			SET_CONFIG_ALLOWED_ATTR = ALLOWED_ATTR;
		};
		DOMPurify.clearConfig = function() {
			CONFIG = null;
			SET_CONFIG = false;
			SET_CONFIG_ALLOWED_TAGS = null;
			SET_CONFIG_ALLOWED_ATTR = null;
			trustedTypesPolicy = defaultTrustedTypesPolicy;
			emptyHTML = "";
		};
		DOMPurify.isValidAttribute = function(tag, attr, value) {
			if (!CONFIG) _parseConfig({});
			const lcTag = transformCaseFunc(tag);
			const lcName = transformCaseFunc(attr);
			if (typeof value === "string" && (_isUnsafeAttributeValue(attr, value) || !ALLOW_SELF_CLOSE_IN_ATTR && regExpTest(SELF_CLOSING_TAG, value))) return false;
			return _isValidAttribute(lcTag, lcName, value);
		};
		DOMPurify.addHook = function(entryPoint, hookFunction) {
			if (typeof hookFunction !== "function") return;
			if (!objectHasOwnProperty(hooks, entryPoint)) return;
			arrayPush(hooks[entryPoint], hookFunction);
		};
		DOMPurify.removeHook = function(entryPoint, hookFunction) {
			if (!objectHasOwnProperty(hooks, entryPoint)) return;
			if (hookFunction !== void 0) {
				const index = arrayLastIndexOf(hooks[entryPoint], hookFunction);
				return index === -1 ? void 0 : arraySplice(hooks[entryPoint], index, 1)[0];
			}
			return arrayPop(hooks[entryPoint]);
		};
		DOMPurify.removeHooks = function(entryPoint) {
			if (!objectHasOwnProperty(hooks, entryPoint)) return;
			hooks[entryPoint] = [];
		};
		DOMPurify.removeAllHooks = function() {
			hooks = _createHooksMap();
		};
		return DOMPurify;
	}
	var purify_default = createDOMPurify();
	// src/sanitizer.ts
	/**
	* Formatting allowlists for DOMPurify and semantic HTML cleanup / pretty printing.
	*/
	const CORE_TAGS = /* @__PURE__ */ new Set([
		"P",
		"DIV",
		"BR",
		"HR",
		"H1",
		"H2",
		"H3",
		"H4",
		"H5",
		"H6",
		"BLOCKQUOTE",
		"PRE",
		"CODE",
		"UL",
		"OL",
		"LI",
		"B",
		"STRONG",
		"I",
		"EM",
		"U",
		"S",
		"DEL",
		"SUB",
		"SUP",
		"MARK",
		"SPAN",
		"TABLE",
		"THEAD",
		"TBODY",
		"TFOOT",
		"TR",
		"TH",
		"TD"
	]);
	/** The link feature's sanitizer rules: the `<a>` element and its attributes. */
	const LINK_SANITIZE = {
		tags: ["A"],
		attributes: { A: [
			"href",
			"title",
			"target",
			"rel"
		] }
	};
	/** The image feature's sanitizer rules: `<img>`, `<figure>`, `<figcaption>` and their attributes. */
	const IMAGE_SANITIZE = {
		tags: [
			"IMG",
			"FIGURE",
			"FIGCAPTION"
		],
		attributes: { IMG: [
			"src",
			"alt",
			"title",
			"width",
			"height",
			"data-align",
			"data-width"
		] }
	};
	const CORE_ATTRS = {
		"*": /* @__PURE__ */ new Set([
			"dir",
			"class",
			"style"
		]),
		TD: /* @__PURE__ */ new Set(["colspan", "rowspan"]),
		TH: /* @__PURE__ */ new Set([
			"colspan",
			"rowspan",
			"scope"
		]),
		OL: /* @__PURE__ */ new Set(["start"])
	};
	const ALLOWED_STYLE_PROPS = /* @__PURE__ */ new Set([
		"width",
		"max-width",
		"height",
		"text-align",
		"color",
		"background-color",
		"font-family",
		"font-size",
		"display",
		"margin-inline",
		"margin-left",
		"margin-right"
	]);
	const PLUGIN_TAGS = /* @__PURE__ */ new Set([
		"ABBR",
		"A",
		"CITE",
		"FIGCAPTION",
		"FIGURE",
		"IMG",
		"KBD",
		"SAMP",
		"SMALL",
		"VAR"
	]);
	const PLUGIN_STYLES = /* @__PURE__ */ new Set([
		"letter-spacing",
		"line-height",
		"text-decoration",
		"text-transform",
		"text-wrap",
		"white-space"
	]);
	const FEATURE_ATTRS = /* @__PURE__ */ new Map([["A", LINK_SANITIZE.attributes.A], ["IMG", IMAGE_SANITIZE.attributes.IMG]]);
	const SAFE_LINK_PROTOCOLS = /^(https?:|mailto:|tel:|#|\/(?!\/))/i;
	const SAFE_IMG_PROTOCOLS = /^(https?:|\/(?!\/)|blob:|data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,)/i;
	/** Whether a URL is safe to keep in an `href` (`"link"`) or `src` (`"image"`). */
	function isSafeUrl(url, kind = "link") {
		if (!url || typeof url !== "string") return false;
		const trimmed = url.trim().replace(/[\u0000-\u001F\u007F]+/g, "");
		return kind === "image" ? SAFE_IMG_PROTOCOLS.test(trimmed) : SAFE_LINK_PROTOCOLS.test(trimmed);
	}
	/** Merge the core allowlists with plugin rules into one lookup set. */
	function composeRules(rulesList) {
		const tags = new Set(CORE_TAGS);
		const attrs = {};
		for (const [tag, set] of Object.entries(CORE_ATTRS)) attrs[tag] = new Set(set);
		const styles = new Set(ALLOWED_STYLE_PROPS);
		for (const rule of rulesList) {
			for (const name of rule.tags ?? []) {
				const tag = name.toUpperCase();
				if (PLUGIN_TAGS.has(tag)) tags.add(tag);
			}
			for (const [tag, names] of Object.entries(rule.attributes ?? {})) {
				const key = tag.toUpperCase();
				const set = attrs[key] ?? (attrs[key] = /* @__PURE__ */ new Set());
				for (const rawName of names) {
					const name = rawName.toLowerCase();
					if (/^data-ve-content-[a-z0-9-]+$/.test(name) || FEATURE_ATTRS.get(key)?.includes(name)) set.add(name);
				}
			}
			for (const name of rule.styles ?? []) {
				const style = name.toLowerCase();
				if (PLUGIN_STYLES.has(style)) styles.add(style);
			}
		}
		return {
			tags,
			attrs,
			styles
		};
	}
	/**
	* Build a sanitizer from the core allowlists plus plugin rules. The returned function is a
	* drop-in for `sanitizeToDOMFragment` and Squire's `sanitizeToDOMFragment` option.
	*/
	function createSanitizeToDOMFragment(rulesList = []) {
		const rules = composeRules(rulesList);
		const config = {
			RETURN_DOM_FRAGMENT: true,
			ALLOWED_TAGS: [...rules.tags],
			ALLOWED_ATTR: [...rules.attrs["*"]],
			ADD_ATTR: (name, tag) => rules.attrs[tag.toUpperCase()]?.has(name) ?? false,
			ADD_FORBID_CONTENTS: ["object"],
			ALLOW_ARIA_ATTR: false,
			ALLOW_DATA_ATTR: false,
			ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix|blob):|[^a-z]|[a-z+.-]+(?:[^a-z+.:-]|$))/i
		};
		return (html, editor) => {
			const doc = editor?.getRoot().ownerDocument ?? document;
			if (!purify_default.isSupported) return doc.createDocumentFragment();
			const fragment = purify_default.sanitize(html || "", config);
			if (!fragment) return doc.createDocumentFragment();
			for (const el of fragment.querySelectorAll("[style], [class]")) {
				if (el.hasAttribute("style")) {
					const declarations = [];
					for (const property of rules.styles) {
						const value = el.style.getPropertyValue(property);
						const priority = el.style.getPropertyPriority(property);
						if (value) declarations.push(`${property}: ${value}${priority ? " !important" : ""}`);
					}
					if (declarations.length) el.setAttribute("style", declarations.join("; "));
					else el.removeAttribute("style");
				}
				if (el.hasAttribute("class")) {
					const classes = [...el.classList].filter((name) => /^align-(left|center|right|justify)$/.test(name));
					if (classes.length) el.className = classes.join(" ");
					else el.removeAttribute("class");
				}
			}
			for (const link of fragment.querySelectorAll("a")) {
				if (!isSafeUrl(link.getAttribute("href"))) link.removeAttribute("href");
				if (link.getAttribute("target") === "_blank") link.setAttribute("rel", "noopener noreferrer");
				else link.removeAttribute("target");
			}
			for (const image of fragment.querySelectorAll("img")) {
				if (!isSafeUrl(image.getAttribute("src"), "image")) image.removeAttribute("src");
				if (!/^(left|center|right)$/.test(image.getAttribute("data-align") ?? "")) image.removeAttribute("data-align");
				for (const name of ["width", "height"]) if (!/^\d+(\.\d+)?(%|px)?$/.test(image.getAttribute(name) ?? "")) image.removeAttribute(name);
			}
			return doc.adoptNode(fragment);
		};
	}
	/**
	* Sanitize HTML into a fragment, as the editor does with pasted content. Parsing never runs
	* scripts or loads images. Also works as Squire's `sanitizeToDOMFragment` option.
	*/
	const sanitizeToDOMFragment = createSanitizeToDOMFragment([LINK_SANITIZE, IMAGE_SANITIZE]);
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
	// src/extensions/headings.ts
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
	// src/extensions/formatting.ts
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
	function execCommand(squire, command, arg) {
		if (!squire) return;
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
			case "redo":
				squire.redo();
				break;
			case "makeLink":
				if (arg) squire.makeLink(arg, {
					target: "_blank",
					rel: "noopener noreferrer"
				});
				break;
			case "removeLink": squire.removeLink();
		}
	}
	// src/extensions/image-resize.ts
	/**
	* Custom TipTap-style Image Resize, Alignment, Alt-Text & Upload extension for Squire.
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
	function fileToDataUrl(file) {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
			reader.onerror = () => reject(reader.error || /* @__PURE__ */ new Error("Failed to read file"));
			reader.readAsDataURL(file);
		});
	}
	/** Image resize handles, alignment, alt text and uploads, for a bare Squire instance. Returns `{ insertImageUrl, selectImage, destroy, ... }`. */
	function createImageResizeExtension({ squire, surface, overlayHost, editorToolbar, onChange, onSelectChange, getUploadHandler, onStatus, renderIcon = icon, t = defaultTranslate, isEditable = () => true, canInsertImages = () => true, withInternalFocus = (fn) => fn() }) {
		if (squire._imageResizer && typeof squire._imageResizer.destroy === "function") squire._imageResizer.destroy();
		let selectedImg = null;
		let dragState = null;
		let altEditing = false;
		let destroyed = false;
		let statusTimer;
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
			h.setAttribute("aria-label", t("resizeImage", { handle: pos }));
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
					squire.saveUndoState();
					const val = input.value.trim();
					if (val) selectedImg.setAttribute("alt", val);
					else selectedImg.removeAttribute("alt");
					withInternalFocus(() => {
						altEditing = false;
						renderToolbar();
						positionOverlay();
						squire.focus();
					});
					onChange?.();
				};
				const cancelAlt = () => {
					withInternalFocus(() => {
						altEditing = false;
						renderToolbar();
						positionOverlay();
						squire.focus();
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
          <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text ${currentStyleWidth === w ? "is-active" : ""}" data-width="${w}" title="${escapeAttr$1(t("widthPreset", { width: w }))}">${w}</button>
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
			squire.saveUndoState();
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
			squire.saveUndoState();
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
			squire.saveUndoState();
			const parent = img.parentNode;
			deselect();
			img.remove();
			if (parent instanceof Element && parent !== surface && !parent.textContent && !parent.querySelector("img, br")) parent.appendChild(document.createElement("br"));
			squire.focus();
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
			const viewport = window.visualViewport;
			const vpTop = viewport?.offsetTop ?? 0;
			const vpLeft = viewport?.offsetLeft ?? 0;
			const vpWidth = viewport?.width ?? window.innerWidth;
			const vpHeight = viewport?.height ?? window.innerHeight;
			toolbar.style.maxWidth = `${Math.max(0, Math.round(vpWidth - 16))}px`;
			const tbRect = toolbar.getBoundingClientRect();
			const gap = 8;
			const minTop = vpTop + 8;
			const maxTop = Math.max(minTop, vpTop + vpHeight - tbRect.height - 8);
			let top = imgRect.top - tbRect.height - gap;
			if (top < minTop) {
				const below = imgRect.bottom + gap;
				top = below <= maxTop ? below : Math.max(minTop, Math.min(maxTop, imgRect.top + 8));
			} else if (top > maxTop) top = maxTop;
			const minLeft = vpLeft + 8;
			const maxLeft = Math.max(minLeft, vpLeft + vpWidth - tbRect.width - 8);
			let left = imgRect.left + imgRect.width / 2 - tbRect.width / 2;
			left = Math.max(minLeft, Math.min(left, maxLeft));
			toolbar.style.top = `${Math.round(top)}px`;
			toolbar.style.left = `${Math.round(left)}px`;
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
			squire.saveUndoState();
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
				squire.focus();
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
				squire.setSelection(range).focus();
			}
		}
		async function insertImageFile(file) {
			if (destroyed || !isEditable() || !file || !file.type.startsWith("image/")) return null;
			clearTimeout(statusTimer);
			onStatus?.(t("uploading", { name: file.name || "image" }));
			try {
				const uploader = getUploadHandler?.();
				const src = uploader ? await uploader(file) : await fileToDataUrl(file);
				if (destroyed) return null;
				if (!isEditable()) {
					onStatus?.("");
					return null;
				}
				if (!src || !isSafeUrl(src, "image")) throw new Error("Image URL rejected by sanitizer");
				const alt = (file.name || "").replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
				const img = squire.insertImage(src, {
					alt,
					style: "width: 75%; height: auto;"
				});
				onStatus?.("");
				onChange?.();
				if (img) {
					const selectNow = () => selectImage(img);
					if (img.complete) requestAnimationFrame(selectNow);
					else img.addEventListener("load", selectNow, { once: true });
				}
				return img;
			} catch (err) {
				if (destroyed) return null;
				onStatus?.(err instanceof Error && err.message || t("uploadFailed"));
				clearTimeout(statusTimer);
				statusTimer = setTimeout(() => onStatus?.(""), 3e3);
				return null;
			}
		}
		function insertImageUrl(url, alt = "") {
			if (destroyed || !isEditable() || !isSafeUrl(url, "image")) return null;
			const img = squire.insertImage(url.trim(), {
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
		function onPasteImage(e) {
			if (!isEditable() || !canInsertImages()) return;
			const items = e.detail?.clipboardData?.items;
			if (!items) return;
			for (const item of items) if (item.type && item.type.startsWith("image/")) {
				const file = item.getAsFile();
				if (file) {
					insertImageFile(file);
					return;
				}
			}
		}
		function onWillPaste(e) {
			if (canInsertImages()) return;
			const fragment = e.detail?.fragment;
			if (!fragment) return;
			for (const img of fragment.querySelectorAll("img")) img.remove();
		}
		function onDragOver(e) {
			if (!isEditable() || !canInsertImages() || !e.dataTransfer?.types?.includes("Files")) return;
			e.preventDefault();
			surface.classList.add("ve-drag-over");
		}
		function onDragLeave(e) {
			if (!surface.contains(e.relatedTarget)) surface.classList.remove("ve-drag-over");
		}
		function onDrop(e) {
			surface.classList.remove("ve-drag-over");
			const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith("image/"));
			if (!files.length) return;
			e.preventDefault();
			e.stopPropagation();
			if (!isEditable() || !canInsertImages()) return;
			deselect();
			for (const file of files) insertImageFile(file);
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
		surface.addEventListener("dragleave", onDragLeave);
		surface.addEventListener("drop", onDrop);
		squire.addEventListener("pasteImage", onPasteImage);
		squire.addEventListener("willPaste", onWillPaste);
		document.addEventListener("pointerdown", onDocPointerDown, true);
		document.addEventListener("keydown", onDocKeyDown, true);
		window.addEventListener("scroll", onViewportChange, true);
		window.addEventListener("resize", onViewportChange);
		window.visualViewport?.addEventListener("resize", onViewportChange);
		window.visualViewport?.addEventListener("scroll", onViewportChange);
		return {
			name: "imageResize",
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
				surface.removeEventListener("dragleave", onDragLeave);
				surface.removeEventListener("drop", onDrop);
				squire.removeEventListener("pasteImage", onPasteImage);
				squire.removeEventListener("willPaste", onWillPaste);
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
	* alt-text editing, footer image count, and `IMG`/`FIGURE` sanitizer rules.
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
			sanitize: IMAGE_SANITIZE,
			buttons: { image: {
				label: "image",
				icon: "image",
				run(editor) {
					editor.getPlugin("image")?.openPopover();
				}
			} },
			setup(ctx) {
				const { editor, squire, surface, root, toolbar } = ctx;
				let uploadOverride = null;
				let savedRange = null;
				const resolveUpload = () => {
					if (uploadOverride) return uploadOverride;
					if (typeof editor.onImageUpload === "function") return editor.onImageUpload;
					const uploadUrl = editor.getAttribute("upload-url");
					return uploadUrl ? createUrlUploadHandler(uploadUrl) : null;
				};
				const extension = createImageResizeExtension({
					squire,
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
					onStatus: (msg) => ctx.setStatus(msg)
				});
				const popover = document.createElement("div");
				popover.className = "ve-popover ve-form-popover";
				popover.setAttribute("popover", "auto");
				popover.setAttribute("data-image-popover", "");
				popover.innerHTML = `
        <div role="group" class="ve-popover-form" data-image-form>
          <div class="ve-upload-row">
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--text ve-btn--upload" data-pick-file>
              ${ctx.icon("upload", 15)}
              <span data-ve-text="chooseImageFile"></span>
            </button>
          </div>
          <div class="ve-divider-label"><span data-ve-text="orPasteUrl"></span></div>
          <label class="ve-field">
            <span data-ve-text="imageUrl"></span>
            <input type="url" form="ve-no-form" class="ve-input" name="src" data-ve-placeholder="imageUrlPlaceholder" required />
          </label>
          <label class="ve-field">
            <span data-ve-text="altText"></span>
            <input type="text" form="ve-no-form" class="ve-input" name="alt" data-ve-placeholder="altTextPlaceholder" />
          </label>
          <div class="ve-popover-actions">
            <span class="ve-spacer"></span>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-close-popover data-ve-text="cancel"></button>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--primary ve-btn--text" data-insert-image data-ve-text="insert"></button>
          </div>
        </div>
      `;
				applyLabels(popover, ctx.t);
				root.append(popover);
				const fileInput = document.createElement("input");
				fileInput.type = "file";
				fileInput.setAttribute("form", "ve-no-form");
				fileInput.accept = "image/*";
				fileInput.hidden = true;
				root.append(fileInput);
				const imageGroup = popover.querySelector("[data-image-form]");
				const srcInput = imageGroup.querySelector("input[name=\"src\"]");
				const altInput = imageGroup.querySelector("input[name=\"alt\"]");
				const insertBtn = popover.querySelector("[data-insert-image]");
				function closePopover() {
					ctx.withInternalFocus(() => {
						ctx.hidePopover(popover);
						ctx.restoreSelection(savedRange);
						savedRange = null;
					});
				}
				const submitImage = () => {
					if (!srcInput.reportValidity()) return;
					const src = srcInput.value.trim();
					const alt = altInput.value.trim();
					if (!isSafeUrl(src, "image")) return;
					ctx.withInternalFocus(() => {
						ctx.hidePopover(popover);
						ctx.restoreSelection(savedRange);
						savedRange = null;
					});
					extension.insertImageUrl(src, alt);
					srcInput.value = "";
					altInput.value = "";
				};
				insertBtn.addEventListener("click", submitImage);
				imageGroup.addEventListener("keydown", (e) => {
					if (e.key === "Enter" && (e.target === srcInput || e.target === altInput)) {
						e.preventDefault();
						if (e.isComposing || e.keyCode === 229) return;
						submitImage();
					}
				});
				popover.querySelector("[data-pick-file]").addEventListener("click", () => {
					ctx.withInternalFocus(() => {
						ctx.hidePopover(popover);
						fileInput.value = "";
						fileInput.click();
					});
				});
				popover.querySelector("[data-close-popover]").addEventListener("click", closePopover);
				fileInput.addEventListener("change", () => {
					const file = fileInput.files?.[0];
					if (!file) return;
					ctx.restoreSelection(savedRange);
					savedRange = null;
					extension.insertImageFile(file);
				});
				function openPopover() {
					if (!ctx.isEditable()) return;
					savedRange = ctx.saveSelection();
					srcInput.value = "";
					altInput.value = "";
					ctx.showPopover(popover, toolbar.querySelector("[data-cmd=\"image\"]"));
					requestAnimationFrame(() => srcInput.focus({ preventScroll: true }));
				}
				const findImageOnlyBlock = () => {
					const node = squire.getSelection()?.commonAncestorContainer;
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
						ctx.hidePopover(popover);
						extension.destroy();
						popover.remove();
						fileInput.remove();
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
			sanitize: LINK_SANITIZE,
			shortcuts: { link: ["Mod+K"] },
			buttons: { link: {
				label: "link",
				icon: "link",
				isActive(editor) {
					return Boolean(editor.squire?.hasFormat("A"));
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
				const { squire, surface, root, toolbar } = ctx;
				let savedRange = null;
				let linkRange = null;
				let stopOutsideClose = null;
				const linkPopover = document.createElement("div");
				linkPopover.className = "ve-popover ve-form-popover";
				linkPopover.setAttribute("popover", "auto");
				linkPopover.setAttribute("data-link-popover", "");
				linkPopover.innerHTML = `
        <div role="group" class="ve-popover-form" data-link-form>
          <label class="ve-field">
            <span data-ve-text="linkUrl"></span>
            <input type="url" form="ve-no-form" class="ve-input" name="href" data-ve-placeholder="linkUrlPlaceholder" required />
          </label>
          <div class="ve-popover-actions">
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--danger ve-btn--text" data-remove-link data-ve-text="removeLink" hidden></button>
            <span class="ve-spacer"></span>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--text" data-close-popover data-ve-text="cancel"></button>
            <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm ve-btn--primary ve-btn--text" data-apply-link data-ve-text="apply"></button>
          </div>
        </div>
      `;
				applyLabels(linkPopover, ctx.t);
				root.append(linkPopover);
				const hrefInput = linkPopover.querySelector("[data-link-form]").querySelector("input[name=\"href\"]");
				const applyLinkBtn = linkPopover.querySelector("[data-apply-link]");
				const removeLinkBtn = linkPopover.querySelector("[data-remove-link]");
				function getSelectedLink() {
					const node = squire.getSelection()?.commonAncestorContainer;
					const anchor = (node instanceof Element ? node : node?.parentElement)?.closest("a");
					return anchor && surface.contains(anchor) ? anchor : null;
				}
				function restoreLinkRange() {
					const range = linkRange;
					linkRange = null;
					if (range) {
						savedRange = null;
						try {
							squire.setSelection(range).focus();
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
					const attrs = {};
					if (target) attrs.target = target;
					if (rel) attrs.rel = rel;
					squire.makeLink(href, attrs);
					ctx.notifyChange();
				}
				function removeLink() {
					if (!ctx.isEditable()) return;
					squire.removeLink();
					ctx.notifyChange();
				}
				function closeLinkPopoverOutside(anchor) {
					stopOutsideClose?.();
					const onSelectionChange = () => {
						if (linkPopover.contains(document.activeElement)) return;
						const node = squire.getSelection()?.startContainer;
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
					const selection = squire.getSelection();
					savedRange = focus ? selection?.cloneRange() || null : null;
					const link = anchor ?? getSelectedLink();
					linkRange = null;
					if (link && (anchor || !selection || selection.collapsed)) {
						const range = document.createRange();
						range.selectNodeContents(link);
						linkRange = range;
					}
					const existingHref = link?.getAttribute("href") || "";
					hrefInput.value = existingHref;
					removeLinkBtn.hidden = !existingHref;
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
						ctx.restoreSelection(savedRange);
						savedRange = null;
					});
				}
				const submitLink = () => {
					if (!hrefInput.reportValidity()) return;
					const href = hrefInput.value.trim();
					if (!isSafeUrl(href, "link")) return;
					ctx.withInternalFocus(() => {
						ctx.hidePopover(linkPopover);
						restoreLinkRange();
					});
					makeLink(href);
				};
				applyLinkBtn.addEventListener("click", submitLink);
				hrefInput.addEventListener("keydown", (e) => {
					if (e.key === "Enter") {
						e.preventDefault();
						if (e.isComposing || e.keyCode === 229) return;
						submitLink();
					}
				});
				removeLinkBtn.addEventListener("click", () => {
					ctx.withInternalFocus(() => {
						ctx.hidePopover(linkPopover);
						restoreLinkRange();
					});
					removeLink();
				});
				linkPopover.querySelector("[data-close-popover]").addEventListener("click", closePopover);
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
	/** Find & replace with CSS highlights, for a bare Squire instance. Returns `{ open, close, toggle, destroy, ... }`. */
	function createFindReplaceExtension({ surface, barSlot, squire, onChange, renderIcon = icon, t = defaultTranslate, isEditable = () => true, withInternalFocus = (fn) => fn() }) {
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
			matches = [];
			const query = findInput.value;
			if (!query) {
				activeIndex = -1;
				countEl.textContent = zeroCount();
				return;
			}
			const needle = query.toLowerCase();
			const walker = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT);
			let node;
			while (node = walker.nextNode()) {
				const haystack = (node.nodeValue || "").toLowerCase();
				let idx = 0;
				while ((idx = haystack.indexOf(needle, idx)) !== -1) {
					const range = new Range();
					range.setStart(node, idx);
					range.setEnd(node, idx + needle.length);
					matches.push(range);
					idx += needle.length;
				}
			}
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
			squire.saveUndoState();
			computeMatches();
			const range = matches[activeIndex];
			range.deleteContents();
			if (replacement) range.insertNode(document.createTextNode(replacement));
			surface.normalize();
			onChange?.();
			computeMatches();
		}
		function replaceAll() {
			if (!isEditable() || !matches.length) return;
			const replacement = replaceInput.value;
			squire.saveUndoState();
			computeMatches();
			for (let i = matches.length - 1; i >= 0; i -= 1) {
				const range = matches[i];
				range.deleteContents();
				if (replacement) range.insertNode(document.createTextNode(replacement));
			}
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
				if (isEditable()) squire.focus();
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
		const onEditorInput = () => {
			if (!bar.hidden && findInput.value) computeMatches();
		};
		squire.addEventListener("input", onEditorInput);
		return {
			name: "findReplace",
			open,
			close,
			toggle,
			syncEditable,
			refresh,
			destroy() {
				clearHighlights();
				squire.removeEventListener("input", onEditorInput);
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
					squire: ctx.squire,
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
	const SUPPORTS_ANCHOR = typeof CSS !== "undefined" && CSS.supports("anchor-name: --a");
	let anchorCounter = 0;
	/** Commands that open a popover or panel: the menu closes instead of following the selection. */
	const OPENS_UI = /* @__PURE__ */ new Set([
		"link",
		"image",
		"find"
	]);
	/** The selection menu, for a bare Squire instance: a popover anchored to the selected text. Returns `{ refresh, destroy, ... }`. */
	function createBubbleMenuExtension({ squire, surface, overlayHost, editorToolbar, onCommand, onOpenLink, isImageSelected, renderIcon = icon, label = "Text formatting", renderButtons, runCommand, syncButtons }) {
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
		const defaultButtons = () => `
    <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm" data-cmd="bold" title="Bold (Ctrl+B)">${renderIcon("bold", 14)}</button>
    <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm" data-cmd="italic" title="Italic (Ctrl+I)">${renderIcon("italic", 14)}</button>
    <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm" data-cmd="underline" title="Underline (Ctrl+U)">${renderIcon("underline", 14)}</button>
    <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm" data-cmd="strike" title="Strikethrough">${renderIcon("strike", 14)}</button>
    <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm" data-cmd="code" title="Code">${renderIcon("code", 14)}</button>
    <span class="ve-sep"></span>
    <button type="button" form="ve-no-form" class="ve-btn ve-btn--sm" data-cmd="link" title="Link (Ctrl+K)">${renderIcon("link", 14)}</button>
  `;
		let empty = false;
		let visible = false;
		let rafId = 0;
		function refresh() {
			const html = (renderButtons ?? defaultButtons)().trim();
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
			if (runCommand) runCommand(cmd);
			else if (cmd === "link") onOpenLink?.();
			else {
				execCommand(squire, cmd);
				onCommand?.();
			}
			if (OPENS_UI.has(cmd)) return;
			syncActive();
			scheduleUpdate();
		});
		function syncActive() {
			if (syncButtons) {
				syncButtons(menu);
				return;
			}
			const active = getActiveState(squire);
			for (const btn of menu.querySelectorAll("button[data-cmd]")) {
				const isOn = Boolean(active[btn.dataset.cmd]);
				btn.classList.toggle("is-active", isOn);
				btn.setAttribute("aria-pressed", String(isOn));
			}
		}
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
			syncActive();
			const touch = window.matchMedia("(pointer: coarse)").matches;
			const viewport = window.visualViewport;
			const vpLeft = viewport?.offsetLeft ?? 0;
			const vpWidth = viewport?.width ?? window.innerWidth;
			const topEdge = (viewport?.offsetTop ?? 0) + 8;
			const bottomEdge = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) - 8;
			if (rect.bottom < topEdge || rect.top > bottomEdge) {
				hide();
				return;
			}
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
				show();
				const menuHeight = menu.getBoundingClientRect().height || 38;
				const wouldOverlapAbove = rect.top - menuHeight - 8 < minTop;
				const fitsBelow = rect.bottom + 8 + menuHeight <= bottomEdge;
				menu.classList.toggle("is-flipped", wouldOverlapAbove && fitsBelow);
			} else {
				menu.style.removeProperty("position-anchor");
				menu.classList.remove("is-flipped");
				show();
				const menuRect = menu.getBoundingClientRect();
				let top = touch ? rect.bottom + 32 : rect.top - menuRect.height - 8;
				if (!touch && top < minTop) top = rect.bottom + 8;
				if (top < topEdge) top = rect.bottom + 8;
				top = Math.max(topEdge, Math.min(top, bottomEdge - menuRect.height));
				const minLeft = vpLeft + 8;
				const maxLeft = Math.max(minLeft, vpLeft + vpWidth - menuRect.width - 8);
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
		squire.addEventListener("blur", onBlur);
		return {
			name: "bubbleMenu",
			hide,
			update: scheduleUpdate,
			refresh() {
				refresh();
				if (visible) syncActive();
			},
			destroy() {
				cancelAnimationFrame(rafId);
				hide();
				document.removeEventListener("selectionchange", scheduleUpdate);
				window.removeEventListener("scroll", scheduleUpdate, true);
				window.removeEventListener("resize", scheduleUpdate);
				window.visualViewport?.removeEventListener("resize", scheduleUpdate);
				window.visualViewport?.removeEventListener("scroll", scheduleUpdate);
				squire.removeEventListener("blur", onBlur);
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
					squire: ctx.squire,
					surface: ctx.surface,
					overlayHost: ctx.overlayHost,
					editorToolbar: ctx.toolbar,
					isImageSelected: () => Boolean(ctx.editor.getPlugin("image")?.getSelectedImage()),
					renderIcon: ctx.icon,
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
	function createMobileFullscreenExtension({ host, root, surface, squire, t, getHTML, sanitizeHTML, withInternalFocus = (fn) => fn(), onClose, isDisabled, isReadOnly }) {
		const mobile = window.matchMedia("(width < 640px) and (pointer: coarse)");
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
			const { startContainer, startOffset, endContainer, endOffset } = squire.getSelection();
			return () => {
				if (!surface.contains(startContainer) || !surface.contains(endContainer)) return;
				const restored = document.createRange();
				restored.setStart(startContainer, startOffset);
				restored.setEnd(endContainer, endOffset);
				squire.setSelection(restored);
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
					const fragment = sanitizeHTML(html);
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
				squire.focus();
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
				squire.focus();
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
					squire: ctx.squire,
					t: ctx.t,
					getHTML: () => ctx.editor.getHTML(),
					sanitizeHTML: (html) => ctx.sanitizeHTML(html),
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
			const notifyChange = /* @__PURE__ */ new WeakMap();
			const run = (command, editor) => {
				if (!editor.squire) return;
				execCommand(editor.squire, command);
				notifyChange.get(editor)?.();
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
					notifyChange.set(ctx.editor, () => ctx.notifyChange());
					if (name === "lists") {
						const listLevel = (indent) => (event, range) => {
							if (!ctx.isEditable()) return;
							const items = listSelection(range, ctx.squire.getRoot());
							if (!items || indent && items.start === items.list.firstChild) return;
							event.preventDefault();
							if (indent) ctx.squire.increaseListLevel(range);
							else ctx.squire.decreaseListLevel(range);
							ctx.notifyChange();
						};
						ctx.onEditingKey("Tab", listLevel(true));
						ctx.onEditingKey("Shift+Tab", listLevel(false));
					}
					return () => {
						notifyChange.delete(ctx.editor);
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
	* A rich text editor that works as a form field, built on Squire.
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
	* @attr {boolean} mobile-fullscreen - Opt in to fullscreen editing on touch screens narrower than 640px. Plugin settings can override it. See [Mobile editing](/docs/mobile#configuration).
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
	* @cssprop --ve-accent-soft - Background of active buttons.
	* @cssprop --ve-accent-ring - Focus ring.
	* @cssprop --ve-accent-border - Border of active buttons.
	* @cssprop --ve-accent-hover - Primary buttons on hover.
	* @cssprop --ve-danger - Destructive actions and errors.
	* @cssprop --ve-danger-soft - Destructive buttons on hover.
	* @cssprop --ve-bg - Background of the editor frame, inputs and the fullscreen editor.
	* @cssprop --ve-surface-bg - Background of the editing area.
	* @cssprop --ve-chrome-bg - Background of the toolbar, find bar and footer.
	* @cssprop --ve-popover-bg - Background of popovers and the selection menu.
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
		#sanitizeFn = createSanitizeToDOMFragment([]);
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
		/**
		* The underlying [Squire](https://github.com/fastmail/Squire#api) instance, for anything the API doesn't cover. `null` until the editor is connected.
		* @squire
		*/
		get squire() {
			return this.#squire;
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
		/**
		* Insert an image at the cursor. Returns the `<img>`, or `null` for an unsafe URL.
		* @squire
		*/
		insertImage(url, alt = "") {
			return this.getPlugin("image")?.insertImage(url, alt) ?? null;
		}
		/**
		* Insert HTML at the cursor, replacing the selection. Sanitized like pasted content.
		* @squire
		*/
		insertHTML(html) {
			if (!this.#squire) return;
			this.#squire.insertHTML(html);
			this.#afterChange();
		}
		/**
		* Insert plain text at the cursor, replacing the selection.
		* @squire
		*/
		insertText(text) {
			if (!this.#squire) return;
			this.#squire.insertPlainText(text, false);
			this.#afterChange();
		}
		/**
		* The selected text, `""` when nothing is selected.
		* @squire
		*/
		getSelectedText() {
			return this.#squire?.getSelectedText() ?? "";
		}
		/**
		* Focus the editing area.
		* @squire
		*/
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
			const squire = new Squire_default(surface, {
				blockTag: "P",
				addLinks: false,
				sanitizeToDOMFragment: (html, editor) => this.#sanitizeFn(html, editor)
			});
			squire._imageResizer.destroy();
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
			const rules = [...enabled.values()].map((plugin) => plugin.sanitize).filter((r) => Boolean(r));
			this.#sanitizeFn = createSanitizeToDOMFragment(rules);
			squire._config.addLinks = enabled.has("link");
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
			this.#sanitizeFn = createSanitizeToDOMFragment([...this.#pluginInstances.values()].flatMap(({ plugin }) => plugin.sanitize ? [plugin.sanitize] : []));
			squire._config.addLinks = this.#pluginInstances.has("link");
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
			const subs = [];
			const controller = new AbortController();
			const subscribe = (set, handler) => {
				set.add(handler);
				const unsubscribe = () => set.delete(handler);
				subs.push(unsubscribe);
				return unsubscribe;
			};
			const ctx = {
				editor: this,
				squire: this.#squire,
				root: this.#root,
				surface: this.#surface,
				overlayHost: this.#overlayHost,
				toolbar: this.#toolbar,
				barSlot: this.#findSlot,
				signal: controller.signal,
				sanitizeHTML: (html) => this.#sanitizeFn(html, this.#squire ?? void 0),
				icon: this.#icon,
				t: this.#t,
				isEditable: () => !controller.signal.aborted && !this.#isDisabled() && !this.readOnly,
				isDisabled: () => controller.signal.aborted || this.#isDisabled(),
				isReadOnly: () => this.readOnly,
				onEditingKey: (shortcut, handler) => subscribe(this.#editingKeys, {
					shortcut,
					handler: (_squire, event, range) => handler(event, range)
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
				saveSelection: () => this.#squire?.getSelection()?.cloneRange() ?? null,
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
				const topEdge = (viewport?.offsetTop ?? 0) + 8;
				const leftEdge = (viewport?.offsetLeft ?? 0) + 8;
				const height = viewport?.height ?? window.innerHeight;
				const width = viewport?.width ?? window.innerWidth;
				popoverEl.style.maxHeight = `${Math.max(0, height - 16)}px`;
				popoverEl.style.maxWidth = `${Math.max(0, width - 16)}px`;
				const bRect = btnEl?.getClientRects().length ? btnEl.getBoundingClientRect() : this.#selectionRect();
				if (!bRect) return;
				const pRect = popoverEl.getBoundingClientRect();
				let top = bRect.bottom + 8;
				if (top + pRect.height > topEdge + height - 16) top = bRect.top - pRect.height - 8;
				top = Math.max(topEdge, Math.min(top, topEdge + height - 16 - pRect.height));
				const left = Math.max(leftEdge, Math.min(bRect.left, leftEdge + width - pRect.width - 16));
				popoverEl.style.top = `${Math.round(top)}px`;
				popoverEl.style.left = `${Math.round(left)}px`;
			};
			const onToggle = (event) => {
				if (event.newState === "closed") this.#stopPositioningPopover?.();
			};
			this.#stopPositioningPopover = () => {
				viewport?.removeEventListener("resize", position);
				viewport?.removeEventListener("scroll", position);
				window.removeEventListener("resize", position);
				popoverEl.removeEventListener("toggle", onToggle);
				this.#stopPositioningPopover = null;
				this.#positionedPopover = null;
			};
			viewport?.addEventListener("resize", position);
			viewport?.addEventListener("scroll", position);
			window.addEventListener("resize", position);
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
			const text = custom.text ? `<span class="ve-btn-text">${escapeAttr(custom.text)}</span>` : "";
			const featureButton = this.#pluginButtons.get(name) === custom && BUTTON_NAMES.includes(name);
			const label = featureButton ? this.#t(custom.label) : custom.label;
			return this.#buttonMarkup({
				name,
				label,
				shortcut: this.#shortcutFor(name),
				iconHTML: iconHTML + text,
				className: `ve-btn${small}${custom.text ? " ve-btn--text" : ""}${featureButton ? "" : " ve-btn--custom"}`
			});
		}
		#buttonMarkup(b) {
			const title = b.shortcut ? `${b.label} (${formatShortcut(b.shortcut)})` : b.label;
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
			const block = (_ed, event) => event.preventDefault();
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
					squire.setKeyHandler(key, (_ed, event) => {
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
					squire.setKeyHandler(key, (_ed, event) => {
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
		normalizeExportHTML,
		createImageResizeExtension,
		createBubbleMenuExtension,
		createFindReplaceExtension
	});
})();
