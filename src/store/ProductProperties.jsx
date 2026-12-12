import { createSlice } from "@reduxjs/toolkit";

const productProperties = createSlice({
  name: 'productProperties',
  initialState: {
    productName: "",
    color: "#ffffff",
    colorList: [],
  },
  reducers: {
    setColor: (state, action) => {
      state.color = action.payload;
    },
    setColorList: (state, action) => {
      state.colorList = action.payload;
    },
    setProductName: (state, action) => {
      state.productName = action.payload;
    }
  }
})

export const {
  setColor,
  setColorList,
  setProductName,
} = productProperties.actions;
export default productProperties.reducer;