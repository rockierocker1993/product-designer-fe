import { createSlice } from "@reduxjs/toolkit";

const threedDConfigValue = createSlice({
  name: 'threedDConfigValue',
  initialState: {alignment: null},
  reducers: {
    alignment: (state, action) => {
      state.alignment = action.payload;
    }
  }
})

export const {
  alignment
} = threedDConfigValue.actions;
export default threedDConfigValue.reducer;