import type { ImageSize } from '../src/lib/images.ts';
import type { Crop } from './conversionPlan.ts';

export const CROP: Crop = { left: 0, top: 240, width: 2160, height: 3600 };

export const OUTPUT_WIDTHS: { [size in ImageSize]: number } = { thumb: 400, large: 1080 };

export const WEBP_QUALITY = 80;
