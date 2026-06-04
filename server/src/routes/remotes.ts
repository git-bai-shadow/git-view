import { Router, Request, Response } from 'express';
import { translateError } from "../utils/errors.js";
import { GitService } from '../services/git.js';

export default function createRemotesRouter(gitService: GitService): Router {
  const router = Router();

  router.post('/pull', async (_req: Request, res: Response) => {
    try {
      await gitService.pull();
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: translateError(err.message) });
    }
  });

  router.post('/push', async (req: Request, res: Response) => {
    try {
      const { remote, branch } = req.body;
      await gitService.push(remote, branch);
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: translateError(err.message) });
    }
  });

  router.post('/fetch', async (_req: Request, res: Response) => {
    try {
      await gitService.fetch();
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: translateError(err.message) });
    }
  });

  return router;
}
