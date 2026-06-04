# Git View

> 可视化 Git 操作工具 — 让版本控制像用鼠标点一点一样简单。

<p align="center">
  <img src="https://img.shields.io/badge/React-19-blue?logo=react" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-blue?logo=typescript" />
  <img src="https://img.shields.io/badge/Vite-6-purple?logo=vite" />
  <img src="https://img.shields.io/badge/Express-4-green?logo=express" />
  <img src="https://img.shields.io/badge/TailwindCSS-3-38bdf8?logo=tailwindcss" />
  <img src="https://img.shields.io/badge/License-MIT-yellow" />
</p>

[English](README.md) | **中文**

## 为什么需要 Git View？

Git 命令行对新手来说门槛很高 — `git add`、`git commit`、`git rebase`、`git merge --no-ff`……记不住也容易出错。Git View 把这些操作全部变成**可视化的按钮和面板**，让你专注于代码而不是背命令。

**适合人群：**
- Git 新手 — 不用记命令，点点鼠标就能完成版本管理
- 日常开发 — 快速查看分支图、暂存文件、提交更改
- 团队协作 — 直观的分支管理，合并冲突一目了然

## 功能一览

| 功能 | 说明 |
|------|------|
| 📂 **打开/克隆/新建仓库** | 支持本地路径、远程 URL 克隆、一键初始化 |
| 🌿 **可视化提交历史** | SVG 绘制分支图谱，彩色分支线 + ref 标签 |
| 📋 **文件暂存管理** | 暂存/取消暂存，支持批量操作，一键暂存全部 |
| ✏️ **快速提交** | 侧边栏顶部内嵌提交框，暂存后直接输入信息提交 |
| 🔍 **差异查看器** | 语法高亮的 diff 视图，新增绿色/删除红色/上下文灰色 |
| 🌳 **分支管理** | 创建、切换、合并、删除分支，带确认对话框防误操作 |
| 🏷️ **标签管理** | 创建标签，查看所有标签及对应 commit |
| 📦 **暂存管理** | Stash 暂存更改、恢复、删除 |
| ☁️ **远程操作** | Pull / Push / Fetch |
| 🏠 **最近仓库** | 自动记录打开过的仓库，一键重新打开 |
| 🖱️ **拖放打开** | 直接把文件夹拖到页面上打开 |
| 📁 **文件夹浏览** | 点击按钮打开系统原生文件夹选择器 |
| ⌨️ **快捷键** | Ctrl+R 刷新仓库数据 |
| 🛡️ **误操作保护** | 删除分支、删除暂存前弹出确认对话框 |
| 💬 **中文错误提示** | 所有 Git 错误自动翻译为友好的中文提示 |

## 快速开始

### 环境要求

- [Node.js](https://nodejs.org) >= 18
- [Git](https://git-scm.com) 已安装并加入 PATH

### 安装与启动

```bash
# 克隆仓库
git clone https://github.com/你的用户名/git-view.git
cd git-view

# 安装依赖
npm run install:all

# 启动（前后端同时运行）
npm run dev
```

启动后浏览器自动打开 http://localhost:5173

### Windows 一键启动

双击项目根目录下的 `启动 Git View.bat` 即可，首次运行会自动安装依赖。

## 项目结构

```
git-view/
├── client/                     # 前端 (React + TypeScript)
│   ├── src/
│   │   ├── api/git.ts         # API 客户端，封装所有后端接口
│   │   ├── components/        # UI 组件
│   │   │   ├── Welcome.tsx    # 欢迎页（打开/克隆/新建仓库）
│   │   │   ├── Layout.tsx     # 主布局（三栏可拖拽调整）
│   │   │   ├── Toolbar.tsx    # 顶部工具栏
│   │   │   ├── Sidebar.tsx    # 左侧文件列表 + 快速提交
│   │   │   ├── CommitGraph.tsx# 提交历史图（SVG 可视化）
│   │   │   ├── DiffViewer.tsx # diff 差异查看器
│   │   │   ├── BranchManager.tsx # 分支管理
│   │   │   ├── StashView.tsx  # 暂存管理
│   │   │   ├── TagView.tsx    # 标签管理
│   │   │   ├── CommitDialog.tsx  # 提交对话框
│   │   │   ├── ConfirmDialog.tsx # 确认对话框（防误操作）
│   │   │   ├── ErrorBoundary.tsx # 错误边界
│   │   │   └── Toast.tsx      # 通知提示
│   │   ├── hooks/
│   │   │   ├── useGit.ts      # Git 状态管理核心 hook
│   │   │   ├── useToast.ts    # 通知 hook
│   │   │   └── useKeyboard.ts # 快捷键 hook
│   │   ├── types/index.ts     # TypeScript 类型定义
│   │   ├── App.tsx            # 根组件
│   │   └── index.css          # 全局样式
│   ├── index.html
│   ├── vite.config.ts         # Vite 配置（含 API 代理）
│   ├── tailwind.config.js
│   └── tsconfig.json
├── server/                     # 后端 (Express + simple-git)
│   └── src/
│       ├── index.ts           # Express + Socket.IO 服务器
│       ├── services/git.ts    # GitService 封装所有 git 操作
│       ├── routes/
│       │   ├── repos.ts       # 仓库管理（打开/克隆/初始化/文件夹选择）
│       │   ├── commits.ts     # 提交操作
│       │   ├── branches.ts    # 分支操作
│       │   ├── staging.ts     # 暂存/取消暂存
│       │   ├── remotes.ts     # 远程操作（pull/push/fetch）
│       │   ├── stash.ts       # 暂存管理
│       │   ├── tags.ts        # 标签管理
│       │   └── diff.ts        # 差异查看
│       └── utils/errors.ts    # 错误信息中文翻译
├── package.json               # 根配置（concurrently）
├── .gitignore
├── 启动 Git View.bat          # Windows 一键启动脚本
└── README.md
```

## 技术栈

| 层级 | 技术 | 用途 |
|------|------|------|
| 前端框架 | React 19 + TypeScript | 组件化 UI |
| 构建工具 | Vite 6 | 开发热更新 + 生产构建 |
| 样式 | TailwindCSS 3 | 原子化 CSS |
| 图标 | Lucide React | 精美的 SVG 图标 |
| 可视化 | SVG (手绘) | 提交图谱 |
| 后端框架 | Express 4 | REST API |
| Git 操作 | simple-git | Node.js Git 封装 |
| 实时通信 | Socket.IO | 文件变更自动刷新 |
| 文件监听 | chokidar | 监听工作区变化 |

## API 接口

<details>
<summary>点击展开完整 API 列表</summary>

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/repos/recent` | 最近打开的仓库 |
| POST | `/api/repos/open` | 打开仓库 `{ path }` |
| POST | `/api/repos/clone` | 克隆仓库 `{ url, destination }` |
| POST | `/api/repos/init` | 初始化仓库 `{ path }` |
| GET | `/api/repos/status` | 仓库状态（暂存/修改/未跟踪/冲突） |
| GET | `/api/repos/current` | 当前仓库路径 |
| GET | `/api/repos/pick-folder` | 打开系统文件夹选择器 |
| GET | `/api/commits` | 提交历史 `?maxCount=100` |
| GET | `/api/commits/:hash` | 提交详情 + diff |
| GET | `/api/commits/diff` | 工作区差异 `?file=xxx` |
| POST | `/api/commits` | 创建提交 `{ message }` |
| GET | `/api/branches` | 分支列表 |
| POST | `/api/branches` | 创建分支 `{ name }` |
| POST | `/api/branches/checkout` | 切换分支 `{ name }` |
| DELETE | `/api/branches` | 删除分支 `{ name }` |
| POST | `/api/branches/merge` | 合并分支 `{ name }` |
| POST | `/api/staging/stage` | 暂存文件 `{ files: [] }` |
| POST | `/api/staging/unstage` | 取消暂存 `{ files: [] }` |
| POST | `/api/staging/stage-all` | 暂存全部 |
| POST | `/api/staging/unstage-all` | 取消暂存全部 |
| POST | `/api/remotes/pull` | 拉取 |
| POST | `/api/remotes/push` | 推送 `{ remote?, branch? }` |
| POST | `/api/remotes/fetch` | 获取远程更新 |
| GET | `/api/stash` | 暂存列表 |
| POST | `/api/stash` | 暂存更改 `{ message? }` |
| POST | `/api/stash/apply` | 应用暂存 `{ index }` |
| DELETE | `/api/stash` | 删除暂存 `{ index }` |
| GET | `/api/tags` | 标签列表 |
| POST | `/api/tags` | 创建标签 `{ name, message? }` |

</details>

## 设计理念

### 新手友好
- 所有 Git 错误信息自动翻译为中文
- 危险操作（删除分支、删除暂存）弹出确认对话框
- 侧边栏内嵌快速提交框，减少操作步骤
- 最近打开的仓库自动记录，点击即打开

### 操作低门槛
- 不需要记任何 Git 命令
- 可视化分支图谱，一眼看清提交关系
- 拖放文件夹打开仓库
- 系统原生文件夹选择器

### 现代化 UI
- TailwindCSS 原子化样式，干净清爽
- 可拖拽调整的三栏布局
- 响应式交互（hover 效果、过渡动画）
- Lucide 精美图标

## 开发

```bash
# 仅启动前端（需要后端已在运行）
npm run dev:client

# 仅启动后端
npm run dev:server

# 生产构建
npm run build
```

## License

MIT
