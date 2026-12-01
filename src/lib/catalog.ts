export interface Expansion {
  id: string;
  name: string;
  order: number;
}

export interface Job {
  id: string;
  name: string;
  roleId: string;
  expansionIds: string[];
}

export interface Role {
  id: string;
  name: string;
  jobs: Job[];
}

export interface Catalog {
  roles: Role[];
  expansions: Expansion[];
}

export interface RoleGroup {
  role: Role;
  jobs: Job[];
}

const REQUIRED_COLUMNS = ['role_id', 'role', 'job_id', 'job', 'expansion_id', 'expansion', 'expansion_order'] as const;
type Column = (typeof REQUIRED_COLUMNS)[number];
type CsvRecord = { [column in Column]: string };

const ID_PATTERN = /^[a-z0-9]+$/;
const ID_COLUMNS: readonly Column[] = ['role_id', 'job_id', 'expansion_id'];
const NAME_COLUMNS: readonly Column[] = ['role', 'job', 'expansion'];

export function parseCsv(text: string): string[][] {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines.map((line, index) => {
    if (line.includes('"')) {
      throw new Error(`${index + 1} 行目: 引用符（"）は使えません`);
    }
    return line.split(',');
  });
}

function toRecords(rows: string[][]): Array<{ line: number; record: CsvRecord }> {
  const [header, ...dataRows] = rows;
  if (header === undefined) {
    throw new Error('CSV が空です');
  }
  const columnIndex = new Map(header.map((column, index) => [column, index]));
  for (const column of REQUIRED_COLUMNS) {
    if (!columnIndex.has(column)) {
      throw new Error(`必須列 ${column} がありません`);
    }
  }
  if (dataRows.length === 0) {
    throw new Error('データ行がありません');
  }
  return dataRows.map((row, index) => {
    const line = index + 2;
    if (row.length !== header.length) {
      throw new Error(`${line} 行目: 列数が ${row.length} です（ヘッダーは ${header.length} 列）`);
    }
    const value = (column: Column): string => row[columnIndex.get(column) ?? -1] ?? '';
    const record: CsvRecord = {
      role_id: value('role_id'),
      role: value('role'),
      job_id: value('job_id'),
      job: value('job'),
      expansion_id: value('expansion_id'),
      expansion: value('expansion'),
      expansion_order: value('expansion_order')
    };
    return { line, record };
  });
}

function validateRecord(line: number, record: CsvRecord): number {
  for (const column of ID_COLUMNS) {
    if (!ID_PATTERN.test(record[column])) {
      throw new Error(`${line} 行目: ${column} "${record[column]}" は小文字英数字で書いてください`);
    }
  }
  for (const column of NAME_COLUMNS) {
    if (record[column].trim() === '') {
      throw new Error(`${line} 行目: ${column} が空です`);
    }
  }
  const order = Number(record.expansion_order);
  if (!/^\d+$/.test(record.expansion_order) || order < 1) {
    throw new Error(`${line} 行目: expansion_order "${record.expansion_order}" は 1 以上の整数で書いてください`);
  }
  return order;
}

export function buildCatalog(rows: string[][]): Catalog {
  const roles = new Map<string, Role>();
  const jobs = new Map<string, Job>();
  const expansions = new Map<string, Expansion>();
  const expansionIdByOrder = new Map<number, string>();
  const seenSets = new Set<string>();

  for (const { line, record } of toRecords(rows)) {
    const order = validateRecord(line, record);

    const role = roles.get(record.role_id);
    if (role === undefined) {
      roles.set(record.role_id, { id: record.role_id, name: record.role, jobs: [] });
    } else if (role.name !== record.role) {
      throw new Error(`${line} 行目: role_id "${record.role_id}" の表示名が "${role.name}" と "${record.role}" で食い違っています`);
    }

    const expansion = expansions.get(record.expansion_id);
    if (expansion === undefined) {
      const orderOwner = expansionIdByOrder.get(order);
      if (orderOwner !== undefined) {
        throw new Error(`${line} 行目: expansion_order ${order} は拡張 "${orderOwner}" と重複しています`);
      }
      expansions.set(record.expansion_id, { id: record.expansion_id, name: record.expansion, order });
      expansionIdByOrder.set(order, record.expansion_id);
    } else if (expansion.name !== record.expansion || expansion.order !== order) {
      throw new Error(`${line} 行目: expansion_id "${record.expansion_id}" の表示名または expansion_order が前の行と食い違っています`);
    }

    const job = jobs.get(record.job_id);
    if (job === undefined) {
      const newJob: Job = { id: record.job_id, name: record.job, roleId: record.role_id, expansionIds: [] };
      jobs.set(record.job_id, newJob);
      roles.get(record.role_id)?.jobs.push(newJob);
    } else if (job.name !== record.job || job.roleId !== record.role_id) {
      throw new Error(`${line} 行目: job_id "${record.job_id}" の表示名またはロールが前の行と食い違っています`);
    }

    const setKey = `${record.job_id}_${record.expansion_id}`;
    if (seenSets.has(setKey)) {
      throw new Error(`${line} 行目: ${record.job_id} × ${record.expansion_id} のセットが重複しています`);
    }
    seenSets.add(setKey);
    jobs.get(record.job_id)?.expansionIds.push(record.expansion_id);
  }

  return {
    roles: [...roles.values()],
    expansions: [...expansions.values()].sort((a, b) => a.order - b.order)
  };
}

export function latestExpansion(catalog: Catalog): Expansion {
  const latest = catalog.expansions[catalog.expansions.length - 1];
  if (latest === undefined) {
    throw new Error('拡張がありません');
  }
  return latest;
}

export function jobsByRoleForExpansion(catalog: Catalog, expansionId: string): RoleGroup[] {
  return catalog.roles
    .map((role) => ({ role, jobs: role.jobs.filter((job) => job.expansionIds.includes(expansionId)) }))
    .filter((group) => group.jobs.length > 0);
}
