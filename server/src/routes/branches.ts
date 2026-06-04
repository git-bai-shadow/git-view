import { Router, Request, Response } from 'express';
import { translateError } from "../utils/errors.js";
import { GitService } from '../services/git.js';

export default function createBranchesRouter(gitService: GitService): Router {
  const router = Router();

  router.get('/', async (_req: Request, res: Response) => {
    try {
      const branches = await gitService.getBranches();
      res.json(branches);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/', async (req: Request, res: Response) => {
    try {
      const { name, startPoint } = req.body;
      if (!name) {
        res.status(400).json({ error: 'Branch name is required' });
        return;
      }
      await gitService.createBranch(name, startPoint);
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/checkout', async (req: Request, res: Response) => {
    try {
      const { name } = req.body;
      if (!name) {
        res.status(400).json({ error: 'Branch name is required' });
        return;
      }
      await gitService.checkoutBranch(name);
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.delete('/', async (req: Request, res: Response) => {
    try {
      const { name } = req.body;
      if (!name) {
        res.status(400).json({ error: 'Branch name is required' });
        return;
      }
      await gitService.deleteBranch(name);
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/merge', async (req: Request, res: Response) => {
    try {
      const { name } = req.body;
      if (!name) {
        res.status(400).json({ error: 'Branch name is required' });
        return;
      }
      const result = await gitService.mergeBranch(name);
      res.json({ success: true, result });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
}
