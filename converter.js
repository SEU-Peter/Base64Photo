/* Excel Photo Converter - ES5 syntax for older Windows browsers. */
(function (global) {
  'use strict';
  var S = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  var R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  var P = 'http://schemas.openxmlformats.org/package/2006/relationships';
  var X = 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
  var A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  var C = 'http://schemas.openxmlformats.org/package/2006/content-types';
  var PromiseImpl = global.JSZip.external.Promise;
  function elements(node, ns, name) { return node.getElementsByTagNameNS(ns, name); }
  function first(node, ns, name) { return elements(node, ns, name)[0]; }
  function parse(text) {
    var doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) { throw new Error('Excel 内部 XML 无法读取。'); }
    return doc;
  }
  function xml(doc) { return new XMLSerializer().serializeToString(doc); }
  function makeDoc(ns, tag) { return document.implementation.createDocument(ns, tag, null); }
  function add(parent, ns, tag, attrs, text) {
    var doc = parent.ownerDocument || parent, node = doc.createElementNS(ns, tag), key;
    for (key in (attrs || {})) { if (Object.prototype.hasOwnProperty.call(attrs, key)) { node.setAttribute(key, attrs[key]); } }
    if (text !== undefined) { node.appendChild(doc.createTextNode(String(text))); }
    parent.appendChild(node); return node;
  }
  function path(base, relative) {
    var parts = (relative.charAt(0) === '/' ? relative.slice(1) : base.slice(0, base.lastIndexOf('/') + 1) + relative).split('/');
    var clean = [], i;
    for (i = 0; i < parts.length; i++) { if (parts[i] === '..') { clean.pop(); } else if (parts[i] && parts[i] !== '.') { clean.push(parts[i]); } }
    return clean.join('/');
  }
  function relPath(file) { var n = file.lastIndexOf('/'); return file.slice(0, n + 1) + '_rels/' + file.slice(n + 1) + '.rels'; }
  function relative(from, to) {
    var a = from.split('/'), b = to.split('/'), out = []; a.pop();
    while (a.length && b.length && a[0] === b[0]) { a.shift(); b.shift(); }
    while (a.length) { a.pop(); out.push('..'); } return out.concat(b).join('/');
  }
  function load(zip, file) {
    var entry = zip.file(file);
    if (!entry) { return PromiseImpl.reject(new Error('Excel 缺少必要文件：' + file)); }
    return entry.async('string').then(parse);
  }
  function relationships(zip, file) { return zip.file(file) ? load(zip, file) : PromiseImpl.resolve(makeDoc(P, 'Relationships')); }
  function relationship(doc, id) {
    var list = elements(doc, P, 'Relationship'), i;
    for (i = 0; i < list.length; i++) { if (list[i].getAttribute('Id') === id) { return list[i]; } }
    return null;
  }
  function nextId(doc) { var n = 1; while (relationship(doc, 'rIdPhoto' + n)) { n++; } return 'rIdPhoto' + n; }
  function strings(node) {
    var result = '', texts = elements(node, S, 't'), i, p, phonetic;
    for (i = 0; i < texts.length; i++) {
      p = texts[i].parentNode; phonetic = false;
      while (p && p !== node) { if (p.localName === 'rPh') { phonetic = true; break; } p = p.parentNode; }
      if (!phonetic) { result += texts[i].textContent; }
    }
    return result.replace(/_x005F_(_x[0-9A-Fa-f]{4}_)/g, '$1').replace(/_x(000[9aAdD])_/g, function (_, c) { return String.fromCharCode(parseInt(c, 16)); });
  }
  function cellText(cell, shared) {
    var type = cell.getAttribute('t'), v;
    if (first(cell, S, 'f')) { return ''; }
    if (type === 'inlineStr') { return strings(cell); }
    v = first(cell, S, 'v');
    if (!v) { return ''; }
    if (type === 's') { return shared[Number(v.textContent)] || ''; }
    return type === 'str' ? v.textContent : '';
  }
  function imageData(text) {
    var clean = text.replace(/^\s+|\s+$/g, ''), explicit = /^data:image\//i.test(clean), bytes, bin, mime, ext, i;
    clean = clean.replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '').replace(/\s/g, '');
    if (!explicit && !/^(\/9j\/|iVBORw0KGgo|R0lGOD|Qk)/.test(clean)) { return null; }
    if (clean.length > 14 * 1024 * 1024) { throw new Error('单张照片超过 10 MB，已保留原编码。'); }
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(clean) || clean.length % 4 === 1) { throw new Error('照片编码不完整或含有无效字符。'); }
    try { bin = global.atob(clean); } catch (e) { throw new Error('照片 Base64 无法解码。'); }
    bytes = new Uint8Array(bin.length); for (i = 0; i < bin.length; i++) { bytes[i] = bin.charCodeAt(i); }
    if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) {
      if (bin.lastIndexOf('\xff\xd9') < 2) { throw new Error('JPEG 照片编码被截断，缺少图片结束标记。'); }
      mime = 'image/jpeg'; ext = 'jpg';
    }
    else if (bin.slice(0, 8) === '\x89PNG\r\n\x1a\n') {
      if (bin.indexOf('IEND') < 8) { throw new Error('PNG 照片编码被截断，缺少图片结束标记。'); }
      mime = 'image/png'; ext = 'png';
    }
    else if (/^GIF8[79]a/.test(bin)) { mime = 'image/gif'; ext = 'gif'; }
    else if (bin.slice(0, 2) === 'BM') { mime = 'image/bmp'; ext = 'bmp'; }
    else { throw new Error('编码内容不是受支持的 JPEG、PNG、GIF 或 BMP 图片。'); }
    return { bytes: bytes, base64: clean, mime: mime, ext: ext };
  }
  function dimensions(photo) {
    return new PromiseImpl(function (resolve, reject) {
      var image = new Image(), timer = global.setTimeout(function () { image.src = ''; reject(new Error('照片读取超时。')); }, 10000);
      image.onload = function () {
        global.clearTimeout(timer);
        if (!image.naturalWidth || !image.naturalHeight) { reject(new Error('照片尺寸无效。')); return; }
        var scale = Math.min(112 / image.naturalWidth, 150 / image.naturalHeight, 1);
        photo.width = Math.round(image.naturalWidth * scale); photo.height = Math.round(image.naturalHeight * scale); resolve(photo);
      };
      image.onerror = function () { global.clearTimeout(timer); reject(new Error('照片已损坏或编码被截断，已保留原编码。')); };
      image.src = 'data:' + photo.mime + ';base64,' + photo.base64;
    });
  }
  function position(ref) {
    var m = /^([A-Z]+)([1-9][0-9]*)$/.exec(ref), col = 0, i;
    if (!m) { throw new Error('照片单元格位置无法识别。'); }
    for (i = 0; i < m[1].length; i++) { col = col * 26 + m[1].charCodeAt(i) - 64; }
    return { row: Number(m[2]) - 1, col: col - 1 };
  }
  function fitCell(sheet, cell, photo) {
    var row = cell.parentNode, height = (photo.height + 16) * 0.75;
    if (Number(row.getAttribute('ht') || 15) < height) { row.setAttribute('ht', String(height)); row.setAttribute('customHeight', '1'); }
    var col = position(cell.getAttribute('r')).col + 1, cols = first(sheet, S, 'cols'), list, i, item, min, max, copy;
    if (!cols) { cols = sheet.createElementNS(S, 'cols'); sheet.documentElement.insertBefore(cols, first(sheet, S, 'sheetData')); }
    list = elements(cols, S, 'col');
    for (i = 0; i < list.length; i++) {
      item = list[i]; min = Number(item.getAttribute('min')); max = Number(item.getAttribute('max'));
      if (min <= col && col <= max) {
        if (Number(item.getAttribute('width') || 8.43) >= 19) { return; }
        if (min < col) { copy = item.cloneNode(true); copy.setAttribute('max', String(col - 1)); cols.insertBefore(copy, item); }
        if (max > col) { copy = item.cloneNode(true); copy.setAttribute('min', String(col + 1)); cols.insertBefore(copy, item.nextSibling); }
        item.setAttribute('min', String(col)); item.setAttribute('max', String(col)); item.setAttribute('width', '19'); item.setAttribute('customWidth', '1'); return;
      }
    }
    item = sheet.createElementNS(S, 'col'); item.setAttribute('min', String(col)); item.setAttribute('max', String(col)); item.setAttribute('width', '19'); item.setAttribute('customWidth', '1');
    for (i = 0; i < list.length; i++) { if (Number(list[i].getAttribute('min')) > col) { cols.insertBefore(item, list[i]); return; } }
    cols.appendChild(item);
  }
  function contentType(types, file, type) {
    var list = elements(types, C, 'Override'), i;
    for (i = 0; i < list.length; i++) { if (list[i].getAttribute('PartName') === '/' + file) { return; } }
    add(types.documentElement, C, 'Override', { PartName: '/' + file, ContentType: type });
  }
  function insertDrawing(sheet, drawing) {
    var children = sheet.documentElement.childNodes, after = /^(legacyDrawing|legacyDrawingHF|picture|oleObjects|controls|webPublishItems|tableParts|extLst)$/, i;
    for (i = 0; i < children.length; i++) { if (children[i].nodeType === 1 && after.test(children[i].localName)) { sheet.documentElement.insertBefore(drawing, children[i]); return; } }
    sheet.documentElement.appendChild(drawing);
  }
  function ensureDrawing(zip, sheetPath, sheet, types) {
    var relsFile = relPath(sheetPath), drawing = first(sheet, S, 'drawing');
    return relationships(zip, relsFile).then(function (rels) {
      var existing = drawing && relationship(rels, drawing.getAttributeNS(R, 'id')), file, id, counter = 1;
      if (drawing && (!existing || existing.getAttribute('TargetMode') === 'External')) { throw new Error('原表图片关系异常，未进行导出。'); }
      if (existing) { file = path(sheetPath, existing.getAttribute('Target')); }
      else {
        do { file = 'xl/drawings/photoDrawing' + counter++ + '.xml'; } while (zip.file(file));
        id = nextId(rels);
        add(rels.documentElement, P, 'Relationship', { Id: id, Type: R + '/drawing', Target: relative(sheetPath, file) });
        drawing = sheet.createElementNS(S, 'drawing'); drawing.setAttributeNS(R, 'r:id', id); insertDrawing(sheet, drawing);
        zip.file(relsFile, xml(rels));
      }
      return (existing ? load(zip, file) : PromiseImpl.resolve(makeDoc(X, 'xdr:wsDr'))).then(function (doc) {
        return relationships(zip, relPath(file)).then(function (dr) {
          contentType(types, file, 'application/vnd.openxmlformats-officedocument.drawing+xml');
          return { path: file, doc: doc, rels: dr };
        });
      });
    });
  }
  function placeImage(zip, sheet, cell, photo, drawing, types, serial) {
    var imagePath = 'xl/media/base64Photo' + serial + '.' + photo.ext, rid = nextId(drawing.rels), n = serial, i;
    while (zip.file(imagePath)) { n++; imagePath = 'xl/media/base64Photo' + n + '.' + photo.ext; }
    zip.file(imagePath, photo.bytes);
    contentType(types, imagePath, photo.mime);
    add(drawing.rels.documentElement, P, 'Relationship', { Id: rid, Type: R + '/image', Target: relative(drawing.path, imagePath) });
    var ids = elements(drawing.doc, X, 'cNvPr'), drawingId = 1;
    for (i = 0; i < ids.length; i++) { drawingId = Math.max(drawingId, Number(ids[i].getAttribute('id')) + 1); }
    var ref = cell.getAttribute('r'), pos = position(ref), anchor = add(drawing.doc.documentElement, X, 'xdr:oneCellAnchor');
    var from = add(anchor, X, 'xdr:from');
    add(from, X, 'xdr:col', null, pos.col); add(from, X, 'xdr:colOff', null, 8 * 9525);
    add(from, X, 'xdr:row', null, pos.row); add(from, X, 'xdr:rowOff', null, 8 * 9525);
    add(anchor, X, 'xdr:ext', { cx: photo.width * 9525, cy: photo.height * 9525 });
    var pic = add(anchor, X, 'xdr:pic'), nv = add(pic, X, 'xdr:nvPicPr');
    add(nv, X, 'xdr:cNvPr', { id: drawingId, name: '照片 ' + ref, descr: '由 ' + ref + ' 的 Base64 编码转换' });
    add(add(nv, X, 'xdr:cNvPicPr'), A, 'a:picLocks', { noChangeAspect: '1' });
    var fill = add(pic, X, 'xdr:blipFill'), blip = add(fill, A, 'a:blip'); blip.setAttributeNS(R, 'r:embed', rid);
    add(add(fill, A, 'a:stretch'), A, 'a:fillRect');
    var props = add(pic, X, 'xdr:spPr'), transform = add(props, A, 'a:xfrm');
    add(transform, A, 'a:off', { x: 0, y: 0 }); add(transform, A, 'a:ext', { cx: photo.width * 9525, cy: photo.height * 9525 });
    add(add(props, A, 'a:prstGeom', { prst: 'rect' }), A, 'a:avLst'); add(anchor, X, 'xdr:clientData');
    fitCell(sheet, cell, photo);
    while (cell.firstChild) { cell.removeChild(cell.firstChild); } cell.removeAttribute('t');
  }
  function convert(input, options) {
    options = options || {};
    var zip, types, shared = [], sheets, workbookPath, workbookRels, result = { converted: 0, sheets: 0, warnings: [], candidates: 0 }, serial = 0;
    function progress(message) { if (options.onProgress) { options.onProgress(message); } }
    function warn(name, ref, message) { if (result.warnings.length < 100) { result.warnings.push(name + '!' + ref + '：' + message); } }
    return global.JSZip.loadAsync(input).then(function (archive) {
      zip = archive;
      if (zip.file('xl/vbaProject.bin')) { throw new Error('请将含宏工作簿另存为 .xlsx 后再转换。'); }
      if (zip.file(/^_xmlsignatures\//).length) { throw new Error('此文件含数字签名，请使用未签名的 .xlsx 副本。'); }
      return load(zip, '_rels/.rels');
    }).then(function (rootRels) {
      var list = elements(rootRels, P, 'Relationship'), i;
      for (i = 0; i < list.length; i++) { if (/\/officeDocument$/.test(list[i].getAttribute('Type'))) { workbookPath = path('', list[i].getAttribute('Target')); break; } }
      if (!workbookPath) { throw new Error('这不是有效的 .xlsx 工作簿。'); }
      return PromiseImpl.all([load(zip, workbookPath), load(zip, relPath(workbookPath)), load(zip, '[Content_Types].xml')]);
    }).then(function (docs) {
      if (docs[0].documentElement.namespaceURI !== S) { throw new Error('请在 Excel/WPS 中另存为普通 .xlsx 格式后再转换。'); }
      workbookRels = docs[1]; types = docs[2]; sheets = elements(docs[0], S, 'sheet');
      var relations = elements(workbookRels, P, 'Relationship'), i, sharedPath;
      for (i = 0; i < relations.length; i++) { if (/\/sharedStrings$/.test(relations[i].getAttribute('Type'))) { sharedPath = path(workbookPath, relations[i].getAttribute('Target')); } }
      return sharedPath ? load(zip, sharedPath).then(function (doc) { var si = elements(doc, S, 'si'), j; for (j = 0; j < si.length; j++) { shared.push(strings(si[j])); } }) : null;
    }).then(function () {
      var chain = PromiseImpl.resolve(), i;
      for (i = 0; i < sheets.length; i++) { (function (sheetNode) {
        chain = chain.then(function () {
          var name = sheetNode.getAttribute('name'), relation = relationship(workbookRels, sheetNode.getAttributeNS(R, 'id'));
          if (!relation || !/\/worksheet$/.test(relation.getAttribute('Type'))) { return; }
          var sheetPath = path(workbookPath, relation.getAttribute('Target'));
          progress('正在检查「' + name + '」…');
          return load(zip, sheetPath).then(function (doc) {
            var cells = elements(doc, S, 'c'), tasks = [], j, drawing, sheetCount = 0;
            for (j = 0; j < cells.length; j++) {
              try { var photo = imageData(cellText(cells[j], shared)); if (photo) { tasks.push({ cell: cells[j], photo: photo }); result.candidates++; } }
              catch (error) { result.candidates++; warn(name, cells[j].getAttribute('r'), error.message); }
            }
            if (!tasks.length) { return; }
            if (result.candidates > 1000) { throw new Error('照片超过 1000 张，请拆分工作簿后转换。'); }
            var work = PromiseImpl.resolve();
            tasks.forEach(function (task) {
              work = work.then(function () {
                return dimensions(task.photo).then(function (photo) {
                  return (drawing ? PromiseImpl.resolve(drawing) : ensureDrawing(zip, sheetPath, doc, types)).then(function (dr) {
                    drawing = dr; placeImage(zip, doc, task.cell, photo, dr, types, ++serial); result.converted++; sheetCount++;
                    progress('已转换 ' + result.converted + ' 张照片…');
                  });
                }, function (error) { warn(name, task.cell.getAttribute('r'), error.message); });
              });
            });
            return work.then(function () {
              if (sheetCount) { result.sheets++; zip.file(sheetPath, xml(doc)); zip.file(drawing.path, xml(drawing.doc)); zip.file(relPath(drawing.path), xml(drawing.rels)); }
            });
          });
        });
      }(sheets[i])); }
      return chain;
    }).then(function () {
      if (!result.converted) { return result; }
      zip.file('[Content_Types].xml', xml(types)); progress('正在生成 Excel…');
      return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 }, mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }).then(function (blob) { result.blob = blob; return result; });
    });
  }
  global.ExcelPhotoConverter = { convert: convert };
}(window));
