import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import sharp from 'sharp';
import { buildCatalog, parseCsv } from '../src/lib/catalog.ts';
import { imagePath, type ImageSize } from '../src/lib/images.ts';
import { cropFits, needsConversion, parseOriginalName, type OriginalImage } from './conversionPlan.ts';
import { CROP, OUTPUT_WIDTHS, WEBP_QUALITY } from './imageSettings.ts';

const projectRoot = resolve(import.meta.dirname, '..');
const originalDirectory = join(projectRoot, 'images', 'original');
const force = process.argv.includes('--force');
const sizes: ImageSize[] = ['thumb', 'large'];

function modifiedMs(path: string): number | undefined {
  return existsSync(path) ? statSync(path).mtimeMs : undefined;
}

function outputPath(size: ImageSize, image: OriginalImage): string {
  return join(projectRoot, 'public', imagePath(size, image.jobId, image.expansionId, image.view));
}

function collectOriginals(): { images: Array<{ fileName: string; image: OriginalImage }>; errors: string[] } {
  if (!existsSync(originalDirectory)) {
    return { images: [], errors: [`${originalDirectory} がありません`] };
  }
  const catalog = buildCatalog(parseCsv(readFileSync(join(projectRoot, 'data', 'af_sets.csv'), 'utf8')));
  const knownSets = new Set(
    catalog.roles.flatMap((role) => role.jobs).flatMap((job) => job.expansionIds.map((expansionId) => `${job.id}_${expansionId}`))
  );
  const images: Array<{ fileName: string; image: OriginalImage }> = [];
  const errors: string[] = [];
  for (const fileName of readdirSync(originalDirectory)) {
    const image = parseOriginalName(fileName);
    if (image === null) {
      errors.push(`${fileName}: 名前が {job_id}_{expansion_id}_{front|back}.png の形ではありません`);
    } else if (!knownSets.has(`${image.jobId}_${image.expansionId}`)) {
      errors.push(`${fileName}: ${image.jobId} × ${image.expansionId} は data/af_sets.csv にありません`);
    } else {
      images.push({ fileName, image });
    }
  }
  return { images, errors };
}

async function convert(fileName: string, image: OriginalImage): Promise<void> {
  const inputPath = join(originalDirectory, fileName);
  const { width, height } = await sharp(inputPath).metadata();
  if (!cropFits(CROP, { width, height })) {
    throw new Error(`${fileName}: ${width}×${height} の画像に切り抜き範囲が収まりません`);
  }
  for (const size of sizes) {
    const path = outputPath(size, image);
    mkdirSync(dirname(path), { recursive: true });
    await sharp(inputPath).extract(CROP).resize({ width: OUTPUT_WIDTHS[size] }).webp({ quality: WEBP_QUALITY }).toFile(path);
  }
}

const { images, errors } = collectOriginals();
if (errors.length > 0) {
  console.error(['変換を中止しました。', ...errors].join('\n'));
  process.exit(1);
}

let converted = 0;
for (const { fileName, image } of images) {
  const outputs = sizes.map((size) => modifiedMs(outputPath(size, image)));
  const sourceModifiedMs = statSync(join(originalDirectory, fileName)).mtimeMs;
  if (force || needsConversion(sourceModifiedMs, outputs)) {
    await convert(fileName, image);
    console.log(`変換: ${fileName}`);
    converted += 1;
  }
}
console.log(`完了: 変換 ${converted} 枚、変換済みのためスキップ ${images.length - converted} 枚`);
