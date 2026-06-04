import { Router, Request, Response } from 'express';
import { translateError } from "../utils/errors.js";
import { GitService } from '../services/git.js';

export default function createCommitsRouter(gitService: GitService): Router {
  const router = Router();

  router.get('/', async (req: Request, res: Response) => {
    try {
      const maxCount = req.query.maxCount ? parseInt(req.query.maxCount as string, 10) : undefined;
      const commits = await gitService.getLog(maxCount);
      res.json(commits);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/diff', async (req: Request, res: Response) => {
    try {
      const file = req.query.file as string | undefined;
      const diff = await gitService.getDiff(file);
      res.json({ diff });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/:hash', async (req: Request, res: Response) => {
    try {
      const { hash } = req.params as { hash: string };
      const diff = await gitService.getCommitDiff(hash);
      const commits = await gitService.getLog(100);
      const commit = commits.find(c => c.hash === hash) ?? null;
      res.json({ commit, diff });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/', async (req: Request, res: Response) => {
    try {
      const { message } = req.body;
      if (!message) {
        res.status(400).json({ error: 'Commit message is required' });
        return;
      }
      const hash = await gitService.commit(message);
      res.json({ hash });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
}
