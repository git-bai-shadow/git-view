import { Router, Request, Response } from 'express';
import { translateError } from "../utils/errors.js";
import { GitService } from '../services/git.js';

export default function createDiffRouter(gitService: GitService): Router {
  const router = Router();

  router.get('/', async (req: Request, res: Response) => {
    try {
      const file = req.query.file as string | undefined;
      const diff = await gitService.getDiff(file);
      res.json({ diff });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.get('/commit/:hash', async (req: Request, res: Response) => {
    try {
      const { hash } = req.params as { hash: string };
      const diff = await gitService.getCommitDiff(hash);
      res.json({ diff });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
}
