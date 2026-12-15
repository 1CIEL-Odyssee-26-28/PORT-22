#!/usr/bin/env node
/**
 * Synchronise le fichier de secours hors ligne (data/game-data.js)
 * depuis la source unique (data/game-data.json).
 *
 *   node tools/sync-data.mjs          -> régénère data/game-data.js
 *   node tools/sync-data.mjs --check  -> vérifie sans écrire (code 1 si désynchronisé)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const jsonPath = path.join(root, 'data', 'game-data.json');
const jsPath = path.join(root, 'data', 'game-data.js');
const checkOnly = process.argv.includes('--check');

let data;
try {
  data = JSON.parse(readFileSync(jsonPath, 'utf8'));
} catch (error) {
  console.error('Impossible de lire data/game-data.json : ' + error.message);
  process.exit(2);
}

const banner =
  '/*\n' +
  ' * FICHIER GÉNÉRÉ — ne pas modifier à la main.\n' +
  ' * Source : data/game-data.json\n' +
  ' * Commande : node tools/sync-data.mjs\n' +
  ' * Rôle : secours hors ligne quand index.html est ouvert avec file://\n' +
  ' */\n';

const output = banner + 'window.PORT22_DATA = ' + JSON.stringify(data, null, 2) + ';\n';

if (checkOnly) {
  let current = '';
  try {
    current = readFileSync(jsPath, 'utf8');
  } catch {
    // Fichier absent : désynchronisé.
  }
  if (current !== output) {
    console.error('data/game-data.js n’est pas à jour. Lance : node tools/sync-data.mjs');
    process.exit(1);
  }
  console.log('OK : data/game-data.js est synchronisé avec data/game-data.json.');
  process.exit(0);
}

writeFileSync(jsPath, output, 'utf8');
console.log('data/game-data.js synchronisé depuis data/game-data.json.');
