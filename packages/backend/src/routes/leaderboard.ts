import { Router, Response } from 'express';
import { query } from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

interface LeaderboardEntry {
  user_id: number;
  display_name: string | null;
  workout_count: number;
  total_sets: number;
}

router.get('/', authenticate, async (_req: AuthRequest, res: Response) => {
  const rows = await query<LeaderboardEntry>(
    `SELECT
        u.id          AS user_id,
        u.display_name,
        COUNT(DISTINCT w.id)::int   AS workout_count,
        COALESCE(SUM(we.sets), 0)::int AS total_sets
      FROM users u
      LEFT JOIN workouts w ON w.user_id = u.id
      LEFT JOIN workout_exercises we ON we.workout_id = w.id
      GROUP BY u.id, u.display_name
      ORDER BY workout_count DESC, total_sets DESC
      LIMIT 50`,
  );

  return res.json(rows);
});

export default router;
