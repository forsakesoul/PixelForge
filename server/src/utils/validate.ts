// 路由边界校验：进入存储键的值都经这里取得，不合法返回 null
import { COMPRESS_LEVEL_PRESETS } from '../../../shared/types.js';
import type { CompressLevel, OutputFormat } from '../../../shared/types.js';

export const MAX_CHUNKS = 1024;

const FORMATS: readonly OutputFormat[] = ['jpeg', 'png', 'webp', 'avif'];
const HASH = /^[a-f0-9]{32}$/;
const COMPRESSED_ID = new RegExp(
  `^[a-f0-9]{32}_(${Object.keys(COMPRESS_LEVEL_PRESETS).join('|')})_\\d+$`
);

// 先判断类型：正则和属性查找都会把单元素数组转成字符串
export const isHash = (v: unknown): v is string => typeof v === 'string' && HASH.test(v);

export const isCompressedId = (v: unknown): v is string =>
  typeof v === 'string' && COMPRESSED_ID.test(v);

export const isLevel = (v: unknown): v is CompressLevel =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(COMPRESS_LEVEL_PRESETS, v);

export const isFormat = (v: unknown): v is OutputFormat =>
  FORMATS.includes(v as OutputFormat);

export function parseInteger(v: unknown, min: number, max: number): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : NaN;
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : null;
}

// 只用于存储键；响应里仍返回原文件名
export function storageFilename(v: unknown): string | null {
  if (typeof v !== 'string' || !v) return null;
  return v.replace(/[/\\\p{Cc}]/gu, '_');
}
