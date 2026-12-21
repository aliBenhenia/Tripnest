import { createSlice, PayloadAction } from '@reduxjs/toolkit';

type User = {
  _id?: string;
  username?: string;
  bio?: string | null;
  email?: string;
  avatar?: string | null;
  createdAt?: string;
};

const initialState: { currentUser: User | null } = { currentUser: null };

/** The profile as the server last sent it. */
const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUserSuccess: (state, action: PayloadAction<User>) => {
      state.currentUser = action.payload;
    },
  },
});

export const { setUserSuccess } = userSlice.actions;
export const userReducer = userSlice.reducer;
