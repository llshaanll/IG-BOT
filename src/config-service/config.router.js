import { Router } from 'express';
import { getAllPosts, getPostWithRule, upsertRule, deleteRule } from './config.service.js';

const router = Router();

router.get('/posts', async (req, res) => {
  try {
    const posts = await getAllPosts();
    res.json(posts);
  } catch (err) {
    console.error('[Config] GET /posts error:', err.message);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

router.get('/posts/:id', async (req, res) => {
  try {
    const result = await getPostWithRule(req.params.id);
    if (!result.post) return res.status(404).json({ error: 'Post not found' });
    res.json(result);
  } catch (err) {
    console.error('[Config] GET /posts/:id error:', err.message);
    res.status(500).json({ error: 'Failed to fetch post' });
  }
});

router.post('/posts/:id/rule', async (req, res) => {
  try {
    const rule = await upsertRule(req.params.id, req.body);
    res.json(rule);
  } catch (err) {
    console.error('[Config] POST /posts/:id/rule error:', err.message);
    res.status(500).json({ error: 'Failed to save rule' });
  }
});

router.delete('/posts/:id/rule', async (req, res) => {
  try {
    await deleteRule(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error('[Config] DELETE /posts/:id/rule error:', err.message);
    res.status(500).json({ error: 'Failed to delete rule' });
  }
});

export default router;
