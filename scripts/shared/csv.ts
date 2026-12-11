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
        const keep = name === "source_id" || Number.isNaN(number);
        return [name, keep ? value : number];
      }),
    ),
  );
}

/**
 * Rows of a table VizieR sends back as tab-separated text, keyed by column,
 * with numbers read as numbers and null for empty values. VizieR starts with
 * comments marked by #, and puts a line of units and a line of dashes
 * between the column names and the rows.
 */
export function parseVizierTsv(tsv: string): CsvRow[] {
  const [header, , , ...lines] = tsv
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "" && !line.startsWith("#"))
    .map((line) => line.split("\t").map((field) => field.trim()));
  if (!header) return [];
  return lines.map((line) =>
    Object.fromEntries(
      line.map((value, i) => {
        if (value === "") return [header[i], null];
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
