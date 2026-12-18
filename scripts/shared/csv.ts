/** Reading the tables that the archives send back, as CSV or as VizieR's tab-separated text. */

export type CsvRow = Record<string, string | number | null>;

interface Field {
  value: string;
  quoted: boolean;
}

/**
 * Rows of a CSV as objects keyed by column, with numbers read as numbers and
 * null for empty values. Gaia's star numbers stay text, since they're too
 * long to keep exactly as numbers, and so does anything in quotes.
 */
export function parseCsv(csv: string): CsvRow[] {
  const [header, ...lines] = csv.trim().split(/\r?\n/).map(splitCsvLine);
  return lines.map((line) =>
    Object.fromEntries(
      line.map(({ value, quoted }, i) => {
        const name = header[i].value;
        if (quoted) return [name, value];
        if (value === "") return [name, null];
        const number = Number(value);
        const keep =
          name === "source_id" ||
          name === "dr3_source_id" ||
          name === "flags_flame" ||
          Number.isNaN(number);
        return [name, keep ? value : number];
      }),
    ),
  );
}

/** Check for a complete answer before trusting or saving a VizieR table. */
export function isVizierTable(answer: string, query: string) {
  const columns = new URLSearchParams(query).get("-out")?.split(",");
  if (
    !columns ||
    /^\s*#(?:INFO\s+)?(?:error|overflow|query_status\s*=\s*(?:error|overflow))\b/im.test(
      answer,
    )
  )
    return false;

  const lines = answer.split(/\r?\n/);
  const data = lines.filter((line) => line.trim() && !line.startsWith("#"));
  // With no matches, VizieR can send just the table and column descriptions.
  if (!data.length) {
    const described = lines
      .filter((line) => line.startsWith("#Column\t"))
      .map((line) => line.split("\t")[1]);
    return (
      lines.some((line) => line.startsWith("#Table\t")) &&
      columns.every((name) => described.includes(name))
    );
  }
  const header = data[0].split("\t").map((name) => name.trim());
  if (!columns.every((name) => header.includes(name))) return false;
  const separator = data.findIndex((line) => /^-+(?:\t-+)*$/.test(line));
  return (
    separator > 0 &&
    data
      .slice(separator)
      .every((line) => line.split("\t").length === header.length)
  );
}

/**
 * Rows of a table VizieR sends back as tab-separated text, keyed by column,
 * with numbers read as numbers and null for empty values. VizieR starts with
 * comments marked by #, and puts a line of units and a line of dashes
 * between the column names and the rows.
 */
export function parseVizierTsv(tsv: string): CsvRow[] {
  const lines = tsv
    .split(/\r?\n/)
    .filter((line) => !line.startsWith("#"))
    .map((line) => line.split("\t").map((field) => field.trim()));
  const header = lines.find((line) => line.some((field) => field !== ""));
  // The units line is blank when no column has units, so the rows are found
  // after the dashes rather than two lines after the header.
  const dashes = lines.findIndex(
    (line) => line.every((field) => /^-*$/.test(field)) && line.some(Boolean),
  );
  if (!header || dashes === -1) return [];
  const rows = lines
    .slice(dashes + 1)
    .filter((line) => line.some((field) => field !== ""));
  return rows.map((line) =>
    Object.fromEntries(
      line.map((value, i) => {
        if (value === "") return [header[i], null];
        // VizieR calls the full Gaia identifier Source.
        if (header[i] === "Source") return [header[i], value];
        const number = Number(value);
        return [header[i], Number.isNaN(number) ? value : number];
      }),
    ),
  );
}

/** The fields of one line of CSV, each with whether it was in quotes. */
function splitCsvLine(line: string): Field[] {
  let field: Field = { value: "", quoted: false };
  const fields = [field];
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes && char === '"' && line[i + 1] === '"') {
      field.value += '"';
      i++;
    } else if (char === '"') {
      inQuotes = !inQuotes;
      field.quoted = true;
    } else if (char === "," && !inQuotes) {
      field = { value: "", quoted: false };
      fields.push(field);
    } else {
      field.value += char;
    }
  }
  return fields;
}
