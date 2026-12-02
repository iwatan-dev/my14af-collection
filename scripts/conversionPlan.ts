import type { View } from '../src/lib/images.ts';

export interface OriginalImage {
  jobId: string;
  expansionId: string;
  view: View;
}

export interface Crop {
  left: number;
  top: number;
  width: number;
  height: number;
}

const ORIGINAL_NAME_PATTERN = /^([a-z0-9]+)_([a-z0-9]+)_(front|back)\.png$/;

export function parseOriginalName(fileName: string): OriginalImage | null {
  const match = ORIGINAL_NAME_PATTERN.exec(fileName);
  if (match === null) {
    return null;
  }
  const [, jobId, expansionId, view] = match;
  if (jobId === undefined || expansionId === undefined || (view !== 'front' && view !== 'back')) {
    return null;
  }
  return { jobId, expansionId, view };
}

export function cropFits(crop: Crop, image: { width: number; height: number }): boolean {
  return crop.left >= 0 && crop.top >= 0 && crop.left + crop.width <= image.width && crop.top + crop.height <= image.height;
}

export function needsConversion(originalModifiedMs: number, outputModifiedMs: ReadonlyArray<number | undefined>): boolean {
  return outputModifiedMs.some((modifiedMs) => modifiedMs === undefined || modifiedMs < originalModifiedMs);
}
