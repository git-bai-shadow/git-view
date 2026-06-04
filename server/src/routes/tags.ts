import { Router, Request, Response } from 'express';
import { translateError } from "../utils/errors.js";
import { GitService } from '../services/git.js';

export default function createTagsRouter(gitService: GitService): Router {
  const router = Router();

  router.get('/', async (_req: Request, res: Response) => {
    try {
      const tags = await gitService.getTags();
      res.json(tags);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  router.post('/', async (req: Request, res: Response) => {
    try {
      const { name, message } = req.body;
      if (!name) {
        res.status(400).json({ error: 'Tag name is required' });
        return;
      }
      await gitService.createTag(name, message);
      res.json({ success: true });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
}
