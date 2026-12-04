import { execCommand } from "../extensions/formatting.js";
import type { VaniliaPlugin } from "../plugins.js";
import type { VaniliaEditorElement } from "../vanilia-editor.js";
import { BUILTIN_BUTTONS, type BuiltinButtonName } from "../toolbar.js";
import { DEFAULT_SHORTCUTS } from "../shortcuts.js";

const groups = {
  inlineFormatting: ["bold", "italic", "underline", "strike", "code", "subscript", "superscript"],
  headings: ["paragraph", "h1", "h2", "h3"],
  lists: ["bulletList", "orderedList", "indent", "outdent"],
  blockquote: ["blockquote"],
  horizontalRule: ["hr"],
  alignment: ["alignLeft", "alignCenter", "alignRight"],
  clearFormatting: ["clearFormatting"],
  history: ["undo", "redo"],
} as const;

const inputTypes: Record<string, readonly string[]> = {
  inlineFormatting: [
    "formatBold",
    "formatItalic",
    "formatUnderline",
    "formatStrikeThrough",
    "formatSubscript",
    "formatSuperscript",
  ],
  lists: ["insertUnorderedList", "insertUnoderedList", "insertOrderedList"],
  clearFormatting: ["formatRemove"],
  horizontalRule: ["insertHorizontalRule"],
  alignment: [
    "formatJustifyLeft",
    "formatJustifyCenter",
    "formatJustifyRight",
    "formatJustifyFull",
  ],
};

function listSelection(range: Range, root: Element): { list: Element; start: Node } | null {
  let list: Node | null = range.commonAncestorContainer;
  while (list && list !== root && !/^[OU]L$/.test(list.nodeName)) list = list.parentNode;
  if (!list || list === root) return null;
  let start: Node | null =
    range.startContainer === list ? list.childNodes[range.startOffset] : range.startContainer;
  while (start && start.parentNode !== list) start = start.parentNode;
  return start ? { list: list as Element, start } : null;
}

/** Built-in editing features contribute their commands, toolbar buttons and shortcut defaults. */
export function editingPlugins(): VaniliaPlugin[] {
  return Object.entries(groups).map(([name, commands]) => {
    const notifyChange = new WeakMap<VaniliaEditorElement, () => void>();
    const run = (command: string, editor: VaniliaEditorElement) => {
      if (!editor.squire) return;
      execCommand(editor.squire, command);
      // Core exec commands historically synchronized form state before returning.
      notifyChange.get(editor)?.();
    };
    const buttons = Object.fromEntries(
      commands
        .filter((command) => Object.hasOwn(BUILTIN_BUTTONS, command))
        .map((command) => {
          const definition = BUILTIN_BUTTONS[command as BuiltinButtonName]!;
          return [
            command,
            {
              label: definition.label,
              icon: definition.icon,
              run: (editor: VaniliaEditorElement) => run(command, editor),
            },
          ];
        }),
    );
    const pluginCommands = Object.fromEntries(
      commands
        .filter((command) => !Object.hasOwn(buttons, command))
        .map((command) => [
          command,
          { run: (editor: VaniliaEditorElement) => run(command, editor) },
        ]),
    );
    const shortcuts = Object.fromEntries(
      commands
        .filter((command) => command in DEFAULT_SHORTCUTS)
        .map((command) => [command, DEFAULT_SHORTCUTS[command]]),
    );

    return {
      name,
      defaultEnabled: true,
      buttons,
      commands: pluginCommands,
      shortcuts,
      inputTypes: inputTypes[name],
      setup(ctx) {
        notifyChange.set(ctx.editor, () => ctx.notifyChange());
        if (name === "lists") {
          const listLevel = (indent: boolean) => (event: KeyboardEvent, range: Range) => {
            if (!ctx.isEditable()) return;
            const items = listSelection(range, ctx.squire.getRoot());
            if (!items || (indent && items.start === items.list.firstChild)) return;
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
      },
    };
  });
}
