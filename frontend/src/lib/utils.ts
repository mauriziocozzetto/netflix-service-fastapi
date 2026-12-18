import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function extractApiError(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') return fallback;
  const obj = data as { detail?: unknown; error?: unknown };
  if (typeof obj.detail === 'string') return obj.detail;
  if (Array.isArray(obj.detail) && obj.detail.length > 0) {
    const first = obj.detail[0] as { msg?: unknown };
    if (typeof first?.msg === 'string') {
      return first.msg.replace(/^Value error,\s*/i, '');
    }
  }
  if (typeof obj.error === 'string') return obj.error;
  return fallback;
}
