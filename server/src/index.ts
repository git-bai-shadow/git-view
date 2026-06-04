import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import chokidar, { type FSWatcher } from 'chokidar';
import { gitService } from './services/git.js';
import { translateError } from './utils/errors.js';
import createReposRouter from './routes/repos.js';
import createCommitsRouter from './routes/commits.js';
import createBranchesRouter from './routes/branches.js';
import createStagingRouter from './routes/staging.js';
import createRemotesRouter from './routes/remotes.js';
import createStashRouter from './routes/stash.js';
import createTagsRouter from './routes/tags.js';
import createDiffRouter from './routes/diff.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

const PORT = 3001;

app.use(cors());
app.use(express.json());

app.use('/api/repos', createReposRouter(gitService));
app.use('/api/commits', createCommitsRouter(gitService));
app.use('/api/branches', createBranchesRouter(gitService));
app.use('/api/staging', createStagingRouter(gitService));
app.use('/api/remotes', createRemotesRouter(gitService));
app.use('/api/stash', createStashRouter(gitService));
app.use('/api/tags', createTagsRouter(gitService));
app.use('/api/diff', createDiffRouter(gitService));

let watcher: FSWatcher | null = null;

function watchRepo(repoPath: string): void {
  if (watcher) {
    watcher.close();
  }
  watcher = chokidar.watch(repoPath, {
    ignored: [
      /(^|[\/\\])\.git[\/\\]/,
      /node_modules/,
    ],
    ignoreInitial: true,
    persistent: true,
  });

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  watcher.on('all', () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      io.emit('repo-changed');
    }, 300);
  });
}

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);
  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

const originalOpenRepo = gitService.openRepo.bind(gitService);
gitService.openRepo = async (path: string) => {
  await originalOpenRepo(path);
  watchRepo(path);
};

const originalInitRepo = gitService.initRepo.bind(gitService);
gitService.initRepo = async (path: string) => {
  await originalInitRepo(path);
  watchRepo(path);
};

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: translateError(err.message) });
});

httpServer.listen(PORT, () => {
  console.log(`git-view server running on http://localhost:${PORT}`);
});
