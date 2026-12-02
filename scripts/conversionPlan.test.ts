import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cropFits, needsConversion, parseOriginalName } from './conversionPlan.ts';

describe('parseOriginalName', () => {
  it('{job_id}_{expansion_id}_{front|back}.png を読み取る', () => {
    assert.deepEqual(parseOriginalName('pld_arr_front.png'), { jobId: 'pld', expansionId: 'arr', view: 'front' });
    assert.deepEqual(parseOriginalName('ast_shb_back.png'), { jobId: 'ast', expansionId: 'shb', view: 'back' });
  });

  it('規則に合わない名前は null を返す', () => {
    for (const name of ['pld_arr_side.png', 'PLD_arr_front.png', 'pld_arr_front.PNG', 'pld_arr_front.jpg', 'pld-arr-front.png', 'pld_front.png']) {
      assert.equal(parseOriginalName(name), null, name);
    }
  });
});

describe('cropFits', () => {
  const crop = { left: 0, top: 240, width: 2160, height: 3600 };

  it('切り抜き範囲が画像に収まれば true', () => {
    assert.equal(cropFits(crop, { width: 2160, height: 3840 }), true);
  });

  it('はみ出せば false', () => {
    assert.equal(cropFits(crop, { width: 2160, height: 3839 }), false);
    assert.equal(cropFits(crop, { width: 1920, height: 3840 }), false);
  });
});

describe('needsConversion', () => {
  it('出力がなければ変換する', () => {
    assert.equal(needsConversion(100, [200, undefined]), true);
  });

  it('出力がすべて元画像より新しければ変換しない', () => {
    assert.equal(needsConversion(100, [200, 200]), false);
  });

  it('元画像の方が新しい出力があれば変換する', () => {
    assert.equal(needsConversion(300, [200, 400]), true);
  });
});
