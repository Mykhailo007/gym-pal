export interface User {
  id: number;
  email: string;
  password_hash: string;
  display_name: string | null;
  bio: string | null;
  created_at: Date;
}

export interface Workout {
  id: number;
  user_id: number;
  date: string;
  name: string;
  notes: string | null;
  created_at: Date;
}

export interface WorkoutExercise {
  id: number;
  workout_id: number;
  name: string;
  sets: number;
  reps: number;
  weight: number | null;
}

export interface Subscription {
  id: number;
  user_id: number;
  stripe_customer_id: string;
  stripe_subscription_id: string;
  status: string;
  current_period_end: Date | null;
}

export interface AuthPayload {
  userId: number;
  email: string;
}
