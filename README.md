<div align="center">

# PixelForge

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**English** · [简体中文](README.zh-CN.md)

An image compression tool that can run on your own machine. Upload an image, pick one of five compression levels and an output format, compare the result side by side, and download it.

**[Try it online](https://pixel-forge-phi-three.vercel.app)** · [Quick start](#quick-start) · [Documentation](#documentation)

</div>

The interface is in Chinese only. Button names below are shown with their Chinese originals.

<img src="docs/images/overview.jpg" alt="PixelForge compression settings and side-by-side preview of an 825 KB photo compressed to 299 KB" width="580">

## Where your images go

- **Online version:** images are uploaded to the server. The app treats them as expired after 5 minutes, but that does not mean they are deleted: files can stay stored and reachable for much longer. Other people may be able to see them, so **do not upload private images**.
- **Self-hosted:** images stay on the machine that runs the server and are cleaned up after 24 hours by default.

## Features

| Feature | What it does |
|---------|--------------|
| Five levels | Light, standard, high, aggressive and extreme (轻度 / 标准 / 较强 / 强力 / 极限压缩). Aggressive and extreme also resize to 80% and 60% |
| Output formats | JPEG, PNG, WebP, AVIF |
| Advanced options (展开高级选项) | Override quality (1-100), width and height |
| Comparison after compression | Original and compressed image side by side, with dimensions, file size and savings |
| Chunked upload | Files are sent in 2 MB chunks, 3 at a time. If an upload is interrupted, select the same file again to skip the chunks still on the server |
| Instant upload | A file that is still stored on the server is not uploaded again. On the online version, once it has expired you may need to upload it again |

The same photo at two levels, showing the same area of each:

![From left to right: original photo, standard level JPEG, extreme level JPEG](docs/images/compare.jpg)

Left to right: original (825 KB), standard JPEG (299 KB), extreme JPEG (33.5 KB, 921×614, scaled up for comparison). The sample photo is AI-generated; the sizes are real output from PixelForge.

## Formats and limits

- **Input:** JPEG, PNG, WebP, AVIF, GIF, TIFF. The interface also lists BMP, but the current version fails to process it.
- **File size:** 50 MB per file. The online version also has 800 MB of total storage and a 10-second limit per processing request.
- **AVIF online:** producing AVIF can exceed that 10-second limit. With the 1536×1024 sample, standard level AVIF failed with a request error while extreme level worked. Choose another format or a smaller size, or self-host.
- **Animated images:** only the first frame is kept.
- **Metadata:** EXIF data, including copyright fields, is not kept in the output.
- **Output can be larger than the input.** For example, the 825 KB JPEG above became about 4 MB as a standard level PNG.
- **PNG quality:** the quality value only matters below 50, where the output switches to a reduced color palette.
- **Custom size:** the image is fitted inside the width and height you enter and is never enlarged. Entering either one replaces the level's own resize.

## Quick start

**Online:** open [pixel-forge-phi-three.vercel.app](https://pixel-forge-phi-three.vercel.app), upload an image, choose a level and format, press 开始压缩 (compress), then 下载压缩图 (download).

**Self-hosted:** requires Node 24 and npm 11 or later. The commands are for macOS and Linux; Windows is untested.

> [!WARNING]
> The server has no login or authentication, and other devices on the same network may be able to reach it once it starts. Use it only on a trusted network and do not expose it to the internet.

```bash
git clone https://github.com/forsakesoul/PixelForge.git
cd PixelForge
./setup.sh dev       # installs dependencies if needed, then starts dev mode
```

After it starts, open http://localhost:5173 in your browser.

Or do the steps yourself:

```bash
# install dependencies
npm run bootstrap

# development mode (frontend and backend together)
npm start
```

Production mode and all other commands are in the [development guide](docs/development.md).

## Documentation

- [Development guide](docs/development.md): commands, scripts, project structure
- [Technical notes](docs/technical.md) (Chinese): tech stack, API, shared types, compression levels, resumable upload design, pitfalls
- [Vercel deployment notes](docs/vercel-deploy.md) (Chinese)

## License

[MIT](LICENSE)
