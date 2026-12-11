// Sätteri mdast plugin: turn Markdown footnotes into notes (MDX only).
//
//   A claim[^src] ...
//   [^src]: The note text.
//
// becomes a `<Note>` holding the note's text where the footnote is referred
// to. Each `<Note>` is kept together with the word before it, so its number
// never wraps onto a line of its own.
//
// The build stops when a reference would show on the page as typed: one with
// no definition, one inside another note's text, or one inside a link's text.
// A definition nothing refers to gets a warning.

import { fileURLToPath } from "node:url";

const NOTE = "Note";
const IMPORT = `import ${NOTE} from "@/components/common/${NOTE}.astro";`;

// Detached deep copy, safe to hand back to Sätteri as new content.
const clone = (node) => {
  const { position, ...rest } = node;
  if (Array.isArray(rest.children)) rest.children = rest.children.map(clone);
  return rest;
};

// An attribute set to true is written bare, as in <Note link-to-first>.
const attrs = (record) =>
  Object.entries(record)
    .filter(([, value]) => value !== false)
    .map(([name, value]) => ({
      type: "mdxJsxAttribute",
      name,
      value: value === true ? null : value,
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

// Markdown leaves a reference with no definition in the text as typed.
const UNDEFINED_REFERENCE = /\[\^([^\]\s]+)\]/;

/** @type {import("satteri").MdastPluginDefinition} */
export const notes = {
  name: "notes",
  before(root, ctx) {
    if (ctx.sourceFormat !== "mdx") return;

    const file = ctx.fileURL ? ` in ${fileURLToPath(ctx.fileURL)}` : "";
    const definitions = new Map();
    const references = [];
    for (const [node, parent, siblings, index] of walk(root)) {
      if (node.type === "footnoteDefinition") {
        definitions.set(node.identifier.toLowerCase(), node);
      } else if (node.type === "footnoteReference") {
        // Markdown can't put a note inside a link's text, so it leaves the
        // rest of the link as typed: its closing bracket, then its address or
        // the name of its reference, somewhere after the note. When that name
        // is defined, Markdown makes the name a link of its own, right after
        // the bracket.
        const after = siblings.slice(index + 1);
        const insideLink = after.some(
          (next, i) =>
            next.type === "text" &&
            (/\]\(|\]\[/.test(next.value) ||
              (next.value.endsWith("]") &&
                after[i + 1]?.type === "linkReference")),
        );
        if (insideLink) {
          throw new Error(
            `Note [^${node.identifier}]${file} is inside a link's text, which Markdown can't show. Move the reference after the link.`,
          );
        }
        references.push({ node, parent, siblings, index });
      } else if (node.type === "text") {
        const typo = node.value.match(UNDEFINED_REFERENCE);
        if (typo) {
          throw new Error(
            `Note [^${typo[1]}]${file} has no definition. Add a line such as "[^${typo[1]}]: The note's text." or correct the reference. To show the brackets as typed, put them in backticks: \`[^${typo[1]}]\`.`,
          );
        }
      }
    }
    if (definitions.size === 0) return;

    // A note is shown beside the line that refers to it, so a note can't hold
    // another note.
    for (const [key, definition] of definitions) {
      for (const [node] of walk(definition)) {
        if (node.type === "footnoteReference") {
          throw new Error(
            `Note [^${key}]${file} refers to note [^${node.identifier}], but a note can't hold another note. Refer to it from the main text instead.`,
          );
        }
      }
    }

    // Number notes in the order they're first referred to, and give a note
    // referred to again the same number. In the margin, a later number links
    // back to the first instead of showing the same note twice.
    const notes = new Map();
    const noteFor = (ref) => {
      const key = ref.identifier.toLowerCase();
      const definition = definitions.get(key);
      if (!definition) return null;
      const again = notes.has(key);
      if (!again) {
        notes.set(key, {
          number: String(notes.size + 1),
          text: inlineText(key, definition.children),
        });
      }
      const { number, text } = notes.get(key);
      return jsx(
        "mdxJsxTextElement",
        NOTE,
        { number, "link-to-first": again },
        text.map(clone),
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

    for (const [key, definition] of definitions) {
      if (!notes.has(key)) {
        console.warn(
          `Note [^${key}]${file} is never referred to, so it isn't shown.`,
        );
      }
      ctx.removeNode(definition);
    }
    if (notes.size > 0) ctx.prependChild(root, { raw: IMPORT });
  },
};
