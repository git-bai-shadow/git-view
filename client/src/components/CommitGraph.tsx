import { useMemo } from 'react'
import clsx from 'clsx'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import type { GitCommit } from '../types'
import type { GitHook } from '../hooks/useGit'

interface Props {
  commits: GitCommit[]
  git: GitHook
}

const LANE_COLORS = [
  'stroke-blue-500',
  'stroke-green-500',
  'stroke-purple-500',
  'stroke-orange-500',
  'stroke-pink-500',
  'stroke-cyan-500',
  'stroke-yellow-500',
  'stroke-red-500',
]

const FILL_COLORS = [
  'fill-blue-500',
  'fill-green-500',
  'fill-purple-500',
  'fill-orange-500',
  'fill-pink-500',
  'fill-cyan-500',
  'fill-yellow-500',
  'fill-red-500',
]

function assignLanes(commits: GitCommit[]): Map<string, number> {
  const lanes = new Map<string, number>()
  let nextLane = 0

  for (const commit of commits) {
    if (!lanes.has(commit.hash)) {
      lanes.set(commit.hash, nextLane++)
    }
  }

  return lanes
}

export default function CommitGraph({ commits, git }: Props) {
  const lanes = useMemo(() => assignLanes(commits), [commits])
  const ROW_HEIGHT = 72
  const LANE_WIDTH = 28
  const PADDING_LEFT = 16
  const CIRCLE_R = 6

  if (commits.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-gray-400 text-sm">
        暂无提交记录
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto">
      {commits.map((commit, i) => {
        const lane = lanes.get(commit.hash) ?? 0
        const x = PADDING_LEFT + lane * LANE_WIDTH
        const colorIdx = lane % LANE_COLORS.length
        const refs = commit.refs
          ? commit.refs.split(',').map(r => r.trim()).filter(Boolean)
          : []

        return (
          <div
            key={commit.hash}
            className="flex items-start hover:bg-gray-50 transition-colors cursor-pointer group"
            style={{ height: ROW_HEIGHT }}
            onClick={() => git.fetchCommitDiff(commit.hash)}
          >
            <div className="relative shrink-0" style={{ width: PADDING_LEFT + (Math.max(lane + 1, 2)) * LANE_WIDTH, height: ROW_HEIGHT }}>
              <svg width="100%" height="100%" className="absolute inset-0">
                {i < commits.length - 1 && (
                  <line
                    x1={x}
                    y1={ROW_HEIGHT / 2 + CIRCLE_R}
                    x2={x}
                    y2={ROW_HEIGHT}
                    className={LANE_COLORS[colorIdx]}
                    strokeWidth={2}
                  />
                )}
                <circle
                  cx={x}
                  cy={ROW_HEIGHT / 2}
                  r={CIRCLE_R}
                  className={FILL_COLORS[colorIdx]}
                />
                <circle
                  cx={x}
                  cy={ROW_HEIGHT / 2}
                  r={CIRCLE_R}
                  fill="white"
                  fillOpacity={0.3}
                />
              </svg>
            </div>

            <div className="flex-1 min-w-0 py-2 pr-4">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400 font-mono">{commit.hashAbbrev}</span>
                {refs.map(ref => (
                  <span
                    key={ref}
                    className={clsx(
                      'inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium',
                      ref.startsWith('tag:')
                        ? 'bg-yellow-50 text-yellow-700 border border-yellow-200'
                        : 'bg-green-50 text-green-700 border border-green-200'
                    )}
                  >
                    {ref}
                  </span>
                ))}
              </div>
              <p className="text-sm text-gray-800 font-medium truncate mt-0.5 group-hover:text-blue-700 transition-colors">
                {commit.message.split('\n')[0]}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-gray-500">{commit.authorName}</span>
                <span className="text-xs text-gray-400">
                  {formatDistanceToNow(new Date(commit.date), { addSuffix: true, locale: zhCN })}
                </span>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
