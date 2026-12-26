import { MAX_QUANTITY } from '@shared/collection.ts';

export interface BackupRow {
  id: string;
  quantity: number;
  added: string;
  country: string;
  year: number;
  title: string;
  hasOwnPhoto: boolean;
}

export interface ImportedRow {
  qty: number;
  added: string;
}

const COLUMNS = ['oznaka', 'kosov', 'dodano', 'država', 'leto', 'kovanec', 'moja slika'];
const BYTE_ORDER_MARK = '\ufeff';

const toCell = (value: string | number) => {
  const text = String(value);
  return /[;"\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

/** Podpičje in oznaka UTF-8, da slovenski Excel datoteko odpre pravilno. */
export function toCsv(rows: BackupRow[]): string {
  const lines = rows.map((row) => [
    row.id,
    row.quantity,
    row.added,
    row.country,
    row.year,
    row.title,
    row.hasOwnPhoto ? 'da' : 'ne',
  ]);
  const text = [COLUMNS, ...lines].map((cells) => cells.map(toCell).join(';')).join('\r\n');
  return `${BYTE_ORDER_MARK}${text}\r\n`;
}

/** Excel lahko shrani tudi z vejico ali tabulatorjem. */
function findSeparator(text: string) {
  const [header] = text.split(/\r?\n/, 1);
  const count = (separator: string) => header.split(separator).length;
  return [';', ',', '\t'].reduce((best, next) => (count(next) > count(best) ? next : best));
}

function parseCells(text: string): string[][] {
  const separator = findSeparator(text);
  let row: string[] = [];
  const rows = [row];
  let value = '';
  let quoted = false;
  const endCell = () => {
    row.push(value);
    value = '';
  };
  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    if (quoted) {
      if (character !== '"') value += character;
      else if (text[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = false;
    } else if (character === '"') quoted = true;
    else if (character === separator) endCell();
    else if (character === '\n') {
      endCell();
      rows.push((row = []));
    } else if (character !== '\r') value += character;
  }
  endCell();
  return rows;
}

/** Excel datum 2026-12-25 rad spremeni v 25. 12. 2026. */
function toIsoDate(text: string) {
  const parts = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/.exec(text);
  if (!parts) return text;
  const [, day, month, year] = parts;
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

/** Vrstice po oznaki kovanca. Kovancev z 0 kosi ni v zbirki, zato jih izpusti. */
export function fromCsv(text: string): Map<string, ImportedRow> {
  const [header, ...lines] = parseCells(text.replace(BYTE_ORDER_MARK, ''));
  const names = header.map((name) => name.trim().toLowerCase());
  const [idColumn, quantityColumn, addedColumn] = COLUMNS.map((name) => names.indexOf(name));
  if (idColumn < 0) throw new Error('V tabeli manjka stolpec »oznaka«.');

  const rows = new Map<string, ImportedRow>();
  for (const cells of lines) {
    const read = (column: number) => (column < 0 ? '' : (cells.at(column)?.trim() ?? ''));
    const id = read(idColumn).toUpperCase();
    const quantity = Number(read(quantityColumn) || 1);
    if (!id || !Number.isInteger(quantity) || quantity < 1) continue;
    rows.set(id, {
      qty: Math.min(quantity, MAX_QUANTITY),
      added: toIsoDate(read(addedColumn)),
    });
  }
  return rows;
}
