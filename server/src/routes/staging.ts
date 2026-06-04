import { Router, Request, Response } from 'express';
import { translateError } from "../utils/errors.js";
import { GitService } from '../services/git.js';

export default function createStagingRouter(gitService: GitService): Router {
  const router = Router();

  router.post('/stage', async (req: Request, res: Response) => {
    try {
      const { files } = req.body;
      if (!Array.isArray(files) || files.length === 0) {
        res.status(400).json({ error: 'Files array is required' });
        return;
      }
      await gitService.stageFiles(files);
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/unstage', async (req: Request, res: Response) => {
    try {
      const { files } = req.body;
      if (!Array.isArray(files) || files.length === 0) {
        res.status(400).json({ error: 'Files array is required' });
        return;
      }
      await gitService.unstageFiles(files);
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/stage-all', async (_req: Request, res: Response) => {
    try {
      await gitService.stageAll();
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/unstage-all', async (_req: Request, res: Response) => {
    try {
      await gitService.unstageAll();
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
}
