import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalog, jobsByRoleForExpansion, latestExpansion, parseCsv } from './catalog.ts';

const HEADER = 'role_id,role,job_id,job,expansion_id,expansion,expansion_order';

function catalogFrom(lines: string[]) {
  return buildCatalog(parseCsv([HEADER, ...lines].join('\n')));
}

describe('parseCsv', () => {
  it('行と列に分割する', () => {
    assert.deepEqual(parseCsv('a,b\nc,d'), [['a', 'b'], ['c', 'd']]);
  });

  it('CRLF の改行と末尾の空行、BOM を扱う', () => {
    assert.deepEqual(parseCsv('﻿a,b\r\nc,d\r\n\r\n'), [['a', 'b'], ['c', 'd']]);
  });

  it('引用符を含む行はエラーにする', () => {
    assert.throws(() => parseCsv('a,b\n"c",d'), /2 行目/);
  });
});

describe('buildCatalog', () => {
  it('ロール・ジョブを CSV の行順で、拡張を expansion_order 順で構造化する', () => {
    const catalog = catalogFrom([
      'tank,タンク,pld,ナイト,arr,新生,1',
      'tank,タンク,pld,ナイト,hw,蒼天,2',
      'tank,タンク,drk,暗黒騎士,hw,蒼天,2',
      'healer,ヒーラー,whm,白魔道士,arr,新生,1'
    ]);
    assert.deepEqual(catalog.expansions, [
      { id: 'arr', name: '新生', order: 1 },
      { id: 'hw', name: '蒼天', order: 2 }
    ]);
    assert.deepEqual(catalog.roles, [
      {
        id: 'tank', name: 'タンク',
        jobs: [
          { id: 'pld', name: 'ナイト', roleId: 'tank', expansionIds: ['arr', 'hw'] },
          { id: 'drk', name: '暗黒騎士', roleId: 'tank', expansionIds: ['hw'] }
        ]
      },
      {
        id: 'healer', name: 'ヒーラー',
        jobs: [{ id: 'whm', name: '白魔道士', roleId: 'healer', expansionIds: ['arr'] }]
      }
    ]);
  });

  it('列の順序が違っても、知らない列が増えても読める', () => {
    const catalog = buildCatalog(parseCsv([
      'job_id,job,memo,role_id,role,expansion_id,expansion,expansion_order',
      'pld,ナイト,x,tank,タンク,arr,新生,1'
    ].join('\n')));
    assert.equal(catalog.roles[0]?.jobs[0]?.id, 'pld');
  });

  it('必須列がなければエラーにする', () => {
    assert.throws(
      () => buildCatalog(parseCsv('role_id,role,job_id,job,expansion_id,expansion\ntank,タンク,pld,ナイト,arr,新生')),
      /expansion_order/
    );
  });

  it('データ行がなければエラーにする', () => {
    assert.throws(() => catalogFrom([]), /データ行/);
  });

  it('列数が合わない行はエラーにする', () => {
    assert.throws(() => catalogFrom(['tank,タンク,pld,ナイト,arr,新生']), /2 行目/);
  });

  it('ID が小文字英数字でなければエラーにする', () => {
    assert.throws(() => catalogFrom(['tank,タンク,pld_x,ナイト,arr,新生,1']), /2 行目.*job_id/);
    assert.throws(() => catalogFrom(['Tank,タンク,pld,ナイト,arr,新生,1']), /2 行目.*role_id/);
  });

  it('表示名が空ならエラーにする', () => {
    assert.throws(() => catalogFrom(['tank,タンク,pld,,arr,新生,1']), /2 行目.*job/);
  });

  it('expansion_order が正の整数でなければエラーにする', () => {
    assert.throws(() => catalogFrom(['tank,タンク,pld,ナイト,arr,新生,0']), /2 行目.*expansion_order/);
    assert.throws(() => catalogFrom(['tank,タンク,pld,ナイト,arr,新生,1.5']), /2 行目.*expansion_order/);
  });

  it('同じジョブ×拡張の重複はエラーにする', () => {
    assert.throws(
      () => catalogFrom(['tank,タンク,pld,ナイト,arr,新生,1', 'tank,タンク,pld,ナイト,arr,新生,1']),
      /3 行目.*pld.*arr/
    );
  });

  it('同じ ID に異なる表示名や所属が書かれていればエラーにする', () => {
    assert.throws(
      () => catalogFrom(['tank,タンク,pld,ナイト,arr,新生,1', 'tank,盾,war,戦士,arr,新生,1']),
      /3 行目.*role_id "tank"/
    );
    assert.throws(
      () => catalogFrom(['tank,タンク,pld,ナイト,arr,新生,1', 'healer,ヒーラー,pld,ナイト,hw,蒼天,2']),
      /3 行目.*job_id "pld"/
    );
    assert.throws(
      () => catalogFrom(['tank,タンク,pld,ナイト,arr,新生,1', 'tank,タンク,war,戦士,arr,新生,2']),
      /3 行目.*expansion_id "arr"/
    );
  });

  it('異なる拡張に同じ expansion_order があればエラーにする', () => {
    assert.throws(
      () => catalogFrom(['tank,タンク,pld,ナイト,arr,新生,1', 'tank,タンク,pld,ナイト,hw,蒼天,1']),
      /3 行目.*expansion_order/
    );
  });
});

describe('latestExpansion', () => {
  it('expansion_order が最大の拡張を返す', () => {
    const catalog = catalogFrom([
      'tank,タンク,pld,ナイト,hw,蒼天,2',
      'tank,タンク,pld,ナイト,arr,新生,1'
    ]);
    assert.equal(latestExpansion(catalog).id, 'hw');
  });
});

describe('jobsByRoleForExpansion', () => {
  it('その拡張にセットがあるジョブだけをロール順に返し、該当ジョブのないロールは除く', () => {
    const catalog = catalogFrom([
      'tank,タンク,pld,ナイト,arr,新生,1',
      'tank,タンク,pld,ナイト,hw,蒼天,2',
      'tank,タンク,drk,暗黒騎士,hw,蒼天,2',
      'healer,ヒーラー,ast,占星術師,hw,蒼天,2',
      'melee,メレー,mnk,モンク,arr,新生,1'
    ]);
    const groups = jobsByRoleForExpansion(catalog, 'arr');
    assert.deepEqual(
      groups.map((group) => [group.role.id, group.jobs.map((job) => job.id)]),
      [['tank', ['pld']], ['melee', ['mnk']]]
    );
  });
});
