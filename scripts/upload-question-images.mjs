import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const ROOT = process.cwd();
const ENV_PATH = path.join(ROOT, '.env');
const ASSETS_DIR = path.join(ROOT, 'assets', 'question-images');
const BUCKET = 'question-images';

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  const result = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, '');
    result[key] = value;
  }
  return result;
}

const env = { ...loadEnv(ENV_PATH), ...process.env };
const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Xato: .env faylida VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY topilmadi.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const MIME_MAP = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

async function main() {
  if (!fs.existsSync(ASSETS_DIR)) {
    console.error(`Xato: ${ASSETS_DIR} papkasi topilmadi.`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(ASSETS_DIR)
    .filter((f) => Object.prototype.hasOwnProperty.call(MIME_MAP, path.extname(f).toLowerCase()))
    .sort();

  if (files.length === 0) {
    console.log('Yuklash uchun rasm fayli topilmadi.');
    return;
  }

  let uploaded = 0;
  let failed = 0;

  for (const filename of files) {
    const fullPath = path.join(ASSETS_DIR, filename);
    const ext = path.extname(filename).toLowerCase();
    const contentType = MIME_MAP[ext];
    const fileBuffer = fs.readFileSync(fullPath);

    const { error } = await supabase.storage.from(BUCKET).upload(filename, fileBuffer, {
      contentType,
      upsert: true,
      cacheControl: '3600',
    });

    if (error) {
      failed += 1;
      console.error(`[XATO] ${filename}: ${error.message}`);
    } else {
      uploaded += 1;
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(filename);
      console.log(`[OK] ${filename} -> ${data.publicUrl}`);
    }
  }

  console.log(`\nYakunlandi: ${uploaded} ta yuklandi, ${failed} ta xato.`);
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Kutilmagan xato:', err);
  process.exit(1);
});
