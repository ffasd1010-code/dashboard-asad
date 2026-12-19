#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PUBLISH_DIR = path.join(ROOT, 'll-control-panel-main');

const CLIENT_KEYS = [
  'FIREBASE_API_KEY',
  'FIREBASE_APP_ID',
  'FIREBASE_AUTH_DOMAIN',
  'FIREBASE_DATABASE_URL',
  'FIREBASE_MEASUREMENT_ID',
  'FIREBASE_MESSAGING_SENDER_ID',
  'FIREBASE_PANEL_EMAIL',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_STORAGE_BUCKET',
];

const REQUIRED_KEYS = [
  'FIREBASE_API_KEY',
  'FIREBASE_APP_ID',
  'FIREBASE_AUTH_DOMAIN',
  'FIREBASE_DATABASE_URL',
  'FIREBASE_MESSAGING_SENDER_ID',
  'FIREBASE_PANEL_EMAIL',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_STORAGE_BUCKET',
];

function loadDotEnv() {
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) return {};

  const values = {};
  for (const rawLine of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const separator = line.indexOf('=');
    if (separator === -1) continue;

    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

const fileEnv = loadDotEnv();
const read = (key) => process.env[key] || fileEnv[key] || '';

const config = Object.fromEntries(CLIENT_KEYS.map((key) => [key, read(key)]));

const missing = REQUIRED_KEYS.filter((key) => !config[key]);
if (missing.length > 0) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const envJs = `window.__APP_ENV__ = Object.freeze(${JSON.stringify(config, null, 2)});\n`;
const envJson = `${JSON.stringify(config, null, 2)}\n`;

for (const dir of [ROOT, PUBLISH_DIR]) {
  fs.writeFileSync(path.join(dir, 'env.js'), envJs);
  fs.writeFileSync(path.join(dir, 'env.json'), envJson);
}

const cacheControl = read('SITE_CACHE_CONTROL');
if (cacheControl) {
  const headers = [
    '/*',
    `  Cache-Control: ${cacheControl}`,
    '',
    '/_next/static/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    '/env.js',
    '  Cache-Control: no-store, no-cache, must-revalidate, max-age=0',
    '',
    '/env.json',
    '  Cache-Control: no-store, no-cache, must-revalidate, max-age=0',
    '',
  ].join('\n');

  for (const dir of [ROOT, PUBLISH_DIR]) {
    fs.writeFileSync(path.join(dir, '_headers'), headers);
  }
}

console.log(`Generated env.js, env.json${cacheControl ? ' and _headers' : ''}`);
