import { readSheet } from 'read-excel-file/browser';
import type { AdminCategory, AdminQuestion, BulkImportQuestionPayload } from '../types/admin';

export interface ParsedImportRow {
  rowNumber: number;
  status: 'valid' | 'duplicate' | 'error';
  errors: string[];
  questionPreview: string;
  categoryLabel: string;
  correctLabel: string;
  payload: BulkImportQuestionPayload | null;
}

export interface ParsedImportSummary {
  fileName: string;
  rows: ParsedImportRow[];
  validCount: number;
  duplicateCount: number;
  errorCount: number;
}

function normalizeQuestionText(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

function normalizeHeader(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

const HEADER_ALIASES: Record<string, string[]> = {
  question_text: ['question_text', 'question', 'savol', 'savol_matni', 'question_uz'],
  question_text_ru: ['question_text_ru', 'question_ru', 'savol_ru'],
  option_a: ['option_a', 'a', 'variant_a', 'javob_a'],
  option_b: ['option_b', 'b', 'variant_b', 'javob_b'],
  option_c: ['option_c', 'c', 'variant_c', 'javob_c'],
  option_d: ['option_d', 'd', 'variant_d', 'javob_d'],
  option_a_ru: ['option_a_ru', 'a_ru', 'variant_a_ru'],
  option_b_ru: ['option_b_ru', 'b_ru', 'variant_b_ru'],
  option_c_ru: ['option_c_ru', 'c_ru', 'variant_c_ru'],
  option_d_ru: ['option_d_ru', 'd_ru', 'variant_d_ru'],
  correct_option: ['correct_option', 'correct', 'answer', 'togri_javob', 'togri', 'javob'],
  explanation_text: ['explanation_text', 'explanation', 'izoh', 'qoida_izohi', 'explanation_uz'],
  explanation_text_ru: ['explanation_text_ru', 'explanation_ru', 'izoh_ru'],
  rule_reference: ['rule_reference', 'rule', 'qoida', 'qoida_manbasi', 'manba'],
  category: ['category_slug', 'category', 'kategoriya', 'topic_title', 'mavzu'],
  difficulty: ['difficulty', 'qiyinlik', 'daraja'],
  is_road_sign: ['is_road_sign', 'road_sign', 'yol_belgisi', 'belgi'],
  image_url: ['image_url', 'image', 'rasm', 'rasm_url'],
};

function findColumnIndex(headers: string[], key: keyof typeof HEADER_ALIASES): number {
  const aliases = HEADER_ALIASES[key];
  for (const alias of aliases) {
    const idx = headers.indexOf(alias);
    if (idx !== -1) return idx;
  }
  return -1;
}

function detectCsvDelimiter(text: string): ',' | ';' {
  const firstLine = text.split(/\r?\n/)[0] ?? '';
  let commas = 0;
  let semicolons = 0;
  let inQuotes = false;
  for (let i = 0; i < firstLine.length; i += 1) {
    const ch = firstLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ',') commas += 1;
      if (ch === ';') semicolons += 1;
    }
  }
  return semicolons > commas ? ';' : ',';
}

function parseCsvText(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const delimiter = detectCsvDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim().length > 0));
}

function parseBooleanCell(raw: string): boolean {
  const v = raw.trim().toLowerCase();
  return v === 'true' || v === '1' || v === 'ha' || v === 'yes' || v === 'да';
}

function parseDifficultyCell(raw: string): 'easy' | 'medium' | 'hard' {
  const v = raw.trim().toLowerCase();
  if (v === 'easy' || v === 'oson') return 'easy';
  if (v === 'hard' || v === 'qiyin') return 'hard';
  return 'medium';
}

export async function parseQuestionImportFile(
  file: File,
  existingQuestions: AdminQuestion[],
  categories: AdminCategory[]
): Promise<ParsedImportSummary> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  let rawRows: string[][];

  if (ext === 'xlsx') {
    const excelRows = await readSheet(file);
    rawRows = excelRows
      .map((r) => r.map((cell) => (cell === null || cell === undefined ? '' : String(cell))))
      .filter((r) => r.some((cell) => cell.trim().length > 0));
  } else if (ext === 'csv' || ext === 'txt') {
    const text = await file.text();
    rawRows = parseCsvText(text);
  } else {
    throw new Error("Faqat `.xlsx` yoki `.csv` fayllarni yuklash mumkin.");
  }

  if (rawRows.length < 2) {
    throw new Error("Faylda sarlavha qatori va kamida bitta savol qatori bo'lishi kerak.");
  }

  const headers = rawRows[0].map(normalizeHeader);
  const idxMap = {
    question_text: findColumnIndex(headers, 'question_text'),
    question_text_ru: findColumnIndex(headers, 'question_text_ru'),
    option_a: findColumnIndex(headers, 'option_a'),
    option_b: findColumnIndex(headers, 'option_b'),
    option_c: findColumnIndex(headers, 'option_c'),
    option_d: findColumnIndex(headers, 'option_d'),
    option_a_ru: findColumnIndex(headers, 'option_a_ru'),
    option_b_ru: findColumnIndex(headers, 'option_b_ru'),
    option_c_ru: findColumnIndex(headers, 'option_c_ru'),
    option_d_ru: findColumnIndex(headers, 'option_d_ru'),
    correct_option: findColumnIndex(headers, 'correct_option'),
    explanation_text: findColumnIndex(headers, 'explanation_text'),
    explanation_text_ru: findColumnIndex(headers, 'explanation_text_ru'),
    rule_reference: findColumnIndex(headers, 'rule_reference'),
    category: findColumnIndex(headers, 'category'),
    difficulty: findColumnIndex(headers, 'difficulty'),
    is_road_sign: findColumnIndex(headers, 'is_road_sign'),
    image_url: findColumnIndex(headers, 'image_url'),
  };

  if (idxMap.question_text === -1 || idxMap.option_a === -1 || idxMap.option_b === -1) {
    throw new Error(
      "Majburiy ustunlar topilmadi. Kamida `question_text`, `option_a`, `option_b`, `correct_option`, `explanation_text` ustunlari bo'lishi kerak. Namunaviy shablonni yuklab oling."
    );
  }

  const existingSet = new Set(
    existingQuestions.map((q) => normalizeQuestionText(q.question_text))
  );
  const seenInFile = new Set<string>();

  const cell = (row: string[], idx: number): string =>
    idx >= 0 && idx < row.length ? (row[idx] ?? '').trim() : '';

  const parsedRows: ParsedImportRow[] = [];

  for (let i = 1; i < rawRows.length; i += 1) {
    const r = rawRows[i];
    const rowNumber = i + 1;
    const errors: string[] = [];

    const questionText = cell(r, idxMap.question_text);
    const questionTextRu = cell(r, idxMap.question_text_ru) || null;
    const explanationText = cell(r, idxMap.explanation_text);
    const explanationTextRu = cell(r, idxMap.explanation_text_ru) || null;
    const ruleReference = cell(r, idxMap.rule_reference) || "O'zbekiston YHQ";
    const categoryRaw = cell(r, idxMap.category);
    const difficulty = parseDifficultyCell(cell(r, idxMap.difficulty));
    const isRoadSignCell = parseBooleanCell(cell(r, idxMap.is_road_sign));
    const imageUrl = cell(r, idxMap.image_url) || null;

    const correctRaw = cell(r, idxMap.correct_option).toUpperCase();
    const rawOptions: {
      option_label: 'A' | 'B' | 'C' | 'D';
      option_text: string;
      option_text_ru: string | null;
      is_correct: boolean;
    }[] = [
      {
        option_label: 'A',
        option_text: cell(r, idxMap.option_a),
        option_text_ru: cell(r, idxMap.option_a_ru) || null,
        is_correct: correctRaw === 'A',
      },
      {
        option_label: 'B',
        option_text: cell(r, idxMap.option_b),
        option_text_ru: cell(r, idxMap.option_b_ru) || null,
        is_correct: correctRaw === 'B',
      },
      {
        option_label: 'C',
        option_text: cell(r, idxMap.option_c),
        option_text_ru: cell(r, idxMap.option_c_ru) || null,
        is_correct: correctRaw === 'C',
      },
      {
        option_label: 'D',
        option_text: cell(r, idxMap.option_d),
        option_text_ru: cell(r, idxMap.option_d_ru) || null,
        is_correct: correctRaw === 'D',
      },
    ];

    const filledOptions = rawOptions.filter((o) => o.option_text.length > 0);

    if (questionText.length < 5) {
      errors.push("Savol matni bo'sh yoki 5 belgidan qisqa");
    }
    if (explanationText.length < 5) {
      errors.push("YHQ izohi bo'sh yoki 5 belgidan qisqa");
    }
    if (filledOptions.length < 2) {
      errors.push("Kamida 2 ta javob varianti bo'lishi kerak");
    }
    if (!['A', 'B', 'C', 'D'].includes(correctRaw)) {
      errors.push("To'g'ri javob ustuni A, B, C yoki D bo'lishi kerak");
    } else if (!filledOptions.some((o) => o.option_label === correctRaw)) {
      errors.push(`To'g'ri javob (${correctRaw}) varianti bo'sh`);
    }

    const matchedCategory = categories.find(
      (c) =>
        c.slug.toLowerCase() === categoryRaw.toLowerCase() ||
        c.title.toLowerCase() === categoryRaw.toLowerCase()
    );

    const normText = normalizeQuestionText(questionText);
    let isDuplicate = false;
    if (normText.length >= 5) {
      if (existingSet.has(normText)) {
        isDuplicate = true;
        errors.push("Bu savol bazada allaqachon mavjud");
      } else if (seenInFile.has(normText)) {
        isDuplicate = true;
        errors.push("Bu savol fayl ichida takrorlangan");
      } else if (errors.length === 0) {
        seenInFile.add(normText);
      }
    }

    const status: 'valid' | 'duplicate' | 'error' =
      errors.length === 0 ? 'valid' : isDuplicate && errors.length === 1 ? 'duplicate' : 'error';

    parsedRows.push({
      rowNumber,
      status,
      errors,
      questionPreview: questionText || '(Savol matni kiritilmagan)',
      categoryLabel: matchedCategory?.title || categoryRaw || 'Umumiy YHQ',
      correctLabel: correctRaw || '—',
      payload:
        status === 'valid'
          ? {
              category_id: matchedCategory?.id ?? null,
              category_slug: matchedCategory?.slug ?? (categoryRaw || null),
              topic_title: matchedCategory?.title ?? (categoryRaw || 'Umumiy YHQ'),
              question_text: questionText,
              question_text_ru: questionTextRu,
              explanation_text: explanationText,
              explanation_text_ru: explanationTextRu,
              rule_reference: ruleReference,
              image_url: imageUrl,
              is_road_sign: matchedCategory?.kind === 'road_sign' ? true : isRoadSignCell,
              difficulty,
              options: filledOptions,
            }
          : null,
    });
  }

  return {
    fileName: file.name,
    rows: parsedRows,
    validCount: parsedRows.filter((r) => r.status === 'valid').length,
    duplicateCount: parsedRows.filter((r) => r.status === 'duplicate').length,
    errorCount: parsedRows.filter((r) => r.status === 'error').length,
  };
}

export function buildSampleCsvContent(): string {
  const headers = [
    'category_slug',
    'difficulty',
    'is_road_sign',
    'question_text',
    'option_a',
    'option_b',
    'option_c',
    'option_d',
    'correct_option',
    'explanation_text',
    'rule_reference',
    'image_url',
    'question_text_ru',
    'explanation_text_ru',
  ];

  const rows = [
    [
      'tezlik',
      'easy',
      'false',
      'Maktab va maktabgacha ta\'lim tashkilotlari oldidagi yo\'l qismlarida ruxsat etilgan eng yuqori tezlik qancha?',
      '20 km/soat',
      '30 km/soat',
      '40 km/soat',
      '50 km/soat',
      'B',
      'O\'zbekiston YHQga ko\'ra, maktab va bolalar bog\'chalari oldidagi 300 metrgacha masofada eng yuqori tezlik 30 km/soat bilan cheklangan.',
      'O\'zbekiston YHQ, harakatlanish tezligi bo\'limi',
      '',
      'Какова максимально допустимая скорость возле школ и детских садов?',
      'Согласно ПДД Узбекистана, возле школ и детских садов скорость ограничена 30 км/ч.',
    ],
    [
      'toxtash',
      'medium',
      'false',
      'Jamoat transporti bekatlaridan kamida necha metr masofada boshqa transport vositalarining to\'xtashi taqiqlanadi?',
      '5 metr',
      '10 metr',
      '15 metr',
      '20 metr',
      'C',
      'Yo\'nalishli transport vositalari to\'xtash maydonchalaridan 15 metrdan kam masofada to\'xtash taqiqlanadi (yo\'lovchi tushirish/chiqarishda xalaqit bermaslik holatlari mustasno).',
      'O\'zbekiston YHQ, to\'xtash va to\'xtab turish qoidalari',
      '',
      '',
      '',
    ],
  ];

  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  return '\uFEFF' + [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\r\n');
}
