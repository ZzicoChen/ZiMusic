// 一次性脚本：把仓库里的 downloads / previews / mods 收进 "Mod Market"（模组市场专用文件夹），
// 同步改 catalog.json 里的相对 URL，再核对上游 folia-major 的每个模组是否都已在这个文件夹里。
// 可重复执行（目标文件已存在时直接跳过）。跑完自删（连工作流一起）。
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const MARKET_DIR = 'Mod Market';
const UPSTREAM = 'https://codeload.github.com/chthollyphile/folia-major/tar.gz/refs/heads/main';

const log = (...args) => console.log('[market]', ...args);

/** 把一个旧目录整个搬进 Mod Market 下的 target 子目录，然后删掉空壳。 */
const moveInto = (from, target) => {
    if (!fs.existsSync(from)) {
        log(`${from} 不存在，跳过`);
        return;
    }
    const destination = target ? path.join(MARKET_DIR, target) : MARKET_DIR;
    fs.mkdirSync(destination, { recursive: true });
    for (const name of fs.readdirSync(from)) {
        const source = path.join(from, name);
        const targetPath = path.join(destination, name);
        if (fs.existsSync(targetPath)) {
            log(`${targetPath} 已存在，删除源 ${source}`);
            fs.rmSync(source, { recursive: true, force: true });
            continue;
        }
        fs.renameSync(source, targetPath);
    }
    const leftovers = fs.readdirSync(from);
    if (leftovers.length === 0) {
        fs.rmdirSync(from);
        log(`${from} → ${destination}`);
    }
};

fs.mkdirSync(MARKET_DIR, { recursive: true });
moveInto('downloads', '');
moveInto('previews', 'previews');
moveInto('mods', 'mods');

// catalog.json：相对路径指向新文件夹（URL 里空格写作 %20，仓库里的实际目录名保留空格）。
const catalogPath = 'catalog.json';
let catalogText = fs.readFileSync(catalogPath, 'utf8');
catalogText = catalogText
    .split('"/downloads/').join('"/Mod%20Market/')
    .split('"/previews/').join('"/Mod%20Market/previews/');
fs.writeFileSync(catalogPath, catalogText);

const catalog = JSON.parse(catalogText);
log(`catalog.json 模组条数：${(catalog.mods ?? []).length}`);
for (const mod of catalog.mods ?? []) {
    const download = decodeURIComponent(mod?.download?.url ?? '').replace(/^\/+/, '');
    const preview = decodeURIComponent(mod?.preview?.url ?? '').replace(/^\/+/, '');
    log(`  ${mod?.id} → ${download}`);
    if (!download) throw new Error(`模组 ${mod?.id} 没有下载地址`);
    if (!fs.existsSync(download)) throw new Error(`目录里找不到 ${download}`);
    if (preview && !fs.existsSync(preview)) log(`  注意：预览图缺失 ${preview}`);
}
log(`catalog.json：${(catalog.mods ?? []).length} 条模组的下载地址都指向 ${MARKET_DIR}/`);

// 上游每个模组（含 mod.json 的目录）都必须已经在这个文件夹里，缺了只提示不中断。
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'folia-major-'));
const tarball = path.join(work, 'upstream.tgz');
execFileSync('curl', ['-fsSL', UPSTREAM, '-o', tarball], { stdio: 'inherit' });
execFileSync('tar', ['-xzf', tarball, '-C', work], { stdio: 'inherit' });
const root = fs.readdirSync(work).find(name => name.startsWith('folia-major-'));
if (!root) throw new Error('解包后找不到 folia-major 目录');
const upstreamModsDir = path.join(work, root, 'mods');
const upstream = fs.readdirSync(upstreamModsDir)
    .filter(name => fs.existsSync(path.join(upstreamModsDir, name, 'mod.json')))
    .map(name => {
        const manifest = JSON.parse(fs.readFileSync(path.join(upstreamModsDir, name, 'mod.json'), 'utf8'));
        return { dir: name, id: manifest.id ?? name, version: manifest.version ?? '1.0.0' };
    });
log(`上游模组 ${upstream.length} 个：${upstream.map(mod => mod.id).join(', ')}`);

const packages = fs.readdirSync(MARKET_DIR).filter(name => name.endsWith('.zip'));
const missing = [];
for (const mod of upstream) {
    const exists = packages.some(name => name === `${mod.id}-${mod.version}.zip`);
    const source = path.join(MARKET_DIR, 'mods', mod.dir);
    if (!exists) missing.push(`包：${mod.id}-${mod.version}.zip`);
    if (!fs.existsSync(source)) missing.push(`源码：mods/${mod.dir}`);
}
log(missing.length > 0
    ? `注意，Mod Market 里缺：${missing.join('，')}`
    : `核对通过：${upstream.length} 个模组的安装包与源码都在 ${MARKET_DIR}/ 里`);

// 自删：工作流和本脚本，仓库跑完只剩市场本身。
fs.rmSync('.github/workflows/market-folder-rename.yml', { force: true });
fs.rmSync('.github/market-folder-rename.mjs', { force: true });
log('已删除一次性工作流与脚本');