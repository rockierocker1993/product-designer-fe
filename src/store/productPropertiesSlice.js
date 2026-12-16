import { createSlice } from "@reduxjs/toolkit";

const productPropertiesSlice = createSlice({
  name: "productProperties",
  initialState: {
    productName: "",
    color: "#ffffff",
    colorList: [],
  },
  reducers: {
    setProductColor: (state, action) => {
      state.color = action.payload;
    },
    setProductColors: (state, action) => {
      state.colorList = action.payload;
    },
    setProductName: (state, action) => {
      state.productName = action.payload;
    },
  },
});

export const { setProductColor, setProductColors, setProductName } = productPropertiesSlice.actions;
export default productPropertiesSlice.reducer;