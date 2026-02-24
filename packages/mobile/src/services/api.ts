import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

const api = axios.create({ baseURL: API_BASE_URL });

api.interceptors.request.use(async (cfg) => {
  const token = await SecureStore.getItemAsync('token');
  if (token) {
    cfg.headers.Authorization = `Bearer ${token}`;
  }
  return cfg;
});

export interface User {
  id: number;
  email: string;
  display_name: string | null;
  bio: string | null;
  created_at: string;
}

export interface WorkoutExercise {
  id: number;
  workout_id: number;
  name: string;
  sets: number;
  reps: number;
  weight: number | null;
}

export interface Workout {
  id: number;
  user_id: number;
  date: string;
  name: string;
  notes: string | null;
  created_at: string;
  exercises?: WorkoutExercise[];
}

export interface LeaderboardEntry {
  user_id: number;
  display_name: string | null;
  workout_count: number;
  total_sets: number;
}

export const authService = {
  async register(email: string, password: string, display_name?: string) {
    const { data } = await api.post<{ token: string; user: User }>('/api/auth/register', {
      email,
      password,
      display_name,
    });
    await SecureStore.setItemAsync('token', data.token);
    return data;
  },

  async login(email: string, password: string) {
    const { data } = await api.post<{ token: string; user: User }>('/api/auth/login', {
      email,
      password,
    });
    await SecureStore.setItemAsync('token', data.token);
    return data;
  },

  async logout() {
    await SecureStore.deleteItemAsync('token');
  },

  async getToken() {
    return SecureStore.getItemAsync('token');
  },
};

export const userService = {
  async getMe() {
    const { data } = await api.get<User>('/api/users/me');
    return data;
  },

  async updateProfile(updates: { display_name?: string; bio?: string }) {
    const { data } = await api.put<User>('/api/users/me', updates);
    return data;
  },
};

export const workoutService = {
  async list() {
    const { data } = await api.get<Workout[]>('/api/workouts');
    return data;
  },

  async get(id: number) {
    const { data } = await api.get<Workout>(`/api/workouts/${id}`);
    return data;
  },

  async create(payload: {
    date: string;
    name: string;
    notes?: string;
    exercises: { name: string; sets: number; reps: number; weight?: number | null }[];
  }) {
    const { data } = await api.post<Workout>('/api/workouts', payload);
    return data;
  },

  async remove(id: number) {
    await api.delete(`/api/workouts/${id}`);
  },
};

export const leaderboardService = {
  async get() {
    const { data } = await api.get<LeaderboardEntry[]>('/api/leaderboard');
    return data;
  },
};

export const billingService = {
  async createCheckoutSession() {
    const { data } = await api.post<{ url: string; sessionId: string }>(
      '/api/billing/create-checkout-session',
    );
    return data;
  },

  async getStatus() {
    const { data } = await api.get<{
      active: boolean;
      status?: string;
      current_period_end?: string;
    }>('/api/billing/status');
    return data;
  },
};

export default api;
