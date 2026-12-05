# Squire source

These are the editing modules from Squire 2.4.11, upstream commit
`a2dee68fdf1a37893a1420488adaaa4304fc3b8f` at https://github.com/fastmail/Squire.
The MIT license is in `LICENSE` and ships in the package as `SQUIRE-LICENSE.txt`.

Vanilia uses paragraph blocks, the browser’s native sanitizer, and its own image controls. It
keeps the upstream editor private. The standalone entry points and image resizer
are omitted, as are the unused cursor and font inspection and font size methods.
Paste and drop prefer clipboard text without native sanitization. Plain text is inserted as
text nodes. External link drops use the drop caret and preserve the dragged link text.
Internal drops remove the source only after the fragment is ready to insert. Link insertion
accepts a display label without replacing formatting in an existing selection.
Compare this directory with upstream `source/` when applying fixes.
