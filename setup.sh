#!/usr/bin/env node
'use strict';

/**
 * setup.sh — first-time environment bootstrap for Pdf-Tools-Pro (Next.js).
 *
 * Run with:  npm run setup
 *
 * Current stack (installation prerequisites):
 *   - Node.js 20+ and npm
 *   - MySQL / MariaDB (DATABASE_URL)
 *   - Redis (rate limiting + BullMQ premium job queue)
 *   - Local filesystem storage for uploads. MinIO was REMOVED — files live
 *     under UPLOAD_DIR (default public/uploads) and are served statically at
 *     UPLOAD_BASE_URL (default /uploads).
 *   - Better Auth (BETTER_AUTH_SECRET) for authentication.
 *   - Optional: SonicPesa payments, Groq/Gemini AI.
 *
 * Modes:
 *   - Default (non-interactive / fully automated):
 *       Resolves every value WITHOUT prompting. Precedence for each key:
 *         1. Process environment variable with the same name (highest priority)
 *         2. Existing value already in `.env`
 *         3. Default from `.env.example`
 *       This makes it safe to drive from CI / bare-metal installers, e.g.:
 *         DATABASE_URL=... SONICPESA_API_KEY=... GROQ_API_KEY=... \
 *           NEXT_PUBLIC_APP_URL=https://pdf-tools.example.com npm run setup
 *   - Interactive (opt-in): pass `--interactive` to be prompted for the
 *       REQUIRED vars, with the current/example value shown as the default.
 *
 * What it does:
 *   1. If `.env` is missing, copy `.env.example` -> `.env`.
 *      If `.env` already exists, keep it (no overwrite) but still validate
 *      and fill in missing optional defaults.
 *   2. Auto-generate BETTER_AUTH_SECRET (crypto.randomBytes(32).toString('base64url'))
 *      only when it is missing/empty — never overwrites an existing secret.
 *   3. Removes legacy MINIO_* keys (MinIO was removed in favour of local
 *      filesystem storage) so the bootstrapped `.env` stays current.
 *   4. Creates the uploads directory (UPLOAD_DIR, default public/uploads) so
 *      local file storage works out of the box.
 *   5. Resolves the REQUIRED vars (non-interactive from env/.env/.env.example,
 *      or interactively when `--interactive` is passed):
 *        - DATABASE_URL
 *        - SONICPESA_API_KEY
 *        - SONICPESA_WEBHOOK_SECRET
 *        - GROQ_API_KEY  (Gemini is an optional fallback)
 *        - NEXT_PUBLIC_APP_URL  (applied to APP_URL and BETTER_AUTH_URL)
 *   6. Ensures every other var from `.env.example` exists in `.env` with its
 *      working default (OPTIONAL vars are never prompted).
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');

const cwd = process.cwd();
const ENV_PATH = path.join(cwd, '.env');
const EXAMPLE_PATH = path.join(cwd, '.env.example');

// REQUIRED keys we resolve (NEXT_PUBLIC_APP_URL is handled specially below).
const REQUIRED_KEYS = [
  'DATABASE_URL',
  'SONICPESA_API_KEY',
  'SONICPESA_WEBHOOK_SECRET',
  'GROQ_API_KEY',
];
const APP_URL_PROMPT_KEY = 'NEXT_PUBLIC_APP_URL';

/** Parse a simple .env into a key -> value map.
 *  Comments/blank lines ignored, quotes stripped, inline trailing comments
 *  (after a closing quote) removed so empty quoted values parse as empty. */
function parseEnv(content) {
  const map = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    // Strip an inline trailing comment that follows a quoted value.
    const quoted = value.match(/^("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')(?:\s*#.*)?$/);
    if (quoted) {
      value = quoted[1];
    } else if (/\s#/.test(value)) {
      value = value.replace(/\s+#.*$/, '');
    }
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    map[key] = value;
  }
  return map;
}

/** Quote a value only when it contains shell/ini-special characters. */
function quoteIfNeeded(v) {
  if (v === '') return '""';
  if (/[\s"'$#&|<>()*?{}[\];\\]/.test(v) || v.startsWith('#')) {
    return `"${v.replace(/"/g, '\\"')}"`;
  }
  return v;
}

/** Write the env map back, preserving comments/formatting for unchanged lines. */
function writeEnv(origRaw, origMap, newMap) {
  const changed = new Set();
  for (const [k, v] of Object.entries(newMap)) {
    if (origMap[k] !== v) changed.add(k);
  }

  const out = [];
  for (const line of origRaw.split('\n')) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    if (m && changed.has(m[1])) {
      out.push(`${m[1]}=${quoteIfNeeded(newMap[m[1]])}`);
    } else {
      out.push(line);
    }
  }
  // Append keys that were not present in the original file at all.
  for (const [k, v] of Object.entries(newMap)) {
    if (!(k in origMap)) out.push(`${k}=${quoteIfNeeded(v)}`);
  }

  fs.writeFileSync(ENV_PATH, out.join('\n').replace(/\n+$/, '') + '\n');
}

/** In automated mode, resolve a key's value: env var > existing .env > example default. */
function resolveAuto(key, existing, exampleDefaults) {
  const fromEnv = process.env[key];
  if (fromEnv !== undefined && fromEnv !== '') return fromEnv;
  if (existing[key] !== undefined && existing[key] !== '') return existing[key];
  const fromExample = exampleDefaults[key];
  if (fromExample !== undefined && fromExample !== '') return fromExample;
  return '';
}

async function main() {
  if (!fs.existsSync(EXAMPLE_PATH)) {
    throw new Error(`Missing ${path.relative(cwd, EXAMPLE_PATH)} — cannot bootstrap.`);
  }

  const interactive = process.argv.slice(2).includes('--interactive');

  if (!fs.existsSync(ENV_PATH)) {
    fs.copyFileSync(EXAMPLE_PATH, ENV_PATH);
    console.log('Created .env from .env.example');
  } else {
    console.log('.env already exists — keeping it. Will validate and fill missing defaults.\n');
  }

  const exampleDefaults = parseEnv(fs.readFileSync(EXAMPLE_PATH, 'utf8'));
  const origRaw = fs.readFileSync(ENV_PATH, 'utf8');
  const env = parseEnv(origRaw);

  // 2. Auto-generate BETTER_AUTH_SECRET when missing.
  if (!env.BETTER_AUTH_SECRET) {
    env.BETTER_AUTH_SECRET = crypto.randomBytes(32).toString('base64url');
    console.log('Generated BETTER_AUTH_SECRET.\n');
  }

  // 3. Drop legacy MINIO_* keys — MinIO was removed; storage is now local FS.
  let origRawClean = origRaw;
  {
    const legacy = Object.keys(env).filter((k) => k.startsWith('MINIO_'));
    if (legacy.length) {
      for (const k of legacy) delete env[k];
      origRawClean = origRaw
        .split('\n')
        .filter((l) => !/^\s*MINIO_/i.test(l))
        .join('\n');
      console.log(`Removed legacy MINIO_* keys: ${legacy.join(', ')}`);
    }
  }

  // 4. Ensure the uploads directory exists for local filesystem storage.
  const uploadDir = env.UPLOAD_DIR || exampleDefaults.UPLOAD_DIR || 'public/uploads';
  fs.mkdirSync(path.resolve(cwd, uploadDir), { recursive: true });
  console.log(`Ensured upload directory: ${uploadDir}\n`);

  let ask;
  let lineInterface = null;
  if (interactive) {
    // Robust line reader: works for both interactive (TTY) and piped stdin.
    lineInterface = readline.createInterface({
      input: process.stdin,
      crlfDelay: Infinity,
    });
    const lineIterator = lineInterface[Symbol.asyncIterator]();
    ask = async (question, def) => {
      const hint = def && def !== '' ? ` (default: ${def})` : '';
      process.stdout.write(`${question}${hint}: `);
      const { value, done } = await lineIterator.next();
      const ans = done || value === undefined ? '' : String(value).trim();
      return ans !== '' ? ans : def || '';
    };
    console.log('--- REQUIRED values (interactive) ---');
  } else {
    console.log('--- REQUIRED values (automated from env / .env / .env.example) ---');
    ask = async (_question, def) => def || '';
  }

  for (const key of REQUIRED_KEYS) {
    const def = interactive
      ? (env[key] || exampleDefaults[key] || '')
      : resolveAuto(key, env, exampleDefaults);
    if (interactive) {
      env[key] = await ask(`Enter ${key}`, def);
    } else {
      env[key] = def;
      console.log(`  ${key.padEnd(22)} : ${env[key] ? 'set' : 'EMPTY — edit .env later'}`);
    }
  }

  // NEXT_PUBLIC_APP_URL -> also drives APP_URL and BETTER_AUTH_URL.
  const appDef = interactive
    ? (env[APP_URL_PROMPT_KEY] || exampleDefaults[APP_URL_PROMPT_KEY] || '')
    : resolveAuto(APP_URL_PROMPT_KEY, env, exampleDefaults);
  let appUrl;
  if (interactive) {
    appUrl = await ask(
      `Enter ${APP_URL_PROMPT_KEY} (also sets APP_URL and BETTER_AUTH_URL)`,
      appDef,
    );
  } else {
    appUrl = appDef;
    console.log(
      `  ${APP_URL_PROMPT_KEY.padEnd(22)} : ${appUrl || 'EMPTY — edit .env later'}`,
    );
  }
  env[APP_URL_PROMPT_KEY] = appUrl;
  env['APP_URL'] = appUrl;
  env['BETTER_AUTH_URL'] = appUrl;

  console.log(
    '\nNote: GEMINI_API_KEY is OPTIONAL (Groq is primary; Gemini is the fallback). ' +
      'It is already present in .env with a default — no need to enter it here.',
  );

  if (lineInterface) lineInterface.close();

  // 4. Ensure every remaining example var exists with its default (OPTIONAL vars).
  for (const [k, v] of Object.entries(exampleDefaults)) {
    if (env[k] === undefined) env[k] = v;
  }

  writeEnv(origRawClean, parseEnv(origRawClean), env);

  // Validation summary.
  const emptyRequired = [];
  for (const k of REQUIRED_KEYS) if (!env[k]) emptyRequired.push(k);
  if (!env[APP_URL_PROMPT_KEY]) emptyRequired.push(APP_URL_PROMPT_KEY);

  console.log('\n=== Setup summary ===');
  console.log(`BETTER_AUTH_SECRET : ${env.BETTER_AUTH_SECRET ? 'set' : 'MISSING'}`);
  console.log(
    `App URLs (NEXT_PUBLIC_APP_URL / APP_URL / BETTER_AUTH_URL): ${
      appUrl || '(empty)'
    }`,
  );
  for (const k of REQUIRED_KEYS) {
    console.log(`  ${k.padEnd(22)} : ${env[k] ? 'set' : 'EMPTY — please edit .env'}`);
  }
  console.log('OPTIONAL vars: ensured present with defaults from .env.example.');
  if (emptyRequired.length) {
    console.log(`\nWARNING: still empty -> ${emptyRequired.join(', ')}`);
  }
  console.log('\nDone. Review .env, then run:  npm run db:push && npm run dev');
}

main().catch((err) => {
  console.error(err && err.message ? err.message : err);
  process.exit(1);
});
