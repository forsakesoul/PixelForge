# PixelForge

Local-first image compression: React + Vite client, Express + sharp server, both TypeScript.

## Architecture

```
shared/types.ts        ← Single source of truth for all types & compress presets
client/                ← React 18 + Vite frontend
server/                ← Express + sharp backend
```

Frontend and backend share types via `shared/types.ts`, referenced through tsconfig `paths` alias `@shared/*`.

## Development Commands

```bash
npm start          # Run both client (5173) and server (3001) in dev mode
npm run build      # Build client + compile server
npm run serve      # Production mode (server serves client/dist on :3001)
```

## Conventions

- All API responses use `ApiResponse<T>` wrapper: `{ code, message, data }`
- `code: 0` = success, non-zero = error
- File identification uses MD5 hash of file content (computed client-side via Web Worker)
- Uploaded files stored as `uploads/<hash>_<filename>`, chunks in `chunks/<hash>/<index>`
- Compressed files stored in `compressed/<fileId>_<level>_<timestamp>.<ext>`
- Server uses ESM (`"type": "module"` in package.json)
- Server tests live in `server/test/` and run with `npm test --prefix server` (`node:test`); the client has no tests
- No CSS framework: inline styles only
- Compression presets live in `COMPRESS_LEVEL_PRESETS` (`shared/types.ts`); custom quality/width/height override them per request

## Important Patterns

- **Chunked upload**: file → Web Worker MD5 hash → check server for existing chunks → upload remaining → merge
- **Storage / merge**: read `server/src/storage/index.ts`, `server/src/services/chunkService.ts` and `docs/vercel-deploy.md` when changing uploads or deployment. Merge currently uses `Buffer.concat`; there is no in-memory merge lock. Account for whole-file memory use and concurrent requests at this seam.
- **Toast via ref**: download toast ID tracked with `useRef` to avoid stale closure issues in `useCallback`
- **Cleanup timer**: with the `fs` storage driver the server sweeps every expired stored file (default TTL 24h), hourly by default and more often when the TTL is under 2 hours
