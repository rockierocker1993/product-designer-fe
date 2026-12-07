import { createSlice } from "@reduxjs/toolkit";

const productProperties = createSlice({
  name: 'productProperties',
  initialState: {
    color: "#ffffff",
  },
  reducers: {
    setColor: (state, action) => {
      state.color = action.payload;
    }
  }
})

export const {
  setColor,
} = productProperties.actions;
export default productProperties.reducer;