import { isWin, notWS } from './Constants';
import { createElement, getNearest } from './node/Node';
import { getStartBlockOfRange, getEndBlockOfRange } from './range/Block';
import { deleteContentsOfRange } from './range/InsertDelete';

import type { Squire } from './Editor';
import { getTextContentsOfRange } from './range/Contents';
import { resetNodeCategoryCache } from './node/Category';

// ---

const extractRange = (
    range: Range,
    root: HTMLElement,
    removeRangeFromDocument: boolean,
    toCleanHTML: null | ((html: string) => string),
    toPlainText: null | ((html: string) => string),
): [string, string | undefined] => {
    // First get the plain text version from the range (unless we have a custom
    // HTML -> Text conversion fn)
    let text = toPlainText ? '' : getTextContentsOfRange(range);

    // Clipboard content should include all parents within block, or all
    // parents up to root if selection across blocks
    const startBlock = getStartBlockOfRange(range, root);
    const endBlock = getEndBlockOfRange(range, root);
    let parent = range.commonAncestorContainer;
    let copyRoot = root;

    // If the content is not in well-formed blocks, the start and end block
    // may be the same, but actually the range goes outside it. Must check!
    if (startBlock === endBlock && startBlock?.contains(parent)) {
        copyRoot = startBlock;
    }

    // Extract the contents
    let contents: Node;
    if (removeRangeFromDocument) {
        contents = deleteContentsOfRange(range, root);
        if (!parent.isConnected) {
            parent = range.commonAncestorContainer;
        }
    } else {
        contents = range.cloneContents();
    }

    // Add any other parents not in extracted content, up to copy root
    while (parent && !(parent instanceof Element)) {
        parent = parent.parentNode!;
    }
    while (parent && parent !== copyRoot) {
        const newContents = parent.cloneNode(false);
        newContents.appendChild(contents);
        contents = newContents;
        parent = parent.parentNode!;
    }

    // Get HTML version of data
    let html: string | undefined;
    if (
        contents.childNodes.length === 1 &&
        contents.childNodes[0] instanceof Text
    ) {
        // Replace nbsp with regular space;
        // eslint-disable-next-line no-irregular-whitespace
        text = contents.childNodes[0].data.replace(/ /g, ' ');
        html = undefined;
    } else {
        const node = createElement('DIV') as HTMLDivElement;
        node.appendChild(contents);
        html = node.innerHTML;
        if (toCleanHTML) {
            html = toCleanHTML(html);
        }
    }

    // Get Text version of data if converting from HTML
    if (toPlainText && html !== undefined) {
        text = toPlainText(html);
    }

    // If Text and HTML versions are the same, we only have plain text
    if (text === html) {
        html = undefined;
    }

    // Firefox (and others?) returns unix line endings (\n) even on Windows.
    // If on Windows, normalise to \r\n, since Notepad and some other crappy
    // apps do not understand just \n.
    if (isWin) {
        text = text.replace(/\r?\n/g, '\r\n');
    }

    // Mark that this HTML came internally so we preserve fonts etc.
    if (html) {
        html = '<!-- squire -->' + html;
    }

    return [text, html];
};

const extractRangeToClipboard = (
    event: ClipboardEvent,
    range: Range,
    root: HTMLElement,
    removeRangeFromDocument: boolean,
    toCleanHTML: null | ((html: string) => string),
    toPlainText: null | ((html: string) => string),
    plainTextOnly: boolean,
): boolean => {
    const clipboardData = event.clipboardData;
    if (!clipboardData) {
        return false;
    }
    let [text, html] = extractRange(
        range,
        root,
        removeRangeFromDocument,
        toCleanHTML,
        toPlainText,
    );

    // Set clipboard data
    event.preventDefault();
    if (!plainTextOnly && html) {
        clipboardData.setData('text/html', html);
    }
    clipboardData.setData('text/plain', text);

    return true;
};

// ---

const _onCut = function (this: Squire, event: ClipboardEvent): void {
    const range: Range = this.getSelection();
    const root: HTMLElement = this._root;

    // Nothing to do
    if (range.collapsed) {
        event.preventDefault();
        return;
    }

    // Save undo checkpoint
    this.saveUndoState(range);

    const handled = extractRangeToClipboard(
        event,
        range,
        root,
        true,
        this._config.willCutCopy,
        this._config.toPlainText,
        false,
    );
    if (!handled) {
        setTimeout(() => {
            try {
                // If all content removed, ensure div at start of root.
                this._ensureBottomLine();
            } catch (error) {
                this._config.didError(error);
            }
        }, 0);
    }

    this.setSelection(range);
};

const _onCopy = function (this: Squire, event: ClipboardEvent): void {
    extractRangeToClipboard(
        event,
        this.getSelection(),
        this._root,
        false,
        this._config.willCutCopy,
        this._config.toPlainText,
        false,
    );
};

// Need to monitor for shift key like this, as event.shiftKey is not available
// in paste event.
const _monitorShiftKey = function (this: Squire, event: KeyboardEvent): void {
    this._isShiftDown = event.shiftKey;
};

const _onPaste = function (this: Squire, event: ClipboardEvent): void {
    // Never let the browser paste unfiltered HTML into the live editor.
    event.preventDefault();
    const clipboardData = event.clipboardData;
    if (!clipboardData) return;

    const html = clipboardData.getData('text/html');
    const text = clipboardData.getData('text/plain') ||
        clipboardData.getData('text/uri-list');
    const hasImage = Array.from(clipboardData.items).some(
        (item) => item.kind === 'file' && item.type.startsWith('image/'),
    );
    // Prefer an actual image file unless it accompanies a text selection.
    if (hasImage && !text && !(html && clipboardData.types.includes('text/rtf'))) {
        this.fireEvent('pasteImage', { clipboardData });
        return;
    }

    const range = this.getSelection();
    const rich = this._config.supportsRichHTML && !this._isShiftDown &&
        !getNearest(range.commonAncestorContainer, this._root, 'PRE');
    if (html && (rich || !text)) {
        this.insertHTML(html, true);
    } else if (text) {
        if (rich && this._config.addLinks && !range.collapsed && notWS.test(range.toString())) {
            const match = this.linkRegExp.exec(text);
            if (match && match[0].length === text.length) {
                const href = match[1]
                    ? /^(?:ht|f)tps?:/i.test(match[1]) ? match[1] : 'http://' + match[1]
                    : 'mailto:' + match[0];
                this.makeLink(href);
                return;
            }
        }
        this.insertPlainText(text, true);
    }
};

// Record the selection when a drag starts inside the editor so that on drop
// we can move (rather than copy) the dragged content explicitly, rather than
// relying on the browser's default move-on-drop behaviour (which we
// preventDefault to take control of the insertion point).
const _onDragStart = function (this: Squire): void {
    const range = this.getSelection();
    if (
        range &&
        !range.collapsed &&
        this._root.contains(range.commonAncestorContainer)
    ) {
        this._dragRange = range.cloneRange();
    } else {
        this._dragRange = null;
    }
};

const _onDragEnd = function (this: Squire): void {
    this._dragRange = null;
};

// Find the caret position at the given client coordinates as a collapsed
// Range, but only if the position lies inside the editor root. Returns null
// otherwise (e.g. the drop landed on the editor's padding or outside it
// entirely).
const getCaretRangeFromPoint = (
    x: number,
    y: number,
    root: HTMLElement,
): Range | null => {
    const doc = root.ownerDocument;
    const tree = root.getRootNode();
    const position = doc.caretPositionFromPoint?.(
        x,
        y,
        tree instanceof ShadowRoot ? { shadowRoots: [tree] } : undefined,
    );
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

const getDroppedUri = (data: DataTransfer): string =>
    data.getData('text/uri-list').split(/\r?\n/).map((line) => line.trim())
        .find((line) => line && !line.startsWith('#')) || '';

// Whether `point` (a collapsed range) lies within [source.start, source.end],
// inclusive. We bail in that case rather than try to drop content into the
// region we're about to delete.
const pointIsWithinRange = (point: Range, source: Range): boolean => {
    return (
        point.compareBoundaryPoints(Range.START_TO_START, source) >= 0 &&
        point.compareBoundaryPoints(Range.END_TO_END, source) <= 0
    );
};

const _onDrop = function (this: Squire, event: DragEvent): void {
    // Files are handled by the image plugin; the browser must not insert them.
    event.preventDefault();
    const dataTransfer = event.dataTransfer;
    const dragRange = this._dragRange;
    this._dragRange = null;
    if (!dataTransfer) return;

    const rawHTML = dataTransfer.getData('text/html');
    const uri = getDroppedUri(dataTransfer);
    const plainText = dataTransfer.getData('text/plain') || uri;
    if (!rawHTML && !plainText) return;

    const root = this._root;
    const dropRange = getCaretRangeFromPoint(event.clientX, event.clientY, root);
    if (!dropRange) return;

    // For internal drags, bail if the drop lands inside the dragged
    // selection (would be a no-op move at best, content-eating bug at worst),
    // and skip the source deletion if the user asked for a copy (Ctrl/Alt).
    if (dragRange) {
        if (pointIsWithinRange(dropRange, dragRange)) {
            return;
        }
        const [text, html] = extractRange(
            dragRange,
            root,
            false,
            this._config.willCutCopy,
            this._config.toPlainText,
        );
        const isMove = dataTransfer.dropEffect !== 'copy';
        const target = {
            range: dropRange,
            beforeInsert: (range: Range) => {
                this._recordUndoState(dragRange, this._isInUndoState);
                const bookmark = document.createComment('');
                range.insertNode(bookmark);
                this._getRangeAndRemoveBookmark(dragRange);
                if (isMove) {
                    deleteContentsOfRange(dragRange, root);
                }
                bookmark.replaceWith(
                    createElement('INPUT', {
                        id: this.startSelectionId,
                        type: 'hidden',
                    }),
                    createElement('INPUT', {
                        id: this.endSelectionId,
                        type: 'hidden',
                    }),
                );
                this._getRangeAndRemoveBookmark(range);
                resetNodeCategoryCache();
            },
        };
        if (html !== undefined) {
            this.insertHTML(html, true, target);
        } else {
            this.insertPlainText(text, true, target);
        }
        return;
    }

    this.saveUndoState(dropRange);
    this.setSelection(dropRange);
    if (rawHTML && (this._config.supportsRichHTML || !plainText)) {
        this.insertHTML(rawHTML, true);
        return;
    }
    if (this._config.addLinks && plainText) {
        try {
            const url = new URL(uri || plainText.trim());
            if (url.protocol === 'http:' || url.protocol === 'https:') {
                this.makeLink(url.href, undefined, plainText.trim() || url.href);
                return;
            }
        } catch {
            // Non-URL drops retain the normal plain-text behavior.
        }
    }
    this.insertPlainText(plainText, true);
};

// ---

export {
    getCaretRangeFromPoint,
    getDroppedUri,
    extractRangeToClipboard,
    _onCut,
    _onCopy,
    _monitorShiftKey,
    _onPaste,
    _onDrop,
    _onDragStart,
    _onDragEnd,
};
