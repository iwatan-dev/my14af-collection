export type View = 'front' | 'back';
export type ImageSize = 'thumb' | 'large';

export const VIEWS: readonly View[] = ['front', 'back'];

const IMAGE_EXTENSION = '.webp';

export function imageKey(jobId: string, expansionId: string, view: View): string {
  return `${jobId}_${expansionId}_${view}`;
}

export function imagePath(size: ImageSize, jobId: string, expansionId: string, view: View): string {
  return `/images/${size}/${imageKey(jobId, expansionId, view)}${IMAGE_EXTENSION}`;
}

function keysOf(fileNames: readonly string[]): Set<string> {
  return new Set(
    fileNames
      .filter((fileName) => fileName.endsWith(IMAGE_EXTENSION))
      .map((fileName) => fileName.slice(0, -IMAGE_EXTENSION.length))
  );
}

export function availableImageKeys(thumbFileNames: readonly string[], largeFileNames: readonly string[]): Set<string> {
  const largeKeys = keysOf(largeFileNames);
  return new Set([...keysOf(thumbFileNames)].filter((key) => largeKeys.has(key)));
}

export function isShot(availableKeys: ReadonlySet<string>, jobId: string, expansionId: string): boolean {
  return VIEWS.every((view) => availableKeys.has(imageKey(jobId, expansionId, view)));
}

export interface SetRef {
  jobId: string;
  expansionId: string;
}

export function shotCount(availableKeys: ReadonlySet<string>, sets: readonly SetRef[]): number {
  return sets.filter((set) => isShot(availableKeys, set.jobId, set.expansionId)).length;
}

export function viewLabel(view: View): string {
  return view === 'front' ? '正面' : '背面';
}
