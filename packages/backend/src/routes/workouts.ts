import { Router, Response } from 'express';
import { z } from 'zod';
import { query, getClient } from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { Workout, WorkoutExercise } from '../types';

const router = Router();

const ExerciseSchema = z.object({
  name: z.string().min(1),
  sets: z.number().int().positive(),
  reps: z.number().int().positive(),
  weight: z.number().nonnegative().nullable().optional(),
});

const WorkoutSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  name: z.string().min(1),
  notes: z.string().max(1000).nullable().optional(),
  exercises: z.array(ExerciseSchema).min(1),
});

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  const workouts = await query<Workout>(
    'SELECT * FROM workouts WHERE user_id = $1 ORDER BY date DESC, created_at DESC',
    [req.user!.userId],
  );
  return res.json(workouts);
});

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  const parsed = WorkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Validation error', details: parsed.error.errors });
  }

  const { date, name, notes, exercises } = parsed.data;
  const client = await getClient();

  try {
    await client.query('BEGIN');

    const workoutResult = await client.query<Workout>(
      'INSERT INTO workouts (user_id, date, name, notes) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.user!.userId, date, name, notes ?? null],
    );
    const workout = workoutResult.rows[0];

    const insertedExercises: WorkoutExercise[] = [];
    for (const ex of exercises) {
      const exResult = await client.query<WorkoutExercise>(
        'INSERT INTO workout_exercises (workout_id, name, sets, reps, weight) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [workout.id, ex.name, ex.sets, ex.reps, ex.weight ?? null],
      );
      insertedExercises.push(exResult.rows[0]);
    }

    await client.query('COMMIT');
    return res.status(201).json({ ...workout, exercises: insertedExercises });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const workoutId = parseInt(req.params.id, 10);
  if (isNaN(workoutId)) {
    return res.status(400).json({ error: 'Invalid workout id' });
  }

  const [workout] = await query<Workout>(
    'SELECT * FROM workouts WHERE id = $1 AND user_id = $2',
    [workoutId, req.user!.userId],
  );
  if (!workout) {
    return res.status(404).json({ error: 'Workout not found' });
  }

  const exercises = await query<WorkoutExercise>(
    'SELECT * FROM workout_exercises WHERE workout_id = $1 ORDER BY id',
    [workoutId],
  );

  return res.json({ ...workout, exercises });
});

router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const workoutId = parseInt(req.params.id, 10);
  if (isNaN(workoutId)) {
    return res.status(400).json({ error: 'Invalid workout id' });
  }

  const result = await query<Workout>(
    'DELETE FROM workouts WHERE id = $1 AND user_id = $2 RETURNING id',
    [workoutId, req.user!.userId],
  );
  if (result.length === 0) {
    return res.status(404).json({ error: 'Workout not found' });
  }

  return res.status(204).send();
});

export default router;
