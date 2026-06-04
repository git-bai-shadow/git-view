export interface GitFile {
  path: string
  status: string
  staged: boolean
}

export interface GitStatus {
  staged: GitFile[]
  unstaged: GitFile[]
  untracked: GitFile[]
  conflicted: GitFile[]
}

export interface GitCommit {
  hash: string
  hashAbbrev: string
  message: string
  authorName: string
  authorEmail: string
  date: string
  parents: string[]
  refs: string
}

export interface GitBranch {
  name: string
  current: boolean
  remote?: string
}

export interface GitStash {
  index: number
  message: string
}

export interface GitTag {
  name: string
  hash: string
}

export interface BackendBranchInfo {
  current: string
  locals: string[]
  remotes: string[]
}

export interface BackendStatusFile {
  path: string
  index: string
  working_dir: string
}

export interface BackendRepoStatus {
  staged: BackendStatusFile[]
  unstaged: BackendStatusFile[]
  untracked: string[]
  conflicted: string[]
}
