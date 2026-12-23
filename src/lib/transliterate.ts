export type ScriptMode = 'uz_lat' | 'uz_kir';

const APOSTROPHES = new Set(["'", '’', '‘', 'ʻ', 'ʼ', '`']);
const LATIN_VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
const CYRILLIC_VOWELS = new Set(['а', 'е', 'ё', 'и', 'о', 'у', 'э', 'ю', 'я', 'ў']);

// Rasmiy yo'l belgilari yoki texnik tokenlar (kirillga o'girilmaydi)
const PRESERVE_TOKENS = new Set(['STOP', 'Supabase', 'ID', 'URL', 'SVG', 'PNG', 'CSV', 'YHQ-ID']);

const SINGLE_LATIN_TO_CYRILLIC: Record<string, string> = {
  a: 'а',
  b: 'б',
  d: 'д',
  f: 'ф',
  g: 'г',
  h: 'ҳ',
  i: 'и',
  j: 'ж',
  k: 'к',
  l: 'л',
  m: 'м',
  n: 'н',
  o: 'о',
  p: 'п',
  q: 'қ',
  r: 'р',
  s: 'с',
  t: 'т',
  u: 'у',
  v: 'в',
  x: 'х',
  y: 'й',
  z: 'з',
};

const SINGLE_CYRILLIC_TO_LATIN: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  ғ: "g'",
  д: 'd',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  қ: 'q',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  ў: "o'",
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'x',
  ҳ: 'h',
  э: 'e',
};

function isLatinLetter(ch: string | undefined): boolean {
  if (!ch) return false;
  return /^[A-Za-z]$/.test(ch);
}

function isUpperLatin(ch: string | undefined): boolean {
  if (!ch) return false;
  return /^[A-Z]$/.test(ch);
}

function isCyrillicLetter(ch: string | undefined): boolean {
  if (!ch) return false;
  return /^[А-Яа-яЁёЎўҚқҒғҲҳ]$/.test(ch);
}

function isUpperCyrillic(ch: string | undefined): boolean {
  if (!ch) return false;
  return /^[А-ЯЁЎҚҒҲ]$/.test(ch);
}

function isApostrophe(ch: string | undefined): boolean {
  return Boolean(ch && APOSTROPHES.has(ch));
}

function matchCasing(cyr: string, firstChar: string, secondChar?: string): string {
  const firstUpper = isUpperLatin(firstChar);
  const secondUpper = isUpperLatin(secondChar);
  if (!firstUpper) return cyr.toLowerCase();
  if (cyr.length === 1) return cyr.toUpperCase();
  if (secondUpper) return cyr.toUpperCase();
  return cyr[0].toUpperCase() + cyr.slice(1).toLowerCase();
}

function transliterateLatinWord(word: string): string {
  if (PRESERVE_TOKENS.has(word)) return word;

  let out = '';
  let i = 0;

  while (i < word.length) {
    const c0 = word[i];
    const c1 = word[i + 1];
    const c2 = word[i + 2];
    const l0 = c0.toLowerCase();
    const l1 = c1?.toLowerCase();
    const l2 = c2?.toLowerCase();
    const prev = i > 0 ? word[i - 1] : undefined;
    const prevLower = prev?.toLowerCase();

    // 3 harfli maxsus birikmalar: yo' -> йў, s'h -> сҳ
    if (l0 === 'y' && l1 === 'o' && isApostrophe(c2)) {
      const firstUpper = isUpperLatin(c0);
      const secondUpper = isUpperLatin(c1);
      if (firstUpper && secondUpper) out += 'ЙЎ';
      else if (firstUpper) out += 'Йў';
      else out += 'йў';
      i += 3;
      continue;
    }

    if (l0 === 's' && isApostrophe(c1) && l2 === 'h') {
      out += isUpperLatin(c0) ? 'С' : 'с';
      out += isUpperLatin(c2) ? 'Ҳ' : 'ҳ';
      i += 3;
      continue;
    }

    // 2 harfli birikmalar: o' -> ў, g' -> ғ
    if (l0 === 'o' && isApostrophe(c1)) {
      out += isUpperLatin(c0) ? 'Ў' : 'ў';
      i += 2;
      continue;
    }

    if (l0 === 'g' && isApostrophe(c1)) {
      out += isUpperLatin(c0) ? 'Ғ' : 'ғ';
      i += 2;
      continue;
    }

    // sh, ch
    if (l0 === 's' && l1 === 'h') {
      out += isUpperLatin(c0) ? 'Ш' : 'ш';
      i += 2;
      continue;
    }

    if (l0 === 'c' && l1 === 'h') {
      out += isUpperLatin(c0) ? 'Ч' : 'ч';
      i += 2;
      continue;
    }

    // ts + i -> ци (mototsikl, migratsiya, transliteratsiya), aks holda t + s (ketsa, o'tsa)
    if (l0 === 't' && l1 === 's' && l2 === 'i') {
      out += isUpperLatin(c0) ? 'Ц' : 'ц';
      i += 2;
      continue;
    }

    // ya, yo, yu, ye
    if (l0 === 'y' && l1 === 'a') {
      out += matchCasing('я', c0, c1);
      i += 2;
      continue;
    }

    if (l0 === 'y' && l1 === 'o') {
      out += matchCasing('ё', c0, c1);
      i += 2;
      continue;
    }

    if (l0 === 'y' && l1 === 'u') {
      out += matchCasing('ю', c0, c1);
      i += 2;
      continue;
    }

    if (l0 === 'y' && l1 === 'e') {
      out += matchCasing('е', c0, c1);
      i += 2;
      continue;
    }

    // e: so'z boshida yoki unli/tutuq belgisidan keyin -> э, undoshdan keyin -> е
    if (l0 === 'e') {
      const isWordStartOrAfterVowel =
        !prev ||
        !isLatinLetter(prev) ||
        LATIN_VOWELS.has(prevLower ?? '') ||
        isApostrophe(prev);
      const mapped = isWordStartOrAfterVowel ? 'э' : 'е';
      out += isUpperLatin(c0) ? mapped.toUpperCase() : mapped;
      i += 1;
      continue;
    }

    // Tutuq belgisi (so'z ichida harflar orasida bo'lsa -> ъ)
    if (isApostrophe(c0)) {
      if (isLatinLetter(prev) && isLatinLetter(c1)) {
        out += isUpperLatin(prev) && isUpperLatin(c1) ? 'Ъ' : 'ъ';
      } else {
        out += c0;
      }
      i += 1;
      continue;
    }

    // Yagona harflar
    const single = SINGLE_LATIN_TO_CYRILLIC[l0];
    if (single) {
      out += isUpperLatin(c0) ? single.toUpperCase() : single;
      i += 1;
      continue;
    }

    out += c0;
    i += 1;
  }

  return out;
}

/**
 * O'zbek lotin yozuvidagi matnni o'zbek kirill yozuviga avtomatik o'giradi.
 */
export function latinToCyrillic(text: string): string {
  if (!text) return text;
  // So'zlarni (ichki apostroflari bilan) ajratib, tinish belgilari va raqamlarni o'zgartirmay saqlaymiz
  return text.replace(/[A-Za-z]+(?:['’‘ʻʼ`][A-Za-z]*)*/g, (word) =>
    transliterateLatinWord(word)
  );
}

function formatLatinDigraph(
  digraph: string,
  isUpper: boolean,
  nextChar: string | undefined,
  prevChar: string | undefined
): string {
  if (!isUpper) return digraph;
  const allCaps = isUpperCyrillic(nextChar) || (!nextChar && isUpperCyrillic(prevChar));
  return allCaps ? digraph.toUpperCase() : digraph[0].toUpperCase() + digraph.slice(1);
}

/**
 * O'zbek kirill yozuvidagi matnni o'zbek lotin yozuviga avtomatik o'giradi.
 */
export function cyrillicToLatin(text: string): string {
  if (!text) return text;

  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const lower = ch.toLowerCase();
    const isUpper = isUpperCyrillic(ch);
    const prev = i > 0 ? text[i - 1] : undefined;
    const next = text[i + 1];
    const prevLower = prev?.toLowerCase();

    // с + ҳ -> s'h
    if (lower === 'с' && next?.toLowerCase() === 'ҳ') {
      out += isUpper ? "S'" : "s'";
      continue;
    }

    if (lower === 'ш') {
      out += formatLatinDigraph('sh', isUpper, next, prev);
      continue;
    }
    if (lower === 'ч') {
      out += formatLatinDigraph('ch', isUpper, next, prev);
      continue;
    }
    if (lower === 'я') {
      out += formatLatinDigraph('ya', isUpper, next, prev);
      continue;
    }
    if (lower === 'ё') {
      out += formatLatinDigraph('yo', isUpper, next, prev);
      continue;
    }
    if (lower === 'ю') {
      out += formatLatinDigraph('yu', isUpper, next, prev);
      continue;
    }
    if (lower === 'е') {
      const needsYe =
        !prev ||
        !isCyrillicLetter(prev) ||
        CYRILLIC_VOWELS.has(prevLower ?? '') ||
        prevLower === 'ъ' ||
        prevLower === 'ь';
      if (needsYe) {
        out += formatLatinDigraph('ye', isUpper, next, prev);
      } else {
        out += isUpper ? 'E' : 'e';
      }
      continue;
    }
    if (lower === 'ц') {
      const afterVowel = Boolean(prevLower && CYRILLIC_VOWELS.has(prevLower));
      if (afterVowel) {
        out += formatLatinDigraph('ts', isUpper, next, prev);
      } else {
        out += isUpper ? 'S' : 's';
      }
      continue;
    }
    if (lower === 'ъ') {
      out += "'";
      continue;
    }
    if (lower === 'ь') {
      continue;
    }

    const mapped = SINGLE_CYRILLIC_TO_LATIN[lower];
    if (mapped) {
      if (isUpper) {
        out += mapped[0].toUpperCase() + mapped.slice(1);
      } else {
        out += mapped;
      }
      continue;
    }

    out += ch;
  }

  return out;
}

export function formatByScript(text: string, script: ScriptMode): string {
  if (script === 'uz_lat') return text;
  return latinToCyrillic(text);
}
