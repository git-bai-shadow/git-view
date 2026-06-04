import type { GitCommit, BackendRepoStatus, BackendBranchInfo, GitStash, GitTag } from '../types'

const BASE = '/api'

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(body.error || `请求失败: ${res.status}`)
  }
  return res.json()
}

// Repos
export function fetchRecentRepos(): Promise<string[]> {
  return request<{ repos: string[] }>('/repos/recent').then(r => r.repos)
}

export function pickFolder(): Promise<string | null> {
  return request<{ path: string | null }>('/repos/pick-folder').then(r => r.path)
}

export function openRepo(path: string): Promise<{ path: string }> {
  return request('/repos/open', { method: 'POST', body: JSON.stringify({ path }) })
}

export function cloneRepo(url: string, destination: string): Promise<{ path: string }> {
  return request('/repos/clone', { method: 'POST', body: JSON.stringify({ url, destination }) })
}

export function initRepo(path: string): Promise<{ path: string }> {
  return request('/repos/init', { method: 'POST', body: JSON.stringify({ path }) })
}

// Status
export function fetchStatus(): Promise<BackendRepoStatus> {
  return request('/repos/status')
}

// Commits
export function fetchCommits(maxCount = 100): Promise<GitCommit[]> {
  return request(`/commits?maxCount=${maxCount}`)
}

export function commitChanges(message: string): Promise<{ hash: string }> {
  return request('/commits', { method: 'POST', body: JSON.stringify({ message }) })
}

export function fetchCommitDetail(hash: string): Promise<{ commit: GitCommit | null; diff: string }> {
  return request(`/commits/${hash}`)
}

export function getWorkingDiff(file?: string): Promise<{ diff: string }> {
  const qs = file ? `?file=${encodeURIComponent(file)}` : ''
  return request(`/commits/diff${qs}`)
}

// Branches
export function fetchBranches(): Promise<BackendBranchInfo> {
  return request('/branches')
}

export function createBranch(name: string): Promise<void> {
  return request('/branches', { method: 'POST', body: JSON.stringify({ name }) })
}

export function checkoutBranch(name: string): Promise<void> {
  return request('/branches/checkout', { method: 'POST', body: JSON.stringify({ name }) })
}

export function deleteBranch(name: string): Promise<void> {
  return request('/branches', { method: 'DELETE', body: JSON.stringify({ name }) })
}

export function mergeBranch(name: string): Promise<{ success: boolean; result: string }> {
  return request('/branches/merge', { method: 'POST', body: JSON.stringify({ name }) })
}

// Staging
export function stageFiles(files: string[]): Promise<void> {
  return request('/staging/stage', { method: 'POST', body: JSON.stringify({ files }) })
}

export function unstageFiles(files: string[]): Promise<void> {
  return request('/staging/unstage', { method: 'POST', body: JSON.stringify({ files }) })
}

export function stageAll(): Promise<void> {
  return request('/staging/stage-all', { method: 'POST' })
}

export function unstageAll(): Promise<void> {
  return request('/staging/unstage-all', { method: 'POST' })
}

// Remotes
export function pull(): Promise<void> {
  return request('/remotes/pull', { method: 'POST' })
}

export function push(): Promise<void> {
  return request('/remotes/push', { method: 'POST' })
}

export function fetch_remotes(): Promise<void> {
  return request('/remotes/fetch', { method: 'POST' })
}

// Stash
export function fetchStash(): Promise<GitStash[]> {
  return request('/stash')
}

export function stashChanges(message?: string): Promise<void> {
  return request('/stash', { method: 'POST', body: JSON.stringify({ message }) })
}

export function applyStash(index: number): Promise<void> {
  return request('/stash/apply', { method: 'POST', body: JSON.stringify({ index }) })
}

export function dropStash(index: number): Promise<void> {
  return request('/stash', { method: 'DELETE', body: JSON.stringify({ index }) })
}

// Tags
export function fetchTags(): Promise<GitTag[]> {
  return request('/tags')
}

export function createTag(name: string, message?: string): Promise<void> {
  return request('/tags', { method: 'POST', body: JSON.stringify({ name, message }) })
}
