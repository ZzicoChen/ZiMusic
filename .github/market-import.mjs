// .github/market-import.mjs
// 一次性任务：把上游 chthollyphile/folium-compound 的整套模组市场（100 个模组 + 预览图 + README）
// 原样搬进本仓库的 `Mod Market/`，并把 catalog.json 里的地址改成仓库内的新路径。
// 跑完由维护者删除本脚本与 workflow。

import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const UPSTREAM = 'https://folium-compound.cielaniska.top';
const ZIP_DIR = 'Mod Market';
const PREVIEW_DIR = 'Mod Market/previews';
const README_DIR = 'Mod Market/readmes';
const LOG_FILE = '.github/market-import-log.txt';
const CONCURRENCY = 6;

const lines = [];
const log = (...args) => {
    const line = args.map(String).join(' ');
    lines.push(line);
    process.stdout.write(line + '\n');
};

const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');

const fetchBuffer = async (url, attempt = 1) => {
    try {
        const response = await fetch(url, { redirect: 'follow' });
        if (!response.ok) throw new Error('http ' + response.status);
        return Buffer.from(await response.arrayBuffer());
    } catch (error) {
        if (attempt >= 4) throw error;
        await new Promise(resolve => setTimeout(resolve, 800 * attempt));
        return fetchBuffer(url, attempt + 1);
    }
};

const fileNameOf = (url) => {
    const raw = String(url || '').split('/').pop() || '';
    try {
        return decodeURIComponent(raw);
    } catch {
        return raw;
    }
};

const encodePath = (name) => name.split('/').map(part => encodeURIComponent(part)).join('/');

const runPool = async (items, limit, worker) => {
    let index = 0;
    const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (index < items.length) {
            const current = items[index++];
            await worker(current);
        }
    });
    await Promise.all(runners);
};

const git = (...args) => execFileSync('git', args, { stdio: 'inherit' });

const writeLog = async () => {
    await fsp.mkdir('.github', { recursive: true });
    await fsp.writeFile(LOG_FILE, lines.join('\n') + '\n', 'utf8');
};

const main = async () => {
    log('== import start', new Date().toISOString());
    const catalogResponse = await fetch(UPSTREAM + '/catalog.json');
    if (!catalogResponse.ok) throw new Error('catalog http ' + catalogResponse.status);
    const catalog = await catalogResponse.json();
    log('upstream mods:', catalog.mods?.length, 'awesome:', catalog.awesome?.length);

    const zipJobs = [];
    const previewJobs = [];
    const readmeJobs = [];

    for (const mod of catalog.mods) {
        const zipName = fileNameOf(mod.download?.url);
        const previewName = fileNameOf(mod.preview?.url);
        if (!zipName) throw new Error('mod without download: ' + mod.id);
        const sha = mod.download?.sha256;
        mod.download.url = '/' + encodeURIComponent('Mod Market') + '/' + encodePath(zipName);
        if (mod.preview && previewName) mod.preview.url = '/' + encodeURIComponent('Mod Market') + '/previews/' + encodePath(previewName);
        if (typeof mod.readme === 'string' && mod.readme.trim()) {
            const readmeName = fileNameOf(mod.readme);
            mod.readme = '/' + encodeURIComponent('Mod Market') + '/readmes/' + encodePath(readmeName);
            readmeJobs.push({ name: readmeName, from: UPSTREAM + '/readmes/' + encodePath(readmeName) });
        }
        zipJobs.push({ name: zipName, from: UPSTREAM + '/downloads/' + encodePath(zipName), sha, mod });
        if (previewName) previewJobs.push({ name: previewName, from: UPSTREAM + '/previews/' + encodePath(previewName) });
    }

    catalog.repository = 'ZzicoChen/ZiMusic';

    await fsp.mkdir(PREVIEW_DIR, { recursive: true });
    await fsp.mkdir(README_DIR, { recursive: true });

    let okZips = 0;
    const badZips = [];
    await runPool(zipJobs, CONCURRENCY, async (job) => {
        const buffer = await fetchBuffer(job.from);
        const actual = sha256(buffer);
        if (job.sha && job.sha !== actual) {
            badZips.push(job.name + ' sha mismatch');
            log('SHA MISMATCH', job.name, job.sha, actual);
            return;
        }
        await fsp.writeFile(path.join(ZIP_DIR, job.name), buffer);
        job.mod.download.size = buffer.length;
        okZips += 1;
    });
    log('zips written:', okZips, 'bad:', badZips.length);

    let okPreviews = 0;
    const badPreviews = [];
    await runPool(previewJobs, CONCURRENCY, async (job) => {
        try {
            const buffer = await fetchBuffer(job.from);
            await fsp.writeFile(path.join(PREVIEW_DIR, job.name), buffer);
            okPreviews += 1;
        } catch (error) {
            badPreviews.push(job.name + ' ' + error.message);
        }
    });
    log('previews written:', okPreviews, 'bad:', badPreviews.length, badPreviews.slice(0, 5).join(' | '));

    let okReadmes = 0;
    const badReadmes = [];
    await runPool(readmeJobs, CONCURRENCY, async (job) => {
        try {
            const buffer = await fetchBuffer(job.from);
            await fsp.writeFile(path.join(README_DIR, job.name), buffer);
            okReadmes += 1;
        } catch (error) {
            badReadmes.push(job.name + ' ' + error.message);
        }
    });
    log('readmes written:', okReadmes, 'bad:', badReadmes.length, badReadmes.slice(0, 5).join(' | '));

    await fsp.writeFile('catalog.json', JSON.stringify(catalog, null, 2) + '\n', 'utf8');
    log('catalog.json rewritten, mods:', catalog.mods.length);

    await writeLog();

    git('config', 'user.name', 'ZiMusic Market Bot');
    git('config', 'user.email', 'market-bot@users.noreply.github.com');
    git('add', '-A');
    git('commit', '-m', 'Mod Market: import the full folium-compound catalog (100 mods)');
    git('push');

    log('== import done', new Date().toISOString());
    await writeLog();
    git('add', '-A');
    git('commit', '-m', 'Mod Market: import log');
    git('push');
};

main().catch(async (error) => {
    log('FAILED:', error?.stack || String(error));
    try {
        await writeLog();
        git('config', 'user.name', 'ZiMusic Market Bot');
        git('config', 'user.email', 'market-bot@users.noreply.github.com');
        // 只提交日志：半截下载的文件留在 runner 上，别进仓库。
        git('add', LOG_FILE);
        git('commit', '-m', 'Mod Market import: failure log');
        git('push');
    } catch (inner) {
        log('log push failed:', inner?.message);
    }
    process.exitCode = 1;
});
