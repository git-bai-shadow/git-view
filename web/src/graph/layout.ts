import type { Commit } from "../api";

export interface GraphRow {
  commit: Commit;
  row: number;
  lane: number;
}

export interface GraphEdge {
  fromRow: number;
  fromLane: number;
  toRow: number;
  toLane: number;
  lane: number;
}

export interface GraphLayout {
  rows: GraphRow[];
  edges: GraphEdge[];
  laneCount: number;
}

// 提交按 --date-order 给出（子提交必然先于父提交出现）。
// expected[i] 记录第 i 条 lane 上下一个期望出现的提交 sha，null 表示空闲。
export function layoutGraph(commits: Commit[]): GraphLayout {
  const expected: (string | null)[] = [];
  const rows: GraphRow[] = [];
  const rowBySha = new Map<string, number>();

  const alloc = (): number => {
    for (let i = 0; i < expected.length; i++) {
      if (expected[i] === null) return i;
    }
    expected.push(null);
    return expected.length - 1;
  };

  commits.forEach((commit, row) => {
    const incoming: number[] = [];
    for (let i = 0; i < expected.length; i++) {
      if (expected[i] === commit.sha) incoming.push(i);
    }
    let lane: number;
    if (incoming.length === 0) {
      lane = alloc();
    } else {
      lane = Math.min(...incoming);
      for (const i of incoming) {
        if (i !== lane) expected[i] = null; // 其他支线在此合流
      }
    }
    commit.parents.forEach((p, pi) => {
      if (pi === 0) {
        expected[lane] = p;
      } else if (!expected.includes(p)) {
        expected[alloc()] = p; // 合并的其他父提交另起 lane
      }
    });
    rows.push({ commit, row, lane });
    rowBySha.set(commit.sha, row);
  });

  const edges: GraphEdge[] = [];
  for (const r of rows) {
    for (const p of r.commit.parents) {
      const toRow = rowBySha.get(p);
      if (toRow === undefined) continue;
      edges.push({
        fromRow: r.row,
        fromLane: r.lane,
        toRow,
        toLane: rows[toRow].lane,
        lane: r.lane,
      });
    }
  }

  const laneCount = rows.reduce((m, r) => Math.max(m, r.lane + 1), 1);
  return { rows, edges, laneCount };
}

export const LANE_COLORS = [
  "#58a6ff",
  "#f778ba",
  "#a371f7",
  "#3fb950",
  "#f0883e",
  "#39c5cf",
  "#e3b341",
  "#ff7b72",
  "#79c0ff",
  "#d2a8ff",
];

export const laneColor = (lane: number): string => LANE_COLORS[lane % LANE_COLORS.length];
