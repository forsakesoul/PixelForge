<div align="center">

# PixelForge

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[English](README.md) · **简体中文**

可以在自己机器上运行的图片压缩工具。上传图片，从 5 个压缩档位和几种输出格式里选一个，压缩后并排对比，再下载结果。

**[在线试用](https://pixel-forge-phi-three.vercel.app)** · [快速上手](#快速上手) · [文档](#文档)

</div>

<img src="docs/images/overview.jpg" alt="PixelForge 的压缩设置和并排对比：一张 825 KB 的照片压缩到 299 KB" width="580">

## 你的图片会去哪

- **在线版：** 图片会上传到服务器。应用在 5 分钟后视其为过期，但这不代表已经删除：文件可能在长得多的时间里仍被保存、仍可访问。图片可能被别人看到，**不要上传私密图片**。
- **自己部署：** 图片保存在运行服务的那台机器上，默认 24 小时后清理。

## 功能

| 功能 | 说明 |
|------|------|
| 5 个档位 | 轻度、标准、较强、强力、极限压缩。强力和极限还会把尺寸缩到 80% 和 60% |
| 输出格式 | JPEG、PNG、WebP、AVIF |
| 高级选项（展开高级选项） | 自定义质量（1-100）、宽度、高度 |
| 压缩后并排对比 | 原图和压缩图并排显示，附尺寸、大小和压缩率 |
| 分片上传 | 按 2 MB 分片，同时传 3 片。上传中断后重新选择同一个文件，服务器上还在且未过期的分片会跳过 |
| 秒传 | 服务器上还存着且未过期的同一文件不会重复上传。过期后会重新上传 |

同一张照片在两个档位下同一区域的局部：

![从左到右：原图、标准压缩 JPEG、极限压缩 JPEG](docs/images/compare.jpg)

从左到右：原图（825 KB）、标准压缩 JPEG（299 KB）、极限压缩 JPEG（33.5 KB，921×614，放大后对比）。示例照片由 AI 生成，大小是 PixelForge 的实际输出。

## 格式与限制

- **输入格式：** JPEG、PNG、WebP、AVIF、GIF、TIFF。界面列出 BMP，但当前版本处理会失败。
- **文件大小：** 单个文件 50 MB。在线版另有总容量 800 MB、单次处理请求 10 秒的限制。
- **在线版的 AVIF：** 生成 AVIF 可能超过这 10 秒。用 1536×1024 的示例图时，标准档 AVIF 报请求失败，极限档成功。可以换格式、缩小尺寸，或自己部署。
- **动图：** 只保留第一帧。
- **元数据：** 输出不保留 EXIF，版权信息也会丢失。
- **输出可能比原图大。** 例如上面那张 825 KB 的 JPEG，按标准档输出 PNG 约 4 MB。
- **PNG 的质量值：** 只有低于 50 时起作用，此时输出改用精简调色板。
- **自定义尺寸：** 图片缩放到所填宽高以内，不会放大。填了任意一项，档位自带的缩放就不再生效。

## 快速上手

**在线版：** 打开 [pixel-forge-phi-three.vercel.app](https://pixel-forge-phi-three.vercel.app)，上传图片，选档位和格式，点「开始压缩」，再点「下载压缩图」。

**自己部署：** 需要 Node 24 和 npm 11 以上。命令适用于 macOS 和 Linux，Windows 未测试。

> [!WARNING]
> 服务没有登录鉴权，启动后同一网络里的设备也可能访问；只在可信网络使用，不要暴露到公网。

```bash
git clone https://github.com/forsakesoul/PixelForge.git
cd PixelForge
./setup.sh dev       # 自动安装依赖 + 启动开发模式
```

启动后在浏览器打开 http://localhost:5173

也可以手动操作：

```bash
# 安装依赖
npm run bootstrap

# 开发模式（前后端同时启动）
npm start
```

生产模式和其他命令见[开发说明](docs/development.zh-CN.md)。

## 文档

- [开发说明](docs/development.zh-CN.md)：命令、脚本、项目结构
- [技术文档](docs/technical.md)：技术选型、API 接口、共享类型、压缩档位、断点续传设计、踩坑点
- [Vercel 部署记录](docs/vercel-deploy.md)

## License

[MIT](LICENSE)
