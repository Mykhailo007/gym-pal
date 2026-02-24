import bcrypt from 'bcrypt';
import { pool } from '../src/db';

async function seed() {
  const client = await pool.connect();
  try {
    const passwordHash = await bcrypt.hash('password123', 12);

    const userResult = await client.query(
      `INSERT INTO users (email, password_hash, display_name, bio)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO UPDATE SET display_name = EXCLUDED.display_name
         RETURNING id`,
      ['demo@gympal.dev', passwordHash, 'Demo User', 'I love lifting!'],
    );
    const userId: number = userResult.rows[0].id;

    const workoutResult = await client.query(
      `INSERT INTO workouts (user_id, date, name, notes)
         VALUES ($1, CURRENT_DATE, $2, $3)
         RETURNING id`,
      [userId, 'Morning Push Day', 'Felt great today'],
    );
    const workoutId: number = workoutResult.rows[0].id;

    await client.query(
      `INSERT INTO workout_exercises (workout_id, name, sets, reps, weight)
         VALUES ($1, 'Bench Press', 4, 8, 80),
                ($1, 'Overhead Press', 3, 10, 50),
                ($1, 'Tricep Dips', 3, 12, NULL)`,
      [workoutId],
    );

    console.log('Seed complete. Demo user id:', userId);
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
