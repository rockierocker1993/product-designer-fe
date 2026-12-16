import { createSlice } from "@reduxjs/toolkit";

const objectAlignmentSlice = createSlice({
  name: "objectAlignment",
  initialState: { alignment: null },
  reducers: {
    setObjectAlignment: (state, action) => {
      state.alignment = action.payload;
    },
  },
});

export const { setObjectAlignment } = objectAlignmentSlice.actions;
export default objectAlignmentSlice.reducer;