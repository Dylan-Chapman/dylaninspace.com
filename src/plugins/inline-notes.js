// Sätteri mdast plugin: turn GFM footnotes into inline popovers plus a
// rolled-up list of notes at the end of the document (MDX only).
//
//   A claim[^src] ...
//   [^src]: The note text.
//
// becomes `<InlineNotePopover>` at each reference (wrapped with the preceding
// word so the marker never wraps onto its own line) and an
// `<InlineNoteReferenceList>` of `<InlineNoteReferenceItem>`s at the end.

const POPOVER = "InlineNotePopover";
const LIST = "InlineNoteReferenceList";
const ITEM = "InlineNoteReferenceItem";

const IMPORTS = [
  `import ${POPOVER} from "@/components/inline-note/InlineNotePopover.astro";`,
  `import ${LIST} from "@/components/inline-note/InlineNoteReferenceList.astro";`,
  `import ${ITEM} from "@/components/inline-note/InlineNoteReferenceItem.astro";`,
].join("\n");

const sanitizeForId = (value) =>
  value
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9_-]/g, "");

// Detached deep copy, safe to hand back to Sätteri as new content.
const clone = (node) => {
  const { position, ...rest } = node;
  if (Array.isArray(rest.children)) rest.children = rest.children.map(clone);
  return rest;
};

const attrs = (record) =>
  Object.entries(record).map(([name, value]) => ({
    type: "mdxJsxAttribute",
    name,
    value,
  }));

const jsx = (type, name, attributes, children) => ({
  type,
  name,
  attributes: attrs(attributes),
  children,
});

/** Depth-first walk in document order, yielding [node, parent, siblings, index]. */
function* walk(node, parent, siblings, index) {
  yield [node, parent, siblings, index];
  const children = node.children;
  if (Array.isArray(children)) {
    for (let i = 0; i < children.length; i++) {
      yield* walk(children[i], node, children, i);
    }
  }
}

// Last visible token of a text value, and whatever comes before it.
const TRAILING_TOKEN = /^([\s\S]*?)(\S+)(\s*)$/u;

/** @type {import("satteri").MdastPluginDefinition} */
export const inlineNotes = {
  name: "inline-notes",
  before(root, ctx) {
    if (ctx.sourceFormat !== "mdx") return;

    const definitions = new Map();
    const references = [];
    for (const [node, parent, siblings, index] of walk(root)) {
      if (node.type === "footnoteDefinition") {
        definitions.set(node.identifier.toLowerCase(), node);
      } else if (node.type === "footnoteReference") {
        references.push({ node, parent, siblings, index });
      }
    }
    if (definitions.size === 0) return;

    // Number notes by first reference; reuse the number on repeat references.
    const notes = new Map();
    const popoverFor = (ref) => {
      const key = ref.identifier.toLowerCase();
      const definition = definitions.get(key);
      if (!definition) return null;
      if (!notes.has(key)) {
        const marker = String(notes.size + 1);
        const rawLabel = definition.label || ref.label || ref.identifier;
        const descriptive = rawLabel && !/^\d+$/.test(rawLabel);
        notes.set(key, {
          marker,
          label: `Footnote ${marker}${descriptive ? `: ${rawLabel}` : ""}`,
          id: `inline-note-${sanitizeForId(key)}`,
          children: definition.children.map(clone),
          uses: 0,
        });
      }
      const note = notes.get(key);
      const { marker, label, children } = note;
      // Repeat references need their own element id; the list links to the first.
      note.uses += 1;
      const id = note.uses === 1 ? note.id : `${note.id}-${note.uses}`;
      return jsx(
        "mdxJsxTextElement",
        POPOVER,
        { marker, label, id },
        children.map(clone),
      );
    };

    // Group consecutive references per parent so `word[^a][^b]` shares one wrapper.
    const handled = new Set();
    for (const { node, parent, siblings, index: start } of references) {
      if (handled.has(node)) continue;
      const run = [];
      for (
        let i = start;
        i < siblings.length && siblings[i].type === "footnoteReference";
        i++
      ) {
        run.push(siblings[i]);
        handled.add(siblings[i]);
      }

      const popovers = run.map(popoverFor).filter(Boolean);
      if (popovers.length === 0) continue;
      for (const ref of run) ctx.removeNode(ref);

      const previous = siblings[start - 1];
      const wrap = (children) =>
        jsx(
          "mdxJsxTextElement",
          "span",
          { class: "inline-note-group whitespace-nowrap" },
          children,
        );

      if (!previous) {
        ctx.insertChildAt(parent, start, popovers);
      } else if (previous.type === "text") {
        const match = previous.value.match(TRAILING_TOKEN);
        if (!match) {
          ctx.insertAfter(previous, popovers);
          continue;
        }
        const [, before, token, space] = match;
        const replacement = [];
        if (before) replacement.push({ type: "text", value: before });
        replacement.push(
          wrap([{ type: "text", value: token + space }, ...popovers]),
        );
        ctx.replaceNode(previous, replacement);
      } else {
        ctx.replaceNode(previous, wrap([clone(previous), ...popovers]));
      }
    }

    for (const definition of definitions.values()) ctx.removeNode(definition);
    if (notes.size === 0) return;

    const items = [...notes.values()].map(({ marker, label, id, children }) =>
      jsx("mdxJsxFlowElement", ITEM, { marker, label, id }, children),
    );
    ctx.appendChild(root, jsx("mdxJsxFlowElement", LIST, {}, items));
    ctx.prependChild(root, { raw: IMPORTS });
  },
};
