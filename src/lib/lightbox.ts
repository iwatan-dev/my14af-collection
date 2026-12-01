import type { Job } from './catalog.ts';
import { imagePath, isShot } from './images.ts';

export interface LightboxSet {
  expansionId: string;
  title: string;
  front: string;
  back: string;
}

export function setTitle(jobName: string, expansionName: string): string {
  return `${jobName}の${expansionName}AF`;
}

export function lightboxSetsOfJob(
  job: Job,
  expansionName: (expansionId: string) => string,
  availableKeys: ReadonlySet<string>
): LightboxSet[] {
  return job.expansionIds
    .filter((expansionId) => isShot(availableKeys, job.id, expansionId))
    .map((expansionId) => ({
      expansionId,
      title: setTitle(job.name, expansionName(expansionId)),
      front: imagePath('large', job.id, expansionId, 'front'),
      back: imagePath('large', job.id, expansionId, 'back')
    }));
}

export function adjacentIndex(length: number, current: number, step: 1 | -1): number | null {
  const next = current + step;
  return next >= 0 && next < length ? next : null;
}

function isRecord(value: unknown): value is { [key: string]: unknown } {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLightboxSet(value: unknown): value is LightboxSet {
  return (
    isRecord(value) &&
    typeof value.expansionId === 'string' &&
    typeof value.title === 'string' &&
    typeof value.front === 'string' &&
    typeof value.back === 'string'
  );
}

export function parseLightboxData(json: string): Map<string, LightboxSet[]> {
  const value: unknown = JSON.parse(json);
  if (!isRecord(value)) {
    throw new Error('拡大表示のデータがオブジェクトではありません');
  }
  return new Map(
    Object.entries(value).map(([jobId, sets]) => {
      if (!Array.isArray(sets) || !sets.every(isLightboxSet)) {
        throw new Error(`拡大表示のデータ ${jobId} の形が不正です`);
      }
      return [jobId, sets];
    })
  );
}
