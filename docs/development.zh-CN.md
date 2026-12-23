# 开发说明

[English](development.md) · **简体中文**

以下命令在仓库根目录执行。环境要求和安全提醒见 [README](../README.zh-CN.md#快速上手)。

## setup.sh

```bash
# 交互式菜单（选择安装/开发/构建/启动生产服务）
./setup.sh

# 或直接传参
./setup.sh install   # 安装全部依赖（已安装则跳过）
./setup.sh dev       # 自动安装 + 启动开发模式
./setup.sh build     # 自动安装 + 构建生产版本
./setup.sh serve     # 启动生产服务 :3001（无构建产物时自动先 build）
```

## Scripts

| 命令 | 说明 |
|---------|-------------|
| `./setup.sh` | 交互式菜单，引导安装/开发/构建/启动生产服务 |
| `./setup.sh dev` | 自动安装依赖 + 启动开发模式 |
| `./setup.sh serve` | 无构建产物时先构建，再启动生产服务 |
| `npm run bootstrap` | 安装前端和后端依赖 |
| `npm start` | 同时启动前后端开发服务 |
| `npm run client:dev` | 仅启动前端 (Vite :5173) |
| `npm run server:dev` | 仅启动后端 (Express :3001) |
| `npm run build` | 构建前端 + 编译后端 |
| `npm run serve` | 启动生产模式 (单端口 :3001) |

## Project Structure

```
PixelForge/
├── shared/types.ts          # 前后端共享类型与压缩预设
├── client/src/              # React 前端
│   ├── components/          # UploadArea, CompressOptions, ImagePreview, QuotaBar, Toast
│   ├── hooks/               # useToast
│   └── utils/               # chunkedUpload, hashWorker (Web Worker)
├── server/src/              # Express 后端
│   ├── routes/              # upload (分片上传), compress (压缩/预览/下载), quota, admin
│   ├── services/            # chunkService (分片管理), compressService (压缩)
│   ├── storage/             # 本地磁盘与 Vercel Blob 存储
│   ├── utils/               # ttl (保留时间与容量上限)
│   └── middleware/          # errorHandler
├── api/                     # Vercel 函数入口
├── scripts/                 # 清理、配额与 Blob 维护脚本
└── docs/                    # 技术文档
    └── technical.md
```
