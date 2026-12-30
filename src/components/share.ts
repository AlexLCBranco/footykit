// FK-152 (calendarkit CK-103): what the Share menus do: copy a link, copy / save / share a picture, and the one setting,
// the site's name and address under the pictures. The menus are in ShareMenu.tsx; the links come from shareSearch (page.ts).

import { useSyncExternalStore } from 'react';
import { canvasToBlob, writePng, type ClipboardExtras } from './copyAsImage';
import { SITE_NAME } from './page';

/** The app's address with `search` after it: what a shared link is. */
export const shareUrl = (search: string, loc: Pick<Location, 'origin' | 'pathname'> = window.location) => `${loc.origin}${loc.pathname}${search}`;

export const copyText = (text: string): Promise<void> => navigator.clipboard.writeText(text);

/** "Site name on pictures": off (the pictures go on the owner's whiteboard) until it is switched on, then remembered. */
export const SHARE_STRIP_KEY = 'fk:sharestrip:v1';
const listeners = new Set<() => void>();
let strip: boolean | undefined;
export function shareStrip(): boolean {
  if (strip === undefined) {
    try { strip = localStorage.getItem(SHARE_STRIP_KEY) === 'on'; } catch { strip = false; }
  }
  return strip;
}
export function setShareStrip(on: boolean) {
  strip = on;
  try { if (on) localStorage.setItem(SHARE_STRIP_KEY, 'on'); else localStorage.removeItem(SHARE_STRIP_KEY); } catch { /* blocked: for this visit only */ }
  listeners.forEach((f) => f());
}
export const useShareStrip = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, shareStrip);

/** The site's address without "https://": what the line under a picture says. */
export const siteAddress = (loc: Pick<Location, 'host' | 'pathname'> = window.location) => `${loc.host}${loc.pathname.replace(/\/(index\.html)?$/, '')}`;

/** Today as "2026-11-21", for a file's name. */
export const pictureDay = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
/** A picture's file name: "footykit-<what>-<YYYY-MM-DD>.png". */
export function pictureName(what: string, now = new Date()): string {
  const slug = what.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '');
  return `${SITE_NAME.toLowerCase()}${slug ? `-${slug}` : ''}-${pictureDay(now)}.png`;
}

export const STRIP_HEIGHT = 22;
/** `canvas` with a thin line under it: the site's name at the left, its address at the right. `density` = the picture's
 * pixels per CSS px, so the words are as big as the picture's own. */
export function withStrip(canvas: HTMLCanvasElement, density: number, address = siteAddress()): HTMLCanvasElement {
  const k = Math.max(1, density);
  const h = Math.round(STRIP_HEIGHT * k);
  const out = document.createElement('canvas');
  out.width = canvas.width;
  out.height = canvas.height + h;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('no 2d context');
  ctx.drawImage(canvas, 0, 0);
  ctx.fillStyle = '#0f1115';
  ctx.fillRect(0, canvas.height, out.width, h);
  ctx.fillStyle = '#8b93a3';
  ctx.textBaseline = 'middle';
  const y = canvas.height + h / 2;
  ctx.font = `600 ${11 * k}px system-ui, sans-serif`;
  ctx.fillText(SITE_NAME, 8 * k, y);
  ctx.textAlign = 'right';
  ctx.font = `${11 * k}px system-ui, sans-serif`;
  ctx.fillText(address, out.width - 8 * k, y);
  return out;
}

export async function copyPicture(canvas: HTMLCanvasElement, extras?: ClipboardExtras): Promise<void> {
  await writePng(await canvasToBlob(canvas, 'image/png'), extras);
}

/** Hands `blob` to the browser as a download called `name`. */
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** A phone whose browser can hand a picture to its own share sheet. */
export function canShareFiles(): boolean {
  try {
    return matchMedia('(pointer: coarse)').matches && typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}
export async function sharePicture(canvas: HTMLCanvasElement, name: string, url: string): Promise<void> {
  const blob = await canvasToBlob(canvas, 'image/png');
  await navigator.share({ files: [new File([blob], name, { type: 'image/png' })], url, title: SITE_NAME });
}
