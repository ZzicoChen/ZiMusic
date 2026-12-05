import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const modsDir = path.join(root, 'mods');
const outDir = path.join(root, 'downloads');
const previewDir = path.join(root, 'previews');
fs.rmSync(outDir, { recursive: true, force: true });
fs.rmSync(previewDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(previewDir, { recursive: true });

const previous = JSON.parse(fs.readFileSync(path.join(root, 'catalog.old.json'), 'utf8'));
const prevById = new Map((previous.mods || []).map(m => [m.id, m]));
const mods = [];

for (const name of fs.readdirSync(modsDir).sort()) {
  const dir = path.join(modsDir, name);
  if (!fs.statSync(dir).isDirectory()) continue;
  if (!fs.existsSync(path.join(dir, 'mod.json'))) continue;
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'mod.json'), 'utf8'));
  const id = manifest.id || name;
  const version = String(manifest.version || '0.0.0');
  const zipName = id + '-' + version + '.zip';
  execFileSync('zip', ['-r', '-q', '-X', path.join(outDir, zipName), name], { cwd: modsDir });
  const bytes = fs.readFileSync(path.join(outDir, zipName));
  const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
  let preview = null;
  const previewName = manifest.preview || 'preview.jpg';
  const previewSrc = path.join(dir, previewName);
  if (fs.existsSync(previewSrc)) {
    const ext = path.extname(previewName) || '.jpg';
    const previewTarget = id + '-' + version + ext;
    fs.copyFileSync(previewSrc, path.join(previewDir, previewTarget));
    preview = { url: '/previews/' + previewTarget, width: 1280, height: 720 };
  }
  const old = prevById.get(id) || {};
  mods.push({
    id,
    name: manifest.name || id,
    version,
    author: manifest.author || '',
    description: manifest.description || '',
    origin: old.origin || 'official',
    channel: old.channel || 'release',
    path: 'mods/' + name,
    digest: old.digest || '',
    keyId: old.keyId || null,
    signedAt: old.signedAt || null,
    owners: [],
    kind: old.kind || 'standard',
    category: old.category || 'other',
    tags: old.tags || [],
    addedAt: old.addedAt || null,
    updatedAt: old.updatedAt || null,
    repository: null,
    bugs: null,
    license: null,
    readme: null,
    keyLabel: old.keyLabel || null,
    permissions: old.permissions || [],
    experimental: manifest.experimental || old.experimental || [],
    embedOrigins: [],
    depends: old.depends || [],
    folia: typeof manifest.folia === 'number' ? manifest.folia : null,
    hasMain: fs.existsSync(path.join(dir, manifest.main || 'main.mjs')),
    hasClient: fs.existsSync(path.join(dir, manifest.client || 'client.mjs')),
    download: { url: '/downloads/' + zipName, fileName: zipName, size: bytes.length, sha256 },
    ...(preview ? { preview } : {}),
  });
  console.log('packed', id, version, bytes.length);
}

const catalog = { ...previous, repository: 'ZzicoChen/ZiMusic', mods };
fs.writeFileSync(path.join(root, 'catalog.json'), JSON.stringify(catalog, null, 2));
console.log('catalog mods:', mods.length);
