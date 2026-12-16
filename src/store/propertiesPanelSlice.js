import { createSlice } from "@reduxjs/toolkit";

const propertiesPanelSlice = createSlice({
  name: "properties",
  initialState: {
    properties: null,
    fontPickerIsOpen: false,
  },
  reducers: {
    setActivePropertiesPanel: (state, action) => {
      state.properties = action.payload;
    },
  },
});

export const { setActivePropertiesPanel } = propertiesPanelSlice.actions;
export default propertiesPanelSlice.reducer;