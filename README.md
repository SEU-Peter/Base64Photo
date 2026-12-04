# Base64Photo

将 Excel 单元格里的 Base64 图片编码还原为照片，再导出为 `.xlsx`。可在线使用，也可下载到本地离线运行，无需安装 Office、Python 或 Node.js。

<!-- readme-badges:start -->
<p align="center">
  <a href="https://seu-peter.github.io/Base64Photo/"><img src="docs/assets/badges/online.svg" alt="在线使用"></a>
  <a href="https://github.com/SEU-Peter/Base64Photo/releases/latest/download/Base64Photo.html"><img src="docs/assets/badges/offline.svg" alt="离线单文件"></a>
  <a href="https://github.com/SEU-Peter/Base64Photo/releases/latest"><img src="docs/assets/badges/download.svg" alt="下载离线版"></a>
  <a href="#下载与使用"><img src="docs/assets/badges/guide.svg" alt="使用指南"></a>
  <a href="https://github.com/SEU-Peter/Base64Photo/releases"><img src="docs/assets/badges/history.svg" alt="更新记录"></a>
  <a href="https://github.com/SEU-Peter/Base64Photo/releases/latest"><img src="https://img.shields.io/github/v/release/SEU-Peter/Base64Photo?style=flat&amp;label=%E7%89%88%E6%9C%AC&amp;labelColor=343e36&amp;color=5d4384" alt="已发布版本"></a>
  <a href="https://github.com/SEU-Peter/Base64Photo/commits/main/"><img src="https://img.shields.io/github/last-commit/SEU-Peter/Base64Photo/main?style=flat&amp;label=%E6%9B%B4%E6%96%B0&amp;labelColor=343e36&amp;color=6c8565" alt="最近更新"></a>
</p>
<!-- readme-badges:end -->

网页版打开后，文件读取、照片转换和导出均在浏览器本机完成，不会上传 Excel 或照片。

## 保密提醒

**请勿上传涉密文件。** 涉密文件请[下载离线版](https://github.com/SEU-Peter/Base64Photo/releases/latest)，在符合保密要求的本地环境部署、处理，不要使用公开网页处理。

离线版解压后双击 `Start.html` 即可运行，无需启动服务器，处理时无需联网。页面在文件选择按钮上方显示保密提醒，并提供离线版下载入口。

![工具界面](docs/screenshot.png)

## 下载与使用

前往 [Releases](https://github.com/SEU-Peter/Base64Photo/releases/latest)，按电脑系统下载：

| 版本 | 下载文件 | 使用方式 |
| --- | --- | --- |
| macOS | `Base64Photo-macOS.zip` | 解压后双击 `Start.html` |
| Windows 7 32 位 | `Base64Photo-Win7-x86.zip` | 解压后使用兼容浏览器打开 `Start.html` |
| 单文件通用版 | `Base64Photo.html` | 保存到电脑后用浏览器打开 |

1. 点击“选择 Excel 文件”，选择 `.xlsx`，也可将文件拖入窗口。
2. 点击“转换并保存 Excel”。
3. 在浏览器的下载目录中找到 `原文件名_照片版.xlsx`。若未自动下载，点击“再次保存转换结果”。

两个系统版本使用同一套离线代码，压缩包名称按平台区分；它们不是原生 `.app` 或 `.exe` 安装程序。

页面右上角的 GitHub 图标可打开本项目的公开仓库，查看源码、文档及发布版本。

## 功能

- 自动检查全部工作表，无需指定照片列。
- 识别 JPEG、PNG、GIF、BMP 的 Base64 编码，包括 `data:image/...;base64,` 前缀、换行和空白。
- 将有效编码替换为嵌入图片，按比例缩放，并适当增加照片所在行高、列宽。
- 保留其他单元格内容、公式和格式，以及工作簿中已有的图片。
- 无效或被截断的编码保留原文，显示具体工作表和单元格位置。
- 文件在浏览器本机内存中处理，无上传接口。网页版首次访问需要联网加载页面，离线版可在断网环境中使用。

## 系统兼容与限制

Mac 可使用 Safari、Chrome 或 Firefox。Win7 32 位可使用已安装的兼容浏览器，例如 32 位 Chrome 109；代码也提供 IE11 的保存及 Promise 兼容处理。IE8、IE9 不适用。

已在 macOS Chrome 上完成实际选择文件、转换、下载及回读验证；旧浏览器兼容分支经过模拟测试。尚未在 Windows 7 32 位或真实 IE11 环境中实测，因此这部分仍需在目标电脑上验证。Chrome 的 Windows 7 支持版本可参阅 [官方说明](https://support.google.com/chrome/a/answer/7100626)。

- 输入仅支持普通、未加密的 `.xlsx`。旧 `.xls` 请先用 Excel/WPS 另存为 `.xlsx`。
- 不处理宏工作簿、数字签名或 Strict Open XML 工作簿。
- 单文件上限 30 MB，单张图片约 10 MB，照片上限 1000 张，较大的工作簿建议拆分。
- 原文件中的编码若已被截断，无法恢复缺失的图片数据。
- 照片使用原生 Excel 浮动图片，定位在对应单元格上方并随单元格移动，不是新版 Excel 的“单元格图片值”。排序、筛选后请复核照片与记录的对应关系。

## 开发与打包

以下环境只供开发者使用，最终用户无需安装。

需要 Node.js 20 或以上。构建使用随仓库提供的 JSZip，不需要联网下载运行依赖：

```sh
node build.mjs
```

生成文件位于 `dist/`，包含通用 HTML 和两个系统压缩包。本地构建保留中文文件名，GitHub Release 使用上表中的英文附件名；文件内容相同。包内文件名使用英文，便于旧 Windows 解压工具处理。

构建同时生成 `_site/index.html`。推送到 `main` 后，GitHub Actions 会自动将 `_site/` 发布到 GitHub Pages；也可在 Actions 中手动运行 `Deploy GitHub Pages`。

运行浏览器测试：

```sh
npm install
npx playwright install chromium
npm test
```

如需使用电脑上已有的 Chrome，可通过环境变量 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` 指定可执行文件路径。测试使用程序生成的模拟表格与图片，不需要真实业务数据。

测试覆盖多工作表、共享字符串、带前缀的图片编码、已有图片保留、公式保留、无效编码、无照片工作簿、旧 `.xls` 拒绝、离线网络检查，以及旧浏览器 Promise 和保存接口兼容分支。

主要文件：`template.html` 为界面，`app.js` 为文件选择与保存，`converter.js` 为 Excel 图片转换，`build.mjs` 为打包脚本，`verify.mjs` 为浏览器测试。

## 第三方组件

内置 [JSZip 3.10.1](https://github.com/Stuk/jszip)，许可原文见 [vendor/JSZip-LICENSE.txt](vendor/JSZip-LICENSE.txt)。发布包中也附带该许可。

## 维护与发布

[发布规范](docs/releasing.md) · [All in WAN 工具集](https://github.com/SEU-Peter/All-in-WAN)
