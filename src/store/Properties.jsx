import { createSlice } from "@reduxjs/toolkit";

const properties = createSlice({
  name: 'properties',
  initialState: {
    properties: null,
    fontPickerIsOpen: false
  },
  reducers: {
    showProperties: (state, action) => {
      state.properties = action.payload;
    }
  }
})

export const {
  showProperties,
  setFontPickerIsOpen
} = properties.actions;
export default properties.reducer;