import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const root = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const JSZip = require('./vendor/jszip.min.js');
let html = await fs.readFile(path.join(root, 'template.html'), 'utf8');
let familyCss = await fs.readFile(path.join(root, 'design/family.css'), 'utf8');
for (const font of ['pacifico.ttf', 'dm-sans.ttf']) {
  const bytes = await fs.readFile(path.join(root, 'design', font));
  familyCss = familyCss.replace(`url('${font}')`, `url('data:font/ttf;base64,${bytes.toString('base64')}')`);
}
html = html.replace('/*__FAMILY_CSS__*/', () => familyCss);
const themeCss = await fs.readFile(path.join(root, 'design/theme.css'), 'utf8');
html = html.replace('/*__THEME_CSS__*/', () => themeCss);
for (const [marker, file] of [['/*__ZIP_LIBRARY__*/', 'vendor/jszip.min.js'], ['/*__CONVERTER__*/', 'converter.js'], ['/*__APP__*/', 'app.js']]) {
  const source = (await fs.readFile(path.join(root, file), 'utf8')).replace(/<\/script/gi, '<\\/script');
  html = html.replace(marker, () => source);
}
await fs.mkdir(path.join(root, 'dist'), { recursive: true });
await fs.writeFile(path.join(root, 'dist', 'Excel照片转换.html'), html);
await fs.mkdir(path.join(root, '_site'), { recursive: true });
await fs.writeFile(path.join(root, '_site', 'index.html'), html);
const readme = await fs.readFile(path.join(root, '使用说明.txt'), 'utf8');
const license = await fs.readFile(path.join(root, 'vendor', 'JSZip-LICENSE.txt'), 'utf8');
await fs.writeFile(path.join(root, '_site', 'LICENSE.txt'), license);
for (const version of ['Mac版', 'Win7-32位版']) {
  const zip = new JSZip();
  const folder = zip.folder('ExcelPhotoConverter');
  folder.file('Start.html', html);
  folder.file('README.txt', '\ufeff' + readme);
  folder.file('LICENSE.txt', license);
  for (const name of ['Pacifico.txt', 'DM-Sans.txt']) {
    folder.file('licenses/' + name, await fs.readFile(path.join(root, 'design', name), 'utf8'));
  }
  await fs.writeFile(path.join(root, 'dist', 'Excel照片转换工具-' + version + '.zip'), await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
}
console.log('已生成单文件离线版、Mac 压缩包和 Win7 32 位压缩包。');
