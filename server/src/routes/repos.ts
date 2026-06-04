import { Router, Request, Response } from 'express';
import { execFile } from 'child_process';
import { GitService } from '../services/git.js';
import { translateError } from '../utils/errors.js';

export default function createReposRouter(gitService: GitService): Router {
  const router = Router();

  router.get('/pick-folder', (_req: Request, res: Response) => {
    const ps = [
      'Add-Type -AssemblyName System.Windows.Forms',
      '$f = New-Object System.Windows.Forms.FolderBrowserDialog',
      '$f.Description = "选择 Git 仓库文件夹"',
      '$f.ShowNewFolderButton = $true',
      'if ($f.ShowDialog() -eq "OK") { Write-Output $f.SelectedPath }',
    ].join('; ');
    execFile('powershell', ['-NoProfile', '-Command', ps], { timeout: 60000 }, (err, stdout) => {
      const selected = stdout.trim();
      if (!selected) {
        res.json({ path: null });
        return;
      }
      res.json({ path: selected });
    });
  });

  router.get('/recent', async (_req: Request, res: Response) => {
    try {
      const repos = gitService.getRecentRepos();
      res.json({ repos });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/open', async (req: Request, res: Response) => {
    try {
      const { path } = req.body;
      if (!path) {
        res.status(400).json({ error: 'Path is required' });
        return;
      }
      await gitService.openRepo(path);
      res.json({ success: true, path });
    } catch (err: any) {
      res.status(400).json({ error: translateError(err.message) });
    }
  });

  router.post('/clone', async (req: Request, res: Response) => {
    try {
      const { url, destination } = req.body;
      if (!url || !destination) {
        res.status(400).json({ error: 'URL and destination are required' });
        return;
      }
      await gitService.clone(url, destination);
      res.json({ success: true, path: destination });
    } catch (err: any) {
      res.status(400).json({ error: translateError(err.message) });
    }
  });

  router.get('/status', async (_req: Request, res: Response) => {
    try {
      const status = await gitService.getStatus();
      res.json(status);
    } catch (err: any) {
      res.status(400).json({ error: translateError(err.message) });
    }
  });

  router.post('/init', async (req: Request, res: Response) => {
    try {
      const { path } = req.body;
      if (!path) {
        res.status(400).json({ error: 'Path is required' });
        return;
      }
      await gitService.initRepo(path);
      res.json({ success: true, path });
    } catch (err: any) {
      res.status(400).json({ error: translateError(err.message) });
    }
  });

  router.get('/current', (_req: Request, res: Response) => {
    const path = gitService.getCurrentRepoPath();
    res.json({ path });
  });

  return router;
}
