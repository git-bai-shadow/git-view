# Git View

> A visual Git operations tool — making version control as simple as a mouse click.

<p align="center">
  <img src="https://img.shields.io/badge/React-19-blue?logo=react" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-blue?logo=typescript" />
  <img src="https://img.shields.io/badge/Vite-6-purple?logo=vite" />
  <img src="https://img.shields.io/badge/Express-4-green?logo=express" />
  <img src="https://img.shields.io/badge/TailwindCSS-3-38bdf8?logo=tailwindcss" />
  <img src="https://img.shields.io/badge/License-MIT-yellow" />
</p>

**English** | [中文](README_zh.md)

## Why Git View?

Git CLI can be intimidating for beginners — `git add`, `git commit`, `git rebase`, `git merge --no-ff`... hard to remember and easy to get wrong. Git View turns all these operations into **visual buttons and panels**, so you can focus on your code instead of memorizing commands.

**Who it's for:**
- Git beginners — no commands to memorize, just click to manage versions
- Daily development — quickly view branch graphs, stage files, commit changes
- Team collaboration — intuitive branch management, merge conflicts at a glance

## Features

| Feature | Description |
|---------|-------------|
| Open / Clone / New Repo | Local paths, remote URL cloning, one-click initialization |
| Visual Commit History | SVG branch graph with colored branch lines + ref labels |
| File Staging | Stage/unstage files with batch operations and stage-all |
| Quick Commit | Inline commit box in sidebar — stage and commit in one place |
| Diff Viewer | Syntax-highlighted diff view: green for added, red for removed, gray for context |
| Branch Management | Create, switch, merge, delete branches with confirmation dialogs |
| Tag Management | Create tags, view all tags and their commits |
| Stash Management | Stash changes, apply, delete |
| Remote Operations | Pull / Push / Fetch |
| Recent Repos | Auto-records opened repos, one-click reopen |
| Drag & Drop | Drag a folder onto the page to open it |
| Folder Browser | Click to open native system folder picker |
| Keyboard Shortcuts | Ctrl+R to refresh repo data |
| Destructive Action Guard | Confirmation dialog before deleting branches or stashes |
| Localized Error Messages | All Git errors translated to friendly messages |

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org) >= 18
- [Git](https://git-scm.com) installed and added to PATH

### Install & Run

```bash
# Clone the repo
git clone https://github.com/your-username/git-view.git
cd git-view

# Install all dependencies
npm run install:all

# Start (frontend + backend concurrently)
npm run dev
```

After startup, the browser opens automatically at http://localhost:5173

### Windows One-Click Launch

Double-click `启动 Git View.bat` in the project root. Dependencies are installed automatically on first run.

## Project Structure

```
git-view/
├── client/                     # Frontend (React + TypeScript)
│   ├── src/
│   │   ├── api/git.ts         # API client wrapping all backend endpoints
│   │   ├── components/        # UI components
│   │   │   ├── Welcome.tsx    # Welcome page (open/clone/new repo)
│   │   │   ├── Layout.tsx     # Main layout (three resizable panes)
│   │   │   ├── Toolbar.tsx    # Top toolbar
│   │   │   ├── Sidebar.tsx    # Left file list + quick commit
│   │   │   ├── CommitGraph.tsx# Commit history graph (SVG)
│   │   │   ├── DiffViewer.tsx # Diff viewer
│   │   │   ├── BranchManager.tsx # Branch management
│   │   │   ├── StashView.tsx  # Stash management
│   │   │   ├── TagView.tsx    # Tag management
│   │   │   ├── CommitDialog.tsx  # Commit dialog
│   │   │   ├── ConfirmDialog.tsx # Confirmation dialog
│   │   │   ├── ErrorBoundary.tsx # Error boundary
│   │   │   └── Toast.tsx      # Toast notifications
│   │   ├── hooks/
│   │   │   ├── useGit.ts      # Core Git state management hook
│   │   │   ├── useToast.ts    # Toast notification hook
│   │   │   └── useKeyboard.ts # Keyboard shortcut hook
│   │   ├── types/index.ts     # TypeScript type definitions
│   │   ├── App.tsx            # Root component
│   │   └── index.css          # Global styles
│   ├── index.html
│   ├── vite.config.ts         # Vite config (with API proxy)
│   ├── tailwind.config.js
│   └── tsconfig.json
├── server/                     # Backend (Express + simple-git)
│   └── src/
│       ├── index.ts           # Express + Socket.IO server
│       ├── services/git.ts    # GitService wrapping all git operations
│       ├── routes/
│       │   ├── repos.ts       # Repo management (open/clone/init/folder picker)
│       │   ├── commits.ts     # Commit operations
│       │   ├── branches.ts    # Branch operations
│       │   ├── staging.ts     # Stage/unstage files
│       │   ├── remotes.ts     # Remote operations (pull/push/fetch)
│       │   ├── stash.ts       # Stash management
│       │   ├── tags.ts        # Tag management
│       │   └── diff.ts        # Diff viewer
│       └── utils/errors.ts    # Error message localization
├── package.json               # Root config (concurrently)
├── .gitignore
├── 启动 Git View.bat          # Windows one-click launch script
└── README.md
```

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React 19 + TypeScript | Component-based UI |
| Build Tool | Vite 6 | Dev HMR + production build |
| Styling | TailwindCSS 3 | Utility-first CSS |
| Icons | Lucide React | Beautiful SVG icons |
| Visualization | SVG (hand-drawn) | Commit graph |
| Backend | Express 4 | REST API |
| Git Operations | simple-git | Node.js Git wrapper |
| Realtime | Socket.IO | Auto-refresh on file changes |
| File Watcher | chokidar | Watch workspace changes |

## API Reference

<details>
<summary>Click to expand full API list</summary>

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/repos/recent` | Recent repos |
| POST | `/api/repos/open` | Open repo `{ path }` |
| POST | `/api/repos/clone` | Clone repo `{ url, destination }` |
| POST | `/api/repos/init` | Init repo `{ path }` |
| GET | `/api/repos/status` | Repo status (staged/modified/untracked/conflicts) |
| GET | `/api/repos/current` | Current repo path |
| GET | `/api/repos/pick-folder` | Open system folder picker |
| GET | `/api/commits` | Commit history `?maxCount=100` |
| GET | `/api/commits/:hash` | Commit detail + diff |
| GET | `/api/commits/diff` | Working tree diff `?file=xxx` |
| POST | `/api/commits` | Create commit `{ message }` |
| GET | `/api/branches` | Branch list |
| POST | `/api/branches` | Create branch `{ name }` |
| POST | `/api/branches/checkout` | Switch branch `{ name }` |
| DELETE | `/api/branches` | Delete branch `{ name }` |
| POST | `/api/branches/merge` | Merge branch `{ name }` |
| POST | `/api/staging/stage` | Stage files `{ files: [] }` |
| POST | `/api/staging/unstage` | Unstage `{ files: [] }` |
| POST | `/api/staging/stage-all` | Stage all |
| POST | `/api/staging/unstage-all` | Unstage all |
| POST | `/api/remotes/pull` | Pull |
| POST | `/api/remotes/push` | Push `{ remote?, branch? }` |
| POST | `/api/remotes/fetch` | Fetch remote updates |
| GET | `/api/stash` | Stash list |
| POST | `/api/stash` | Stash changes `{ message? }` |
| POST | `/api/stash/apply` | Apply stash `{ index }` |
| DELETE | `/api/stash` | Delete stash `{ index }` |
| GET | `/api/tags` | Tag list |
| POST | `/api/tags` | Create tag `{ name, message? }` |

</details>

## Design Philosophy

### Beginner-Friendly
- All Git error messages auto-translated to friendly text
- Dangerous actions (delete branch, delete stash) show confirmation dialogs
- Inline quick commit box in sidebar reduces steps
- Auto-records recently opened repos, click to reopen

### Low Barrier to Entry
- No Git commands to memorize
- Visual branch graph — see commit relationships at a glance
- Drag & drop folder to open repo
- Native system folder picker

### Modern UI
- TailwindCSS utility-first styling, clean and crisp
- Resizable three-pane layout
- Responsive interactions (hover effects, transitions)
- Lucide beautiful icons

## Development

```bash
# Frontend only (backend must be running)
npm run dev:client

# Backend only
npm run dev:server

# Production build
npm run build
```

## License

MIT
