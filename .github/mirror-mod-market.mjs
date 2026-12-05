// 把上游模组市场的整份内容（catalog.json + 各模组包 + 预览图 + 说明文件）原样下载下来，
// 存进本仓库的 downloads / previews / readmes 目录，并把 catalog.json 里的地址改成仓库内相对地址。
// 只跑一次；跑完把这两个 workflow 文件删掉，仓库里不留任何上游地址。
import fs from 'node:fs/promises';
import path from 'node:path';

const UPSTREAM = 'https://folium-compound.cielaniska.top';

const save = async (url, target) => {
    await fs.mkdir(path.dirname(target), { recursive: true });
    const response = await fetch(url);
    if (!response.ok) throw new Error(`fetch ${url} -> ${response.status}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    await fs.writeFile(target, buffer);
    return buffer.length;
};

const response = await fetch(`${UPSTREAM}/catalog.json`);
if (!response.ok) throw new Error(`catalog ${response.status}`);
const catalog = await response.json();
const mods = Array.isArray(catalog.mods) ? catalog.mods : [];
console.log(`mods: ${mods.length}`);

let files = 0;
let bytes = 0;
for (const mod of mods) {
    const downloadUrl = mod.download?.url;
    if (downloadUrl) {
        const fileName = mod.download?.fileName || path.basename(downloadUrl);
        bytes += await save(`${UPSTREAM}${downloadUrl}`, path.join('downloads', fileName));
        mod.download.url = `/downloads/${fileName}`;
        files += 1;
    }
    if (mod.preview?.url) {
        const fileName = path.basename(mod.preview.url);
        bytes += await save(`${UPSTREAM}${mod.preview.url}`, path.join('previews', fileName));
        mod.preview.url = `/previews/${fileName}`;
        files += 1;
    }
    if (typeof mod.readme === 'string' && mod.readme.startsWith('/')) {
        const fileName = path.basename(mod.readme);
        bytes += await save(`${UPSTREAM}${mod.readme}`, path.join('readmes', fileName));
        mod.readme = `/readmes/${fileName}`;
        files += 1;
    }
}

catalog.repository = 'ZzicoChen/ZiMusic';
delete catalog.commit;
await fs.writeFile('catalog.json', `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
console.log(`files: ${files}, bytes: ${bytes}`);
