import { Router, Response } from 'express';
import { z } from 'zod';
import { query } from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { User } from '../types';

const router = Router();

const UpdateProfileSchema = z.object({
  display_name: z.string().min(1).optional(),
  bio: z.string().max(500).optional(),
});

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const [user] = await query<Omit<User, 'password_hash'>>(
    'SELECT id, email, display_name, bio, created_at FROM users WHERE id = $1',
    [req.user!.userId],
  );
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json(user);
});

router.put('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const parsed = UpdateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation error', details: parsed.error.errors });
  }

  const { display_name, bio } = parsed.data;
  const [user] = await query<Omit<User, 'password_hash'>>(
    `UPDATE users
        SET display_name = COALESCE($1, display_name),
            bio         = COALESCE($2, bio)
      WHERE id = $3
  RETURNING id, email, display_name, bio, created_at`,
    [display_name ?? null, bio ?? null, req.user!.userId],
  );

  return res.json(user);
});

router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const userId = parseInt(req.params.id, 10);
  if (isNaN(userId)) {
    return res.status(400).json({ error: 'Invalid user id' });
  }

  const [user] = await query<Omit<User, 'password_hash' | 'email'>>(
    'SELECT id, display_name, bio, created_at FROM users WHERE id = $1',
    [userId],
  );
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json(user);
});

export default router;
