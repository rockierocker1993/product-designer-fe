import { createSlice } from "@reduxjs/toolkit";

const setCanvasItem = (state, action) => {
  if (!action.payload || typeof action.payload !== "object" || Array.isArray(action.payload)) {
    throw new TypeError("Canvas item payload must be an object.");
  }
  state.canvasItem = { ...action.payload };
};

const canvasItemSlice = createSlice({
  name: "addCanvasItem",
  initialState: { canvasItem: { type: null, data: null } },
  reducers: {
    addShape: setCanvasItem,
    addImage: setCanvasItem,
    addText: setCanvasItem,
    addTemplate: setCanvasItem,
    addClipart: setCanvasItem,
    addProduct: setCanvasItem,
    resetCanvasItem: (state) => {
      state.canvasItem = { type: null, data: null };
    },
  },
});

export const { addShape, addImage, addText, addTemplate, addClipart, addProduct, resetCanvasItem } = canvasItemSlice.actions;
export default canvasItemSlice.reducer;