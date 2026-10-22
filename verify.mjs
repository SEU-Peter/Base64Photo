import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.dirname(fileURLToPath(import.meta.url));
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'base64photo-check-'));
const launchOptions = { headless: true };
if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) launchOptions.executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const browser = await chromium.launch(launchOptions);
try {
  const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1100, height: 800 } });
  const page = await context.newPage();
  const errors = [], requests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
  await page.goto(pathToFileURL(path.join(root, 'dist', 'Excel照片转换.html')).href);
  await fs.mkdir(path.join(root, 'docs'), { recursive: true });
  await page.screenshot({ path: path.join(root, 'docs', 'screenshot.png') });
  const sample = await page.evaluate(async () => {
    const zip = new JSZip();
    const s = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const r = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const p = 'http://schemas.openxmlformats.org/package/2006/relationships';
    const canvas = document.createElement('canvas'); canvas.width = 20; canvas.height = 30;
    canvas.getContext('2d').fillRect(0, 0, 20, 30);
    const png = canvas.toDataURL('image/png').split(',')[1];
    zip.file('_rels/.rels', '<Relationships xmlns="' + p + '"><Relationship Id="rId1" Type="' + r + '/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    zip.file('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
    zip.file('xl/workbook.xml', '<workbook xmlns="' + s + '" xmlns:r="' + r + '"><sheets><sheet name="示例" sheetId="1" r:id="rId1"/></sheets></workbook>');
    zip.file('xl/_rels/workbook.xml.rels', '<Relationships xmlns="' + p + '"><Relationship Id="rId1" Type="' + r + '/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
    zip.file('xl/worksheets/sheet1.xml', '<worksheet xmlns="' + s + '"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>示例照片</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>' + png + '</t></is></c></row><row r="3"><c r="A3" t="inlineStr"><is><t>' + png + '</t></is></c></row></sheetData></worksheet>');
    return Array.from(await zip.generateAsync({ type: 'uint8array' }));
  });
  const original = { name: 'sample.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(sample) };
  await page.setInputFiles('#file', original);
  const downloading = page.waitForEvent('download');
  await page.click('#convert');
  const download = await downloading;
  const output = path.join(tmp, 'sample_photos.xlsx');
  await download.saveAs(output);
  await page.waitForFunction(() => !document.getElementById('convert').disabled);
  const status = await page.locator('#status').textContent();
  if (!/2 张照片/.test(status)) throw new Error(status);
  await page.screenshot({ path: path.join(tmp, 'ui-completed.png') });
  // Exercise shared strings, multiple sheets, an existing drawing, invalid
  // payloads, formulas, data URLs, repeated conversion, and the ZIP promises
  // fallback needed by older browsers. Fixture contains only synthetic data.
  const regression = await page.evaluate(async () => {
    const Z = JSZip, converter = ExcelPhotoConverter;
    const s = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const r = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const p = 'http://schemas.openxmlformats.org/package/2006/relationships';
    const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lVQAAAAASUVORK5CYII=';
    const z = new Z();
    z.file('_rels/.rels', '<Relationships xmlns="' + p + '"><Relationship Id="rId1" Type="' + r + '/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    z.file('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
    z.file('xl/workbook.xml', '<workbook xmlns="' + s + '" xmlns:r="' + r + '"><sheets><sheet name="测试一" sheetId="1" r:id="rId1"/><sheet name="测试二" sheetId="2" r:id="rId2"/></sheets></workbook>');
    z.file('xl/_rels/workbook.xml.rels', '<Relationships xmlns="' + p + '"><Relationship Id="rId1" Type="' + r + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + r + '/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="' + r + '/sharedStrings" Target="sharedStrings.xml"/></Relationships>');
    z.file('xl/sharedStrings.xml', '<sst xmlns="' + s + '"><si><t>data:image/png;base64,' + png + '</t></si><si><t>未变化</t></si></sst>');
    const sheet = '<worksheet xmlns="' + s + '" xmlns:r="' + r + '"><cols><col min="1" max="5" width="10" customWidth="1"/></cols><sheetData><row r="1"><c r="A1" t="s"><v>1</v></c><c r="B1" t="s"><v>0</v></c><c r="C1"><f>1+2</f><v>3</v></c><c r="D1" t="inlineStr"><is><t>/9j/INVALID!!!</t></is></c><c r="E1" t="inlineStr"><is><t>data:image/png;base64,aGVsbG8=</t></is></c></row></sheetData></worksheet>';
    z.file('xl/worksheets/sheet1.xml', sheet); z.file('xl/worksheets/sheet2.xml', sheet);
    const originalBuffer = await z.generateAsync({ type: 'arraybuffer' });
    const result = await converter.convert(originalBuffer);
    if (result.converted !== 2 || result.sheets !== 2 || result.warnings.length !== 4) throw Error(JSON.stringify(result));
    const bytes = await result.blob.arrayBuffer();
    const out = await Z.loadAsync(bytes);
    const contents = await out.file('xl/worksheets/sheet1.xml').async('string');
    if (!contents.includes('<f>1+2</f>') || !contents.includes('/9j/INVALID!!!')) throw Error('Unrelated contents changed');
    const parse = text => new DOMParser().parseFromString(text, 'application/xml');
    for (const name of Object.keys(out.files).filter(f => /\.xml$|\.rels$/.test(f))) {
      if (parse(await out.file(name).async('string')).querySelector('parsererror')) throw Error('Invalid XML: ' + name);
    }
    const cols = parse(contents).getElementsByTagNameNS(s, 'col');
    for (const col of Array.from(cols)) {
      if (col.getAttribute('min') === '2' && col.getAttribute('max') === '2' && col.getAttribute('width') !== '19') throw Error('Column size');
    }
    // Restore a photo field after first conversion and append it to the existing drawing.
    const doc = parse(contents), cell = Array.from(doc.getElementsByTagNameNS(s, 'c')).find(c => c.getAttribute('r') === 'B1');
    cell.setAttribute('t', 's'); cell.innerHTML = '<v xmlns="' + s + '">0</v>';
    out.file('xl/worksheets/sheet1.xml', new XMLSerializer().serializeToString(doc));
    const second = await converter.convert(await out.generateAsync({type:'arraybuffer'}));
    const after = await Z.loadAsync(await second.blob.arrayBuffer());
    const drawings = Object.keys(after.files).filter(f => /^xl\/drawings\/[^/]+\.xml$/.test(f));
    let photos = 0;
    for (const file of drawings) photos += parse(await after.file(file).async('string')).getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing', 'pic').length;
    if (photos !== 3 || second.converted !== 1) throw Error('Existing images were not preserved');
    const noPhotos = new Z();
    await noPhotos.loadAsync(originalBuffer); noPhotos.file('xl/sharedStrings.xml', '<sst xmlns="' + s + '"><si><t>普通文本</t></si><si><t>未变化</t></si></sst>');
    const noResult = await converter.convert(await noPhotos.generateAsync({type:'arraybuffer'}));
    if (noResult.blob || noResult.converted) throw Error('No-photo behavior');
    return { converted: result.converted, sheets: result.sheets, invalidRetained: result.warnings.length, existingPhotosAfterAppend: photos };
  });
  await page.setInputFiles('#file', { name: '旧格式.xls', mimeType: 'application/vnd.ms-excel', buffer: Buffer.from('test') });
  if (!(await page.locator('#convert').isDisabled())) throw Error('Unsupported file enabled');
  if (errors.length || requests.length) throw Error(JSON.stringify({ errors, requests }));
  const legacyContext = await browser.newContext();
  await legacyContext.addInitScript(() => {
    window.Promise = undefined;
    window.fetch = undefined;
    navigator.msSaveOrOpenBlob = function (blob, name) { window.savedFile = { size: blob.size, name: name }; };
  });
  const legacy = await legacyContext.newPage();
  await legacy.goto(pathToFileURL(path.join(root, 'dist', 'Excel照片转换.html')).href);
  await legacy.setInputFiles('#file', original);
  await legacy.click('#convert');
  let fallback;
  for (let i = 0; i < 100; i++) {
    fallback = await legacy.evaluate(() => window.savedFile);
    if (fallback) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!fallback) throw Error('Legacy save timed out: ' + await legacy.locator('#status').textContent());
  if (!fallback.size || !/_照片版.xlsx$/.test(fallback.name)) throw Error('Legacy save failed');
  console.log(JSON.stringify({ tmp, output, status, regression, networkRequests: requests.length, browserErrors: errors.length, legacyPromiseAndSaveFallback: 'passed' }, null, 2));
} finally { await browser.close(); }
