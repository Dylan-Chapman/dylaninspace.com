/** Reading the CSV that the archives send back. */

export type CsvRow = Record<string, string | number | null>;

interface Field {
  value: string;
  quoted: boolean;
}

/**
 * Rows of a CSV, as objects keyed by column, with null for empty values.
 * Numbers are read as numbers, except Gaia's star numbers, which are too long
 * to keep exactly, and anything in quotes, such as a star's name in SIMBAD;
 * words, such as the kinds of variable star, stay as they are.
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
