/** Requests to the backend, with the signed-in person's token. */
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '';
const TOKEN_KEY = 'TOKEN_KEY';

export const hasSession = () => typeof window !== 'undefined' && !!localStorage.getItem(TOKEN_KEY);

export const loginAddress = () =>
  `/auth/login?returnUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`;

const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 20000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) localStorage.removeItem(TOKEN_KEY);
    return Promise.reject(
      Object.assign(new Error(error.response?.data?.message || 'The site could not be reached. Please try again.'), {
        status: error.response?.status,
      }),
    );
  },
);

export interface SavedPlace {
  _id: string;
  activityId: string;
  name?: string;
  description?: string;
  imageUrl?: string;
  type?: string;
  latitude?: number;
  longitude?: number;
  createdAt: string;
}

export type PlaceInput = Omit<SavedPlace, '_id' | 'createdAt'>;

export const saves = {
  list: async () => (await api.get<SavedPlace[]>('/saves')).data,
  add: async (place: PlaceInput) => (await api.post<SavedPlace>('/saves', place)).data,
  remove: async (id: string) => void (await api.delete(`/saves/${id}`)),
};

export default api;
