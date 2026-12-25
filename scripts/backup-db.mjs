// Supabase ma'lumotlar bazasining zaxira nusxasi (JSON eksport)
// Ishlatish:  node scripts/backup-db.mjs
// Talab: .env faylida VITE_SUPABASE_URL va SUPABASE_SERVICE_ROLE_KEY (faqat lokal, hech qachon git'ga qo'shilmaydi)
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const ROOT = process.cwd();
const ENV_PATH = path.join(ROOT, '.env');
const BACKUP_ROOT = path.join(ROOT, 'backups');

const TABLES = [
  'categories',
  'questions',
  'question_options',
  'exam_settings',
  'profiles',
  'test_attempts',
  'attempt_answers',
  'saved_questions',
  'question_reports',
  'feedback',
];

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const result = {};
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    result[trimmed.slice(0, eq).trim()] = trimmed
      .slice(eq + 1)
      .trim()
      .replace(/^['"]|['"]$/g, '');
  }
  return result;
}

const env = { ...loadEnv(ENV_PATH), ...process.env };
const url = env.VITE_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "Xato: .env faylida VITE_SUPABASE_URL va SUPABASE_SERVICE_ROLE_KEY bo'lishi kerak.\n" +
      'Service role kalitini Supabase Dashboard -> Project Settings -> API bo\'limidan oling.'
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

async function fetchAll(table) {
  const pageSize = 1000;
  const rows = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .range(from, from + pageSize - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < pageSize) break;
  }
  return rows;
}

async function main() {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const dir = path.join(BACKUP_ROOT, stamp);
  fs.mkdirSync(dir, { recursive: true });

  let failed = 0;
  for (const table of TABLES) {
    try {
      const rows = await fetchAll(table);
      fs.writeFileSync(path.join(dir, `${table}.json`), JSON.stringify(rows, null, 2));
      console.log(`[OK] ${table}: ${rows.length} ta yozuv`);
    } catch (err) {
      failed += 1;
      console.error(`[XATO] ${err.message}`);
    }
  }

  console.log(`\nZaxira nusxa: ${dir}`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Kutilmagan xato:', err);
  process.exit(1);
});
