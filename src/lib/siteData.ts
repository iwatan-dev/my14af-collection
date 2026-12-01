import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import csvText from '../../data/af_sets.csv?raw';
import { buildCatalog, jobsByRoleForExpansion, parseCsv, type Expansion, type Job } from './catalog.ts';
import { availableImageKeys, shotCount, type ImageSize } from './images.ts';

export const catalog = buildCatalog(parseCsv(csvText));

function listImageFiles(size: ImageSize): string[] {
  const directory = join(process.cwd(), 'public', 'images', size);
  return existsSync(directory) ? readdirSync(directory) : [];
}

export const availableKeys = availableImageKeys(listImageFiles('thumb'), listImageFiles('large'));

const expansionById = new Map(catalog.expansions.map((expansion) => [expansion.id, expansion]));
const roleNameById = new Map(catalog.roles.map((role) => [role.id, role.name]));

export function expansionOf(expansionId: string): Expansion {
  const expansion = expansionById.get(expansionId);
  if (expansion === undefined) {
    throw new Error(`拡張 "${expansionId}" が見つかりません`);
  }
  return expansion;
}

export function roleNameOf(job: Job): string {
  return roleNameById.get(job.roleId) ?? '';
}

export function jobProgress(job: Job): { shot: number; total: number } {
  const sets = job.expansionIds.map((expansionId) => ({ jobId: job.id, expansionId }));
  return { shot: shotCount(availableKeys, sets), total: sets.length };
}

export function expansionProgress(expansionId: string): { shot: number; total: number } {
  const sets = jobsByRoleForExpansion(catalog, expansionId)
    .flatMap((group) => group.jobs)
    .map((job) => ({ jobId: job.id, expansionId }));
  return { shot: shotCount(availableKeys, sets), total: sets.length };
}
