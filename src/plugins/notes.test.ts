import { markdownToMdast, mdxToMdast } from "satteri";
import { afterEach, describe, expect, it, vi } from "vitest";
import { notes } from "./notes.js";

interface Node {
  type: string;
  name?: string;
  value?: string;
  attributes?: { name: string; value: string | null }[];
  children?: Node[];
}

const parse = (mdx: string) =>
  mdxToMdast(mdx, { mdastPlugins: [notes] }) as Node;

function* all(node: Node): Generator<Node> {
  yield node;
  for (const child of node.children ?? []) yield* all(child);
}
const find = (root: Node, test: (node: Node) => boolean) =>
  [...all(root)].filter(test);
const notesIn = (root: Node) =>
  find(root, (node) => node.name === "Note").map((note) => ({
    attributes: Object.fromEntries(
      (note.attributes ?? []).map(({ name, value }) => [name, value]),
    ),
    text: [...all(note)]
      .filter((node) => node.type === "text")
      .map((node) => node.value)
      .join(""),
  }));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("notes", () => {
  it("turns a footnote into a note where it's referred to", () => {
    const root = parse(
      "The Rosette lies about 5,200 light-years away.[^far]\n\n[^far]: Some estimates put it nearer 4,600.\n",
    );
    expect(notesIn(root)).toEqual([
      {
        attributes: { number: "1" },
        text: "Some estimates put it nearer 4,600.",
      },
    ]);
    expect(find(root, (node) => node.type === "footnoteDefinition")).toEqual(
      [],
    );
    expect(root.children?.[0]).toMatchObject({
      type: "mdxjsEsm",
      value: 'import Note from "@/components/pieces/Note.astro";',
    });
  });

  it("keeps a note's number together with the word before it", () => {
    const root = parse("It glows red.[^ha]\n\n[^ha]: From hydrogen.\n");
    const [kept] = find(root, (node) =>
      (node.children ?? []).some((child) => child.name === "Note"),
    );
    expect(kept.name).toBe("span");
    expect(kept.children?.[0]).toMatchObject({ type: "text", value: "red." });
  });

  it("numbers notes in the order they're first referred to", () => {
    const root = parse(
      "First.[^b] Second.[^a] First again.[^b]\n\n[^a]: Note a.\n\n[^b]: Note b.\n",
    );
    expect(notesIn(root)).toEqual([
      { attributes: { number: "1" }, text: "Note b." },
      { attributes: { number: "2" }, text: "Note a." },
      { attributes: { number: "1", "link-to-first": null }, text: "Note b." },
    ]);
  });

  it("keeps each paragraph after a note's first apart", () => {
    const root = parse(
      "A claim.[^two]\n\n[^two]: One paragraph.\n\n    Another paragraph.\n",
    );
    const [note] = find(root, (node) => node.name === "Note");
    expect(note.children?.[1]).toMatchObject({
      name: "span",
      attributes: [{ name: "class", value: "note-paragraph" }],
    });
  });

  it("stops the build on a list inside a note", () => {
    expect(() =>
      parse("A claim.[^list]\n\n[^list]:\n    - one\n    - two\n"),
    ).toThrow("Note [^list] holds a list, but a note can only hold paragraphs");
  });

  it("stops the build on a reference with no note", () => {
    expect(() => parse("A claim.[^missing]\n")).toThrow(
      "Note [^missing] has no definition",
    );
  });

  it("stops the build on a note that refers to another note", () => {
    expect(() =>
      parse("A claim.[^a] Another.[^b]\n\n[^a]: See also.[^b]\n\n[^b]: B.\n"),
    ).toThrow("a note can't hold another note");
  });

  it("stops the build on a note inside a link's text", () => {
    expect(() =>
      parse(
        "[The Rosette[^r]](https://example.com) is bright.\n\n[^r]: A note.\n",
      ),
    ).toThrow("is inside a link's text");
  });

  it("warns about a note nothing refers to", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    parse("No notes here.\n\n[^unused]: Never shown.\n");
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("Note [^unused] is never referred to"),
    );
  });

  it("leaves footnotes in plain Markdown alone", () => {
    const root = markdownToMdast("A claim.[^a]\n\n[^a]: The note.\n", {
      mdastPlugins: [notes],
    }) as Node;
    expect(find(root, (node) => node.name === "Note")).toEqual([]);
    expect(
      find(root, (node) => node.type === "footnoteReference"),
    ).toHaveLength(1);
  });
});
