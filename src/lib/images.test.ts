import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { availableImageKeys, imageKey, imagePath, isShot, shotCount } from './images.ts';

describe('imageKey', () => {
  it('{job_id}_{expansion_id}_{view} の形にする', () => {
    assert.equal(imageKey('pld', 'arr', 'front'), 'pld_arr_front');
  });
});

describe('imagePath', () => {
  it('サイズ別ディレクトリの WebP のパスを返す', () => {
    assert.equal(imagePath('thumb', 'pld', 'arr', 'back'), '/images/thumb/pld_arr_back.webp');
  });
});

describe('availableImageKeys', () => {
  it('サムネイルと拡大用の両方が揃った画像のキーだけを返す', () => {
    const keys = availableImageKeys(
      ['pld_arr_front.webp', 'pld_arr_back.webp', 'war_arr_front.webp'],
      ['pld_arr_front.webp', 'war_arr_back.webp']
    );
    assert.deepEqual([...keys], ['pld_arr_front']);
  });

  it('WebP 以外のファイルは無視する', () => {
    const keys = availableImageKeys(['pld_arr_front.png', '.gitkeep'], ['pld_arr_front.png', '.gitkeep']);
    assert.equal(keys.size, 0);
  });
});

describe('isShot', () => {
  it('正面と背面の両方があれば撮影済み', () => {
    assert.equal(isShot(new Set(['pld_arr_front', 'pld_arr_back']), 'pld', 'arr'), true);
  });

  it('片方だけなら未撮影', () => {
    assert.equal(isShot(new Set(['pld_arr_front']), 'pld', 'arr'), false);
  });
});

describe('shotCount', () => {
  it('撮影済みのセットの数を数える', () => {
    const keys = new Set(['pld_arr_front', 'pld_arr_back', 'pld_hw_front', 'war_arr_front', 'war_arr_back']);
    const sets = [
      { jobId: 'pld', expansionId: 'arr' },
      { jobId: 'pld', expansionId: 'hw' },
      { jobId: 'war', expansionId: 'arr' }
    ];
    assert.equal(shotCount(keys, sets), 2);
  });
});
