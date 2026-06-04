import { Router, Request, Response } from 'express';
import { translateError } from "../utils/errors.js";
import { GitService } from '../services/git.js';

export default function createStashRouter(gitService: GitService): Router {
  const router = Router();

  router.get('/', async (_req: Request, res: Response) => {
    try {
      const stashList = await gitService.getStashList();
      res.json(stashList);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/', async (req: Request, res: Response) => {
    try {
      const { message } = req.body;
      await gitService.stashChanges(message);
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/apply', async (req: Request, res: Response) => {
    try {
      const { index } = req.body;
      if (index === undefined) {
        res.status(400).json({ error: 'Stash index is required' });
        return;
      }
      await gitService.applyStash(index);
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.delete('/', async (req: Request, res: Response) => {
    try {
      const { index } = req.body;
      if (index === undefined) {
        res.status(400).json({ error: 'Stash index is required' });
        return;
      }
      await gitService.dropStash(index);
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
}
