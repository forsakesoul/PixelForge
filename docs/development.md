# Development guide

**English** · [简体中文](development.zh-CN.md)

Run these from the repository root. Requirements and the security warning are in the [README](../README.md#quick-start).

## setup.sh

```bash
# interactive menu (install / dev / build / serve)
./setup.sh

# or pass an argument
./setup.sh install   # install all dependencies (skips if already installed)
./setup.sh dev       # install if needed, then start dev mode
./setup.sh build     # install if needed, then build for production
./setup.sh serve     # start the production server on :3001 (builds first if there is no build output)
```

## Scripts

| Command | Description |
|---------|-------------|
| `./setup.sh` | Interactive menu for install / dev / build / serve |
| `./setup.sh dev` | Install dependencies if needed and start dev mode |
| `./setup.sh serve` | Build if needed and start the production server |
| `npm run bootstrap` | Install frontend and backend dependencies |
| `npm start` | Start frontend and backend dev servers |
| `npm run client:dev` | Frontend only (Vite :5173) |
| `npm run server:dev` | Backend only (Express :3001) |
| `npm run build` | Build the frontend and compile the backend |
| `npm run serve` | Production mode (single port :3001) |

## Project Structure

```
PixelForge/
├── shared/types.ts          # shared types and compression presets
├── client/src/              # React frontend
│   ├── components/          # UploadArea, CompressOptions, ImagePreview, QuotaBar, Toast
│   ├── hooks/               # useToast
│   └── utils/               # chunkedUpload, hashWorker (Web Worker)
├── server/src/              # Express backend
│   ├── routes/              # upload (chunked), compress (compress/preview/download), quota, admin
│   ├── services/            # chunkService (chunks), compressService (compression)
│   ├── storage/             # local disk and Vercel Blob storage
│   ├── utils/               # ttl (retention and size limits)
│   └── middleware/          # errorHandler
├── api/                     # Vercel function entry
├── scripts/                 # cleanup, quota and Blob maintenance scripts
└── docs/                    # documentation
    └── technical.md
```
