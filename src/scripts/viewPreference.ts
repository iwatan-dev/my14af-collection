import type { View } from '../lib/images.ts';

export const VIEW_STORAGE_KEY = 'af-collection-view';

export function saveView(view: View): void {
  try {
    localStorage.setItem(VIEW_STORAGE_KEY, view);
  } catch {
    return;
  }
}
