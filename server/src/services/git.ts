import simpleGit, { SimpleGit, StatusResult } from 'simple-git';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

export interface StatusFile {
  path: string;
  index: string;
  working_dir: string;
}

export interface RepoStatus {
  staged: StatusFile[];
  unstaged: StatusFile[];
  untracked: string[];
  conflicted: string[];
}

export interface CommitInfo {
  hash: string;
  hashAbbrev: string;
  message: string;
  authorName: string;
  authorEmail: string;
  date: string;
  parents: string[];
  refs: string;
}

export interface BranchInfo {
  current: string;
  locals: string[];
  remotes: string[];
}

export interface StashEntry {
  index: number;
  message: string;
  date: string;
}

export interface TagInfo {
  name: string;
  hash: string;
}

const RECENT_REPOS_PATH = join(homedir(), '.git-view-recent.json');

export class GitService {
  private git: SimpleGit | null = null;
  private currentRepoPath: string | null = null;

  getRecentRepos(): string[] {
    try {
      if (!existsSync(RECENT_REPOS_PATH)) return [];
      const data = readFileSync(RECENT_REPOS_PATH, 'utf-8');
      return JSON.parse(data) as string[];
    } catch {
      return [];
    }
  }

  addRecentRepo(repoPath: string): void {
    const repos = this.getRecentRepos().filter(r => r !== repoPath);
    repos.unshift(repoPath);
    const trimmed = repos.slice(0, 20);
    writeFileSync(RECENT_REPOS_PATH, JSON.stringify(trimmed, null, 2), 'utf-8');
  }

  async openRepo(repoPath: string): Promise<void> {
    if (!existsSync(repoPath)) {
      throw new Error(`路径不存在: ${repoPath}`);
    }
    const git = simpleGit(repoPath);
    const isRepo = await git.checkIsRepo();
    if (!isRepo) {
      throw new Error(`该路径不是 Git 仓库: ${repoPath}`);
    }
    this.git = git;
    this.currentRepoPath = repoPath;
    this.addRecentRepo(repoPath);
  }

  async initRepo(repoPath: string): Promise<void> {
    if (!existsSync(repoPath)) {
      mkdirSync(repoPath, { recursive: true });
    }
    const git = simpleGit(repoPath);
    await git.init();
    this.git = git;
    this.currentRepoPath = repoPath;
    this.addRecentRepo(repoPath);
  }

  getCurrentRepoPath(): string | null {
    return this.currentRepoPath;
  }

  private requireRepo(): SimpleGit {
    if (!this.git) throw new Error('No repository opened');
    return this.git;
  }

  async getStatus(): Promise<RepoStatus> {
    const git = this.requireRepo();
    const status: StatusResult = await git.status();

    const staged: StatusFile[] = [];
    const unstaged: StatusFile[] = [];

    for (const file of status.files) {
      if (file.index !== ' ' && file.index !== '?') {
        staged.push({ path: file.path, index: file.index, working_dir: file.working_dir });
      }
      if (file.working_dir !== ' ' && file.working_dir !== '?') {
        unstaged.push({ path: file.path, index: file.index, working_dir: file.working_dir });
      }
    }

    return {
      staged,
      unstaged,
      untracked: status.not_added,
      conflicted: status.conflicted,
    };
  }

  async getLog(maxCount?: number): Promise<CommitInfo[]> {
    const git = this.requireRepo();
    const format = '%H%n%h%n%P%n%s%n%an%n%ae%n%ai%n%D%n---END---';
    const args = ['log', `--pretty=format:${format}`];
    if (maxCount) args.push(`--max-count=${maxCount}`);

    const raw = await git.raw(args);
    const blocks = raw.split('---END---').filter(b => b.trim());

    return blocks.map(block => {
      const lines = block.trim().split('\n');
      return {
        hash: lines[0] || '',
        hashAbbrev: lines[1] || '',
        parents: lines[2] ? lines[2].split(' ').filter(Boolean) : [],
        message: lines[3] || '',
        authorName: lines[4] || '',
        authorEmail: lines[5] || '',
        date: lines[6] || '',
        refs: lines[7] || '',
      };
    });
  }

  async getBranches(): Promise<BranchInfo> {
    const git = this.requireRepo();
    const branchSummary = await git.branchLocal();
    const allBranches = await git.branch(['-a']);

    const locals: string[] = [];
    const remotes: string[] = [];

    for (const branch of allBranches.all) {
      if (branch.startsWith('remotes/')) {
        remotes.push(branch.replace('remotes/', ''));
      } else if (!branch.includes('HEAD')) {
        locals.push(branch);
      }
    }

    return {
      current: branchSummary.current,
      locals,
      remotes,
    };
  }

  async createBranch(name: string, startPoint?: string): Promise<void> {
    const git = this.requireRepo();
    if (startPoint) {
      await git.checkout(['-b', name, startPoint]);
    } else {
      await git.checkoutLocalBranch(name);
    }
  }

  async checkoutBranch(name: string): Promise<void> {
    const git = this.requireRepo();
    await git.checkout(name);
  }

  async deleteBranch(name: string): Promise<void> {
    const git = this.requireRepo();
    await git.deleteLocalBranch(name);
  }

  async mergeBranch(name: string): Promise<string> {
    const git = this.requireRepo();
    const result = await git.merge([name]);
    return result.result;
  }

  async stageFiles(files: string[]): Promise<void> {
    const git = this.requireRepo();
    await git.add(files);
  }

  async unstageFiles(files: string[]): Promise<void> {
    const git = this.requireRepo();
    await git.reset(['HEAD', ...files]);
  }

  async stageAll(): Promise<void> {
    const git = this.requireRepo();
    await git.add('.');
  }

  async unstageAll(): Promise<void> {
    const git = this.requireRepo();
    await git.reset(['HEAD']);
  }

  async commit(message: string): Promise<string> {
    const git = this.requireRepo();
    const result = await git.commit(message);
    return result.commit;
  }

  async getDiff(file?: string): Promise<string> {
    const git = this.requireRepo();
    if (file) {
      return git.diff([file]);
    }
    return git.diff();
  }

  async getStashList(): Promise<StashEntry[]> {
    const git = this.requireRepo();
    const raw = await git.raw(['stash', 'list']);
    if (!raw.trim()) return [];
    return raw.trim().split('\n').filter(Boolean).map((line, index) => {
      const msgMatch = line.match(/On .+:\s*(.*)/);
      return {
        index,
        message: msgMatch ? msgMatch[1] : line,
        date: '',
      };
    });
  }

  async stashChanges(message?: string): Promise<void> {
    const git = this.requireRepo();
    const args = ['stash', 'push', '-u'];
    if (message) args.push('-m', message);
    const result = await git.raw(args);
    if (result.includes('No local changes')) {
      throw new Error('没有可暂存的更改');
    }
  }

  async applyStash(index: number): Promise<void> {
    const git = this.requireRepo();
    await git.raw(['stash', 'apply', `stash@{${index}}`]);
  }

  async dropStash(index: number): Promise<void> {
    const git = this.requireRepo();
    await git.raw(['stash', 'drop', `stash@{${index}}`]);
  }

  async getTags(): Promise<TagInfo[]> {
    const git = this.requireRepo();
    const raw = await git.raw(['tag', '-l', '--format=%(refname:short)%(objectname:short)']);
    if (!raw.trim()) return [];
    return raw.trim().split('\n').filter(Boolean).map(line => {
      const name = line.substring(0, line.length - 7);
      const hash = line.substring(line.length - 7);
      return { name, hash };
    });
  }

  async createTag(name: string, message?: string): Promise<void> {
    const git = this.requireRepo();
    if (message) {
      await git.addAnnotatedTag(name, message);
    } else {
      await git.addTag(name);
    }
  }

  async clone(url: string, destination: string): Promise<void> {
    const git = simpleGit();
    await git.clone(url, destination);
    await this.openRepo(destination);
  }

  async pull(): Promise<void> {
    const git = this.requireRepo();
    await git.pull();
  }

  async push(remote?: string, branch?: string): Promise<void> {
    const git = this.requireRepo();
    if (remote && branch) {
      await git.push(remote, branch);
    } else if (remote) {
      await git.push(remote);
    } else {
      await git.push();
    }
  }

  async fetch(): Promise<void> {
    const git = this.requireRepo();
    await git.fetch();
  }

  async getFileContent(filePath: string, ref?: string): Promise<string> {
    const git = this.requireRepo();
    if (ref) {
      return git.show([`${ref}:${filePath}`]);
    }
    return git.show([`HEAD:${filePath}`]);
  }

  async getCommitDiff(hash: string): Promise<string> {
    const git = this.requireRepo();
    try {
      return await git.diff([`${hash}~1`, hash]);
    } catch {
      // Initial commit - diff against empty tree
      return await git.diff(['--diff-filter=A', hash]);
    }
  }
}

export const gitService = new GitService();
