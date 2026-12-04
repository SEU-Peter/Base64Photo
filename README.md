<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/cover-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/cover-light.svg">
  <img alt="Base64Photo — 让编码，变回照片。" src="docs/assets/cover-light.svg" width="1200">
</picture>

<p align="center">
  <strong>Excel 照片还原 · 浏览器本机处理 · 在线与离线</strong>
</p>
<!-- readme-badges:start -->
<p align="center">
  <a href="https://seu-peter.github.io/Base64Photo/"><img src="docs/assets/badges/online.svg" alt="在线使用"></a>
  <a href="https://github.com/SEU-Peter/Base64Photo/releases/latest/download/Base64Photo.html"><img src="docs/assets/badges/offline.svg" alt="离线单文件"></a>
  <a href="https://github.com/SEU-Peter/Base64Photo/releases/latest"><img src="docs/assets/badges/download.svg" alt="下载离线版"></a>
  <a href="docs/usage.md"><img src="docs/assets/badges/guide.svg" alt="使用指南"></a>
  <a href="https://github.com/SEU-Peter/Base64Photo/releases"><img src="docs/assets/badges/history.svg" alt="更新记录"></a>
  <a href="https://github.com/SEU-Peter/Base64Photo/releases/latest"><img src="docs/assets/badges/version.svg" alt="已发布版本"></a>
  <a href="https://github.com/SEU-Peter/Base64Photo/commits/main/"><img src="docs/assets/badges/updated.svg" alt="最近更新"></a>
</p>
<!-- readme-badges:end -->

Base64Photo 将 Excel 单元格中的 Base64 图片编码还原为照片，再导出为新的 `.xlsx`。自动检查全部工作表，保留其他单元格内容、公式与已有图片；无需安装 Office。

> **请勿在公开网页上传或处理涉密文件。** 涉密文件请下载离线版，在符合要求的本地环境中部署和处理。

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/assets/guide-mobile-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/assets/guide-mobile-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/guide-dark.svg">
  <img alt="自动识别：扫描全部工作表，得到有效图片编码；还原照片：按比例嵌入图片，得到工作簿内照片；保存结果：另存为照片版 Excel，得到照片版.xlsx。" src="docs/assets/guide-light.svg" width="1200">
</picture>

## 开始使用

1. 打开 **[在线工具](https://seu-peter.github.io/Base64Photo/)**，或下载离线 HTML；ZIP 包完整解压后打开 `Start.html`。
2. 选择或拖入一个 `.xlsx` 工作簿，点击“转换并保存 Excel”。
3. 下载 `原文件名_照片版.xlsx`，在 Excel 或 WPS 中核对照片与记录的对应关系。

> 文件读取、照片转换与导出均在当前浏览器内完成，不上传 Excel 或照片。原始文件保持不变；编码已被截断时无法补回丢失的图片数据。

## 主要功能

| 功能 | 可以完成的工作 | 关键细节 |
| --- | --- | --- |
| **自动识别** | 扫描所有工作表，识别 JPEG、PNG、GIF、BMP 编码 | 支持 data:image 前缀、换行与空白，无需指定照片列 |
| **照片还原** | 将有效编码转换为嵌入图片，按比例缩放 | 无效或截断的编码保留原文，并显示所在位置 |
| **保留与导出** | 另存照片版 XLSX，保留原有内容、公式和图片 | 照片为浮动图片，排序或筛选后需复核对应关系 |

## 下载与版本

| 入口 / 平台 | 当前版本 | 获取方式 |
| --- | --- | --- |
| 在线网页 | **main · 当前源码** | [浏览器打开](https://seu-peter.github.io/Base64Photo/) |
| 离线单文件 | **v1.0.0** | [HTML](https://github.com/SEU-Peter/Base64Photo/releases/download/v1.0.0/Base64Photo.html) |
| macOS 离线包 | **v1.0.0** | [ZIP](https://github.com/SEU-Peter/Base64Photo/releases/download/v1.0.0/Base64Photo-macOS.zip) |
| Win7 32 位离线包 | **v1.0.0** | [ZIP](https://github.com/SEU-Peter/Base64Photo/releases/download/v1.0.0/Base64Photo-Win7-x86.zip) |

两个系统 ZIP 包使用同一套浏览器离线代码，不是原生应用安装程序。在线页面随源码部署，已发布离线附件仍是 v1.0.0；源码后续变化不会自动更新旧附件。

## 数据与使用边界

- 输入支持普通、未加密的 `.xlsx`；旧 `.xls` 需先转换，不处理宏工作簿或 Strict Open XML。
- 单文件上限 30 MB，单张图片约 10 MB，照片上限 1000 张；大工作簿建议拆分。
- 已完成 macOS Chrome 的实际转换、下载与回读检查；旧浏览器分支经过模拟，尚未在真实 Win7 / IE11 环境实测。
- 离线版打开后可断网处理；使用照片与数据时，仍需遵守本地环境的管理和保密要求。

## 文档与开发

| 文档 | 内容 |
| --- | --- |
| [使用指南](docs/usage.md) | 详细操作、运行条件与常见问题 |
| [视觉资源维护](docs/readme-design.md) | 同系列封面、功能图解与网页字标 |
| [发布规范](docs/releasing.md) | 版本、附件、徽章与发布检查 |
| [发布记录](https://github.com/SEU-Peter/Base64Photo/releases) | 正式版本与使用包 |

从源码开始：

```sh
node build.mjs
```

需要 Node.js 20 或更新版本。`npm test` 执行构建与浏览器回归；测试使用虚构工作簿与图片。完整说明见 [使用与开发指南](docs/usage.md#开发与打包)。

## 授权与作者

© 2026 万晔 · Designed by **Wan Ye** · [All in WAN 工具集](https://github.com/SEU-Peter/All-in-WAN)

项目自身尚未声明开源许可证。内置 JSZip 的授权见 [JSZip 许可证](vendor/JSZip-LICENSE.txt)。 文档图解使用 Lucide，原始授权见 [图标许可证](docs/assets/licenses/Lucide.txt)；封面字标的字体授权见 [字体许可证](docs/assets/licenses/Pacifico.txt)。
