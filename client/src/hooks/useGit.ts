import { useState, useCallback, useEffect, useRef } from 'react'
import type { GitStatus, GitFile, GitCommit, GitBranch, GitStash, GitTag, BackendRepoStatus, BackendBranchInfo } from '../types'
import * as api from '../api/git'

function transformStatus(raw: BackendRepoStatus): GitStatus {
  const toFile = (f: { path: string; index: string; working_dir: string }, staged: boolean): GitFile => ({
    path: f.path,
    status: staged ? f.index : f.working_dir,
    staged,
  })
  return {
    staged: raw.staged.map(f => toFile(f, true)),
    unstaged: raw.unstaged.map(f => toFile(f, false)),
    untracked: raw.untracked.map(p => ({ path: p, status: '?', staged: false })),
    conflicted: raw.conflicted.map(p => ({ path: p, status: 'U', staged: false })),
  }
}

function transformBranches(raw: BackendBranchInfo): GitBranch[] {
  const branches: GitBranch[] = []
  for (const name of raw.locals) {
    branches.push({ name, current: name === raw.current })
  }
  for (const name of raw.remotes) {
    branches.push({ name, current: false, remote: name.split('/')[0] })
  }
  return branches
}

export function useGit() {
  const [currentRepo, setCurrentRepo] = useState<string | null>(null)
  const [status, setStatus] = useState<GitStatus>({ staged: [], unstaged: [], untracked: [], conflicted: [] })
  const [commits, setCommits] = useState<GitCommit[]>([])
  const [branches, setBranches] = useState<GitBranch[]>([])
  const [stash, setStash] = useState<GitStash[]>([])
  const [tags, setTags] = useState<GitTag[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [diff, setDiff] = useState<string>('')
  const [recentRepos, setRecentRepos] = useState<string[]>([])
  const mountedRef = useRef(true)

  useEffect(() => {
    return () => { mountedRef.current = false }
  }, [])

  const guard = useCallback(() => mountedRef.current, [])

  const withLoading = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    if (guard()) setLoading(true)
    if (guard()) setError(null)
    try {
      return await fn()
    } catch (e: any) {
      if (guard()) setError(e.message)
      throw e
    } finally {
      if (guard()) setLoading(false)
    }
  }, [guard])

  const refresh = useCallback(async () => {
    if (!currentRepo) return
    await withLoading(async () => {
      const [s, c, b, st, t] = await Promise.all([
        api.fetchStatus(),
        api.fetchCommits(),
        api.fetchBranches(),
        api.fetchStash(),
        api.fetchTags(),
      ])
      if (guard()) {
        setStatus(transformStatus(s))
        setCommits(c)
        setBranches(transformBranches(b))
        setStash(st)
        setTags(t)
      }
    })
  }, [currentRepo, withLoading, guard])

  useEffect(() => {
    if (currentRepo) refresh()
  }, [currentRepo, refresh])

  useEffect(() => {
    api.fetchRecentRepos().then(r => { if (guard()) setRecentRepos(r) }).catch(() => {})
  }, [guard])

  const open = useCallback(async (path: string) => {
    await withLoading(async () => {
      await api.openRepo(path)
    })
    setCurrentRepo(path)
    api.fetchRecentRepos().then(r => setRecentRepos(r)).catch(() => {})
  }, [withLoading])

  const clone = useCallback(async (url: string, destination: string) => {
    const result = await withLoading(async () => {
      return await api.cloneRepo(url, destination)
    })
    if (result) setCurrentRepo(result.path)
    api.fetchRecentRepos().then(r => setRecentRepos(r)).catch(() => {})
    return result
  }, [withLoading])

  const init = useCallback(async (path: string) => {
    await withLoading(async () => {
      await api.initRepo(path)
    })
    setCurrentRepo(path)
    api.fetchRecentRepos().then(r => setRecentRepos(r)).catch(() => {})
  }, [withLoading])

  const stage = useCallback(async (files: string[]) => {
    await withLoading(async () => {
      await api.stageFiles(files)
      const s = await api.fetchStatus()
      if (guard()) setStatus(transformStatus(s))
    })
  }, [withLoading, guard])

  const unstage = useCallback(async (files: string[]) => {
    await withLoading(async () => {
      await api.unstageFiles(files)
      const s = await api.fetchStatus()
      if (guard()) setStatus(transformStatus(s))
    })
  }, [withLoading, guard])

  const stageAllAction = useCallback(async () => {
    await withLoading(async () => {
      await api.stageAll()
      const s = await api.fetchStatus()
      if (guard()) setStatus(transformStatus(s))
    })
  }, [withLoading, guard])

  const unstageAllAction = useCallback(async () => {
    await withLoading(async () => {
      await api.unstageAll()
      const s = await api.fetchStatus()
      if (guard()) setStatus(transformStatus(s))
    })
  }, [withLoading, guard])

  const commit = useCallback(async (message: string, all = false) => {
    await withLoading(async () => {
      if (all) await api.stageAll()
      await api.commitChanges(message)
      await refresh()
    })
  }, [withLoading, refresh])

  const fetchDiffForFile = useCallback(async (file: string) => {
    if (guard()) setSelectedFile(file)
    await withLoading(async () => {
      const d = await api.getWorkingDiff(file)
      if (guard()) setDiff(d.diff)
    })
  }, [withLoading, guard])

  const fetchCommitDiffAction = useCallback(async (hash: string) => {
    await withLoading(async () => {
      const d = await api.fetchCommitDetail(hash)
      if (guard()) {
        setDiff(d.diff)
        setSelectedFile(null)
      }
    })
  }, [withLoading, guard])

  const createBranchAction = useCallback(async (name: string) => {
    await withLoading(async () => {
      await api.createBranch(name)
      const b = await api.fetchBranches()
      if (guard()) setBranches(transformBranches(b))
    })
  }, [withLoading, guard])

  const checkout = useCallback(async (name: string) => {
    await withLoading(async () => {
      await api.checkoutBranch(name)
      await refresh()
    })
  }, [withLoading, refresh])

  const deleteBranchAction = useCallback(async (name: string) => {
    await withLoading(async () => {
      await api.deleteBranch(name)
      const b = await api.fetchBranches()
      if (guard()) setBranches(transformBranches(b))
    })
  }, [withLoading, guard])

  const merge = useCallback(async (name: string) => {
    await withLoading(async () => {
      await api.mergeBranch(name)
      await refresh()
    })
  }, [withLoading, refresh])

  const doPull = useCallback(async () => {
    await withLoading(async () => {
      await api.pull()
      await refresh()
    })
  }, [withLoading, refresh])

  const doPush = useCallback(async () => {
    await withLoading(async () => {
      await api.push()
    })
  }, [withLoading])

  const doFetch = useCallback(async () => {
    await withLoading(async () => {
      await api.fetch_remotes()
      await refresh()
    })
  }, [withLoading, refresh])

  const createStash = useCallback(async (message?: string) => {
    await withLoading(async () => {
      await api.stashChanges(message)
      await refresh()
    })
  }, [withLoading, refresh])

  const applyStashAction = useCallback(async (index: number) => {
    await withLoading(async () => {
      await api.applyStash(index)
      await refresh()
    })
  }, [withLoading, refresh])

  const dropStashAction = useCallback(async (index: number) => {
    await withLoading(async () => {
      await api.dropStash(index)
      const s = await api.fetchStash()
      if (guard()) setStash(s)
    })
  }, [withLoading, guard])

  const createTagAction = useCallback(async (name: string, message?: string) => {
    await withLoading(async () => {
      await api.createTag(name, message)
      const t = await api.fetchTags()
      if (guard()) setTags(t)
    })
  }, [withLoading, guard])

  return {
    currentRepo,
    setCurrentRepo: open,
    status,
    commits,
    branches,
    stash,
    tags,
    loading,
    error,
    selectedFile,
    setSelectedFile: fetchDiffForFile,
    diff,
    recentRepos,
    refresh,
    open,
    clone,
    init,
    stage,
    unstage,
    stageAll: stageAllAction,
    unstageAll: unstageAllAction,
    commit,
    fetchDiffForFile,
    fetchCommitDiff: fetchCommitDiffAction,
    createBranch: createBranchAction,
    checkout,
    deleteBranch: deleteBranchAction,
    merge,
    pull: doPull,
    push: doPush,
    fetch: doFetch,
    createStash,
    applyStash: applyStashAction,
    dropStash: dropStashAction,
    createTag: createTagAction,
    closeRepo: () => {
      setCurrentRepo(null)
      setStatus({ staged: [], unstaged: [], untracked: [], conflicted: [] })
      setCommits([])
      setBranches([])
      setStash([])
      setTags([])
      setDiff('')
      setSelectedFile(null)
    },
  }
}

export type GitHook = ReturnType<typeof useGit>
