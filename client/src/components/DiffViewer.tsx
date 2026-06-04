import { useMemo } from 'react'

interface Props {
  diff: string
}

interface DiffLine {
  type: 'add' | 'del' | 'context' | 'header' | 'hunk'
  content: string
}

interface DiffFile {
  name: string
  lines: DiffLine[]
}

function parseDiff(raw: string): DiffFile[] {
  if (!raw) return []
  const files: DiffFile[] = []
  const parts = raw.split(/^(?=diff --git )/m)

  for (const part of parts) {
    if (!part.trim()) continue
    const nameMatch = part.match(/^diff --git a\/(.+?) b\/(.+)/m)
    const name = nameMatch ? nameMatch[2] : 'unknown'
    const lines: DiffLine[] = []

    for (const line of part.split('\n')) {
      if (line.startsWith('diff --git') || line.startsWith('index ') || line.startsWith('new file') || line.startsWith('deleted file') || line.startsWith('similarity') || line.startsWith('rename')) {
        continue
      }
      if (line.startsWith('---') || line.startsWith('+++')) {
        lines.push({ type: 'header', content: line })
      } else if (line.startsWith('@@')) {
        lines.push({ type: 'hunk', content: line })
      } else if (line.startsWith('+')) {
        lines.push({ type: 'add', content: line })
      } else if (line.startsWith('-')) {
        lines.push({ type: 'del', content: line })
      } else {
        lines.push({ type: 'context', content: line })
      }
    }
    files.push({ name, lines })
  }
  return files
}

export default function DiffViewer({ diff }: Props) {
  const files = useMemo(() => parseDiff(diff), [diff])

  if (!diff) {
    return (
      <div className="h-full flex items-center justify-center text-gray-400 text-sm">
        选择文件查看差异
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto font-mono text-xs leading-5 bg-white">
      {files.map((file, fi) => (
        <div key={fi}>
          <div className="sticky top-0 z-10 bg-gray-100 border-b border-gray-200 px-4 py-2">
            <span className="font-semibold text-gray-700">{file.name}</span>
          </div>
          <div>
            {file.lines.map((line, li) => (
              <DiffLine key={li} line={line} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function DiffLine({ line }: { line: DiffLine }) {
  const classes = {
    add: 'bg-green-50 text-green-800',
    del: 'bg-red-50 text-red-800',
    context: '',
    header: 'bg-gray-50 text-gray-500 font-semibold',
    hunk: 'bg-blue-50 text-blue-600 font-semibold',
  }

  return (
    <div className={classes[line.type]}>
      <span className="inline-block w-10 text-right pr-3 text-gray-400 select-none shrink-0">
        {line.type === 'add' ? '+' : line.type === 'del' ? '-' : line.type === 'hunk' ? '@' : ' '}
      </span>
      <span className="whitespace-pre">{line.content}</span>
    </div>
  )
}
