import { createSlice } from "@reduxjs/toolkit";

const properties = createSlice({
  name: 'properties',
  initialState: {
    properties: null,
    fontFickerIsOpen: false
  },
  reducers: {
    showProperties: (state, action) => {
      state.properties = action.payload;
    },
    setFontFickerIsOpen: (state, action) => {
      state.fontFickerIsOpen = action.payload;
    }
  }
})

export const {
  showProperties,
  setFontFickerIsOpen
} = properties.actions;
export default properties.reducer;