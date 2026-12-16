import { configureStore } from "@reduxjs/toolkit";
import canvasItemReducer from "./canvasItemSlice.js";
import selectedObjectReducer from "./selectedObjectSlice.js";
import objectAlignmentReducer from "./objectAlignmentSlice.js";
import propertiesPanelReducer from "./propertiesPanelSlice.js";
import productPropertiesReducer from "./productPropertiesSlice.js";

const store = configureStore({
  reducer: {
    addCanvasItem: canvasItemReducer,
    propertiesValue: selectedObjectReducer,
    objectAlignment: objectAlignmentReducer,
    properties: propertiesPanelReducer,
    productProperties: productPropertiesReducer,
  },
});

export default store;
