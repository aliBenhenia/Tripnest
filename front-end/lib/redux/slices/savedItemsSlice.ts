import { createSlice, PayloadAction } from '@reduxjs/toolkit';

/** How many places the person has saved: the number on the heart in the menu. */
const savedItemsSlice = createSlice({
  name: 'savedItems',
  initialState: { count: 0 },
  reducers: {
    setSavedCount: (state, action: PayloadAction<number>) => {
      state.count = action.payload;
    },
  },
});

export const { setSavedCount } = savedItemsSlice.actions;
export const savedItemsReducer = savedItemsSlice.reducer;
