import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { adjacentIndex, lightboxSetsOfJob, parseLightboxData } from './lightbox.ts';

describe('lightboxSetsOfJob', () => {
  const job = { id: 'pld', name: 'ナイト', roleId: 'tank', expansionIds: ['arr', 'hw', 'sb'] };
  const expansionName = (expansionId: string) => ({ arr: '新生', hw: '蒼天', sb: '紅蓮' })[expansionId] ?? '';

  it('撮影済みのセットだけを、ジョブの世代順に並べる', () => {
    const keys = new Set(['pld_arr_front', 'pld_arr_back', 'pld_hw_front', 'pld_sb_front', 'pld_sb_back']);
    assert.deepEqual(lightboxSetsOfJob(job, expansionName, keys), [
      {
        expansionId: 'arr',
        title: 'ナイトの新生AF',
        front: '/images/large/pld_arr_front.webp',
        back: '/images/large/pld_arr_back.webp'
      },
      {
        expansionId: 'sb',
        title: 'ナイトの紅蓮AF',
        front: '/images/large/pld_sb_front.webp',
        back: '/images/large/pld_sb_back.webp'
      }
    ]);
  });

  it('撮影済みのセットがなければ空', () => {
    assert.deepEqual(lightboxSetsOfJob(job, expansionName, new Set()), []);
  });
});

describe('adjacentIndex', () => {
  it('前後の位置を返す', () => {
    assert.equal(adjacentIndex(3, 1, 1), 2);
    assert.equal(adjacentIndex(3, 1, -1), 0);
  });

  it('端を越える場合は null を返す', () => {
    assert.equal(adjacentIndex(3, 2, 1), null);
    assert.equal(adjacentIndex(3, 0, -1), null);
  });
});

describe('parseLightboxData', () => {
  const set = { expansionId: 'arr', title: 'ナイトの新生AF', front: '/f.webp', back: '/b.webp' };

  it('ジョブ ID ごとのセット一覧を読み込む', () => {
    assert.deepEqual(parseLightboxData(JSON.stringify({ pld: [set] })), new Map([['pld', [set]]]));
  });

  it('形が違えばエラーにする', () => {
    assert.throws(() => parseLightboxData('[]'));
    assert.throws(() => parseLightboxData(JSON.stringify({ pld: [{ ...set, back: 1 }] })));
    assert.throws(() => parseLightboxData(JSON.stringify({ pld: set })));
  });
});
