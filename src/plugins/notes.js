// Sätteri mdast plugin: turn Markdown footnotes into notes (MDX only).
//
//   A claim[^src] ...
//   [^src]: The note text.
//
// becomes a `<Note>` where the footnote is referred to, holding the note's
// text, and a `<NoteList>` of every note at the end of the piece. Each `<Note>`
// is kept together with the word before it, so its number never wraps onto a
// line of its own.

const NOTE = "Note";
const LIST = "NoteList";
const ITEM = "NoteListItem";

const IMPORTS = [NOTE, LIST, ITEM]
  .map((name) => `import ${name} from "@/components/pieces/${name}.astro";`)
  .join("\n");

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

// A note is shown inside the paragraph that refers to it, where only text can
// go, so its paragraphs become spans. Anything else, such as a list, would
// break that paragraph apart.
const inlineText = (key, children) =>
  children.flatMap((child, index) => {
    if (child.type !== "paragraph") {
      throw new Error(
        `Note [^${key}] holds a ${child.type}, but a note can only hold paragraphs of text.`,
      );
    }
    const text = child.children.map(clone);
    return index === 0
      ? text
      : [jsx("mdxJsxTextElement", "span", { class: "note-paragraph" }, text)];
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
export const notes = {
  name: "notes",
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

    // Number notes in the order they're first referred to, and give a note
    // referred to again the same number.
    const notes = new Map();
    const noteFor = (ref) => {
      const key = ref.identifier.toLowerCase();
      const definition = definitions.get(key);
      if (!definition) return null;
      if (!notes.has(key)) {
        notes.set(key, {
          number: String(notes.size + 1),
          id: `note-${sanitizeForId(key)}`,
          children: definition.children.map(clone),
          text: inlineText(key, definition.children),
          uses: 0,
        });
      }
      const note = notes.get(key);
      // Each place a note is referred to needs its own id; the list links to the first.
      note.uses += 1;
      const id = note.uses === 1 ? note.id : `${note.id}-${note.uses}`;
      return jsx(
        "mdxJsxTextElement",
        NOTE,
        { number: note.number, id },
        note.text.map(clone),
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

      const inserted = run.map(noteFor).filter(Boolean);
      if (inserted.length === 0) continue;
      for (const ref of run) ctx.removeNode(ref);

      const previous = siblings[start - 1];
      const wrap = (children) =>
        jsx(
          "mdxJsxTextElement",
          "span",
          { class: "whitespace-nowrap" },
          children,
        );

      if (!previous) {
        ctx.insertChildAt(parent, start, inserted);
      } else if (previous.type === "text") {
        const match = previous.value.match(TRAILING_TOKEN);
        if (!match) {
          ctx.insertAfter(previous, inserted);
          continue;
        }
        const [, before, token, space] = match;
        const replacement = [];
        if (before) replacement.push({ type: "text", value: before });
        replacement.push(
          wrap([{ type: "text", value: token + space }, ...inserted]),
        );
        ctx.replaceNode(previous, replacement);
      } else {
        ctx.replaceNode(previous, wrap([clone(previous), ...inserted]));
      }
    }

    for (const definition of definitions.values()) ctx.removeNode(definition);
    if (notes.size === 0) return;

    const items = [...notes.values()].map(({ number, id, children }) =>
      jsx("mdxJsxFlowElement", ITEM, { number, id }, children),
    );
    ctx.appendChild(root, jsx("mdxJsxFlowElement", LIST, {}, items));
    ctx.prependChild(root, { raw: IMPORTS });
  },
};
