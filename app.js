(function () {
  'use strict';
  var picker = document.getElementById('file'), select = document.getElementById('select'), convert = document.getElementById('convert');
  var filename = document.getElementById('filename'), status = document.getElementById('status'), details = document.getElementById('details');
  var download = document.getElementById('download'), file = null, busy = false, output = null, url = null, outputName = '';
  function reset() { output = null; download.style.display = 'none'; details.style.display = 'none'; details.textContent = ''; if (url) { window.URL.revokeObjectURL(url); url = null; } }
  function save() {
    if (!output) { return; }
    if (navigator.msSaveOrOpenBlob) { navigator.msSaveOrOpenBlob(output, outputName); }
    else {
      if (!url) { url = window.URL.createObjectURL(output); }
      var a = document.createElement('a'); a.href = url; a.download = outputName; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    }
  }
  function choose(chosen) {
    if (busy || !chosen) { return; } reset();
    if (!/\.xlsx$/i.test(chosen.name)) { file = null; filename.textContent = '请选择 .xlsx 格式的 Excel'; status.textContent = '旧版 .xls 请先用 Excel/WPS 另存为 .xlsx。'; convert.disabled = true; return; }
    if (chosen.size > 30 * 1024 * 1024) { file = null; status.textContent = '文件超过 30 MB，请拆分后转换。'; convert.disabled = true; return; }
    file = chosen; filename.textContent = file.name; status.textContent = '已就绪，点击下方按钮开始转换。'; convert.disabled = false;
  }
  select.onclick = function () { if (!busy) { picker.click(); } };
  picker.onchange = function () { choose(picker.files[0]); };
  download.onclick = save;
  convert.onclick = function () {
    if (busy || !file) { return; }
    busy = true; reset(); convert.disabled = true; select.disabled = true; convert.textContent = '正在转换…'; status.textContent = '正在读取 Excel…';
    var reader = new FileReader();
    function finish() { busy = false; convert.disabled = !file; select.disabled = false; convert.textContent = '转换并保存 Excel'; }
    function fail(error) { status.textContent = '转换未完成：' + (error.message || '无法读取文件，请确认它未加密且为 .xlsx 格式。'); finish(); }
    reader.onerror = function () { fail(new Error('文件读取失败，请重新选择。')); };
    reader.onload = function () {
      ExcelPhotoConverter.convert(reader.result, { onProgress: function (message) { status.textContent = message; } }).then(function (result) {
        if (result.blob) {
          output = result.blob; outputName = file.name.replace(/\.xlsx$/i, '') + '_照片版.xlsx';
          status.textContent = '转换完成：' + result.converted + ' 张照片，' + result.sheets + ' 张工作表。';
          download.style.display = 'inline-block'; save();
        } else { status.textContent = result.candidates ? '找到疑似照片编码，但未能还原。请查看下方说明。' : '未找到可转换的 Base64 照片编码，无需导出。'; }
        if (result.warnings.length) { details.textContent = '以下单元格未转换，已保留原内容：\n' + result.warnings.join('\n'); details.style.display = 'block'; }
        finish();
      }, fail);
    };
    reader.readAsArrayBuffer(file);
  };
  document.ondragover = function (event) { event.preventDefault(); };
  document.ondrop = function (event) { event.preventDefault(); if (event.dataTransfer && event.dataTransfer.files) { choose(event.dataTransfer.files[0]); } };
  if (!window.FileReader || !window.DOMParser || !window.Uint8Array || !window.JSZip) { select.disabled = true; status.textContent = '当前浏览器不支持本工具，请换用 Chrome、Firefox、Safari 或 IE11。'; }
}());
