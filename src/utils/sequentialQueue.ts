import { ClipItem, DEFAULT_CLIPS } from './clipParser';

export const AUTHORIZED_EMAIL = 'chat.gpt.sandoval@gmail.com';

export function isAuthorizedUserEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === AUTHORIZED_EMAIL.toLowerCase();
}

export function getNextSequentialIndex(currentIndex: number, totalClips: number): number {
  if (totalClips <= 0) return 0;
  return (currentIndex + 1) % totalClips;
}

export function getPrevSequentialIndex(currentIndex: number, totalClips: number): number {
  if (totalClips <= 0) return 0;
  return (currentIndex - 1 + totalClips) % totalClips;
}

export function findFirstPendingClipIndex(clips: ClipItem[]): number {
  if (clips.length === 0) return 0;
  const idx = clips.findIndex((c) => !c.copiedCount || c.copiedCount === 0);
  return idx >= 0 ? idx : 0;
}
