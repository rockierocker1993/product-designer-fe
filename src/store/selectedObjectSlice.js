import { createSlice } from "@reduxjs/toolkit";

export const initialSelectedProperties = {
  transform: {
    angle: 0,
    skewX: 0,
    skewY: 0,
    flipX: false,
    flipY: false,
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    originX: "center",
    originY: "center",
  },
  typography: {
    fontFamily: null,
    fontSize: null,
    fontWeight: "normal",
    fontStyle: "normal",
    textAlign: "center",
    underline: false,
    linethrough: false,
    charSpacing: 0,
    lineHeight: 1.16,
    textColor: "#000000",
    textDecorationEffect: {
      type: "none",
      color: "#FFFFFFFF",
      weight: 4,
      position: 50,
      spacing: 8,
    },
    textShadow: {
      type: "none",
      color: "#00000080",
      offset: 8,
      angle: 45,
      blur: 4,
      outlineWidth: 2,
    },
    textTransform: {
      type: "normal",
      fabricPath: null,
      directionInverted: false,
      curve: 50,
    },
  },
  appearance: {
    opacity: 100,
    stroke: "#000000",
    strokeWidth: 0,
  },
  metadata: {
    id: null,
    parentId: null,
    type: null,
    designType: null,
    selectedIds: [],
    fontWeightList: [],
    fontStyleList: [],
  },
  shape: {
    fill: "#000000",
    stroke: "#000000",
    strokeWidth: 0,
    shadow: {
      color: "#00000080",
      offset: 8,
      angle: 45,
      blur: 4,
    },
    radius: {
      topLeft: 0,
      topRight: 0,
      bottomRight: 0,
      bottomLeft: 0,
    },
  },
  renderObject: false,
  changes: [],
};

const updateProperty = (domain, key) => (state, action) => {
  const { data, renderObject } = action.payload;
  state[domain][key] = data;
  if (!renderObject) return;

  state.renderObject = true;
  if (!state.changes.some((change) => change.domain === domain && change.key === key)) {
    state.changes.push({ domain, key });
  }
};

const clearPendingChanges = (state) => {
  state.renderObject = false;
  state.changes = [];
};

const selectedObjectSlice = createSlice({
  name: "propertiesValue",
  initialState: initialSelectedProperties,
  reducers: {
    clearSelectedProperties: () => initialSelectedProperties,
    syncSelectedProperties: (state, action) => {
      state.transform = action.payload.transform;
      state.typography = action.payload.typography;
      state.appearance = action.payload.appearance;
      state.metadata = action.payload.metadata;
      state.shape = action.payload.shape;
      clearPendingChanges(state);
    },
    acknowledgePropertyChanges: clearPendingChanges,
    setAngle: updateProperty("transform", "angle"),
    setSkewX: updateProperty("transform", "skewX"),
    setSkewY: updateProperty("transform", "skewY"),
    setFlipX: updateProperty("transform", "flipX"),
    setFlipY: updateProperty("transform", "flipY"),
    setWidth: updateProperty("transform", "width"),
    setHeight: updateProperty("transform", "height"),
    setLeft: updateProperty("transform", "left"),
    setTop: updateProperty("transform", "top"),
    setOriginX: updateProperty("transform", "originX"),
    setOriginY: updateProperty("transform", "originY"),
    setOpacity: updateProperty("appearance", "opacity"),
    setStroke: updateProperty("appearance", "stroke"),
    setStrokeWidth: updateProperty("appearance", "strokeWidth"),
    setFontFamily: updateProperty("typography", "fontFamily"),
    setFontSize: updateProperty("typography", "fontSize"),
    setFontWeight: updateProperty("typography", "fontWeight"),
    setFontStyle: updateProperty("typography", "fontStyle"),
    setTextAlign: updateProperty("typography", "textAlign"),
    setUnderline: updateProperty("typography", "underline"),
    setLinethrough: updateProperty("typography", "linethrough"),
    setFontStyleList: updateProperty("metadata", "fontStyleList"),
    setFontWeightList: updateProperty("metadata", "fontWeightList"),
    setCharSpacing: updateProperty("typography", "charSpacing"),
    setLineHeight: updateProperty("typography", "lineHeight"),
    setTextTransform: updateProperty("typography", "textTransform"),
    setTextShadow: updateProperty("typography", "textShadow"),
    setTextDecorationEffect: updateProperty("typography", "textDecorationEffect"),
    setTextColor: updateProperty("typography", "textColor"),
    setDesignType: updateProperty("metadata", "designType"),
    setShapeFill: updateProperty("shape", "fill"),
    setShapeStroke: updateProperty("shape", "stroke"),
    setShapeStrokeWidth: updateProperty("shape", "strokeWidth"),
    setShapeShadow: updateProperty("shape", "shadow"),
    setShapeRx: updateProperty("shape", "rx"),
    setShapeRy: updateProperty("shape", "ry"),
  },
});

export const {
  clearSelectedProperties, syncSelectedProperties, acknowledgePropertyChanges, setAngle, setSkewX, setSkewY, setFlipX, setFlipY,
  setWidth, setHeight, setLeft, setTop, setOriginX, setOriginY,
  setOpacity, setStroke, setStrokeWidth, setFontFamily,
  setFontSize, setFontWeight, setFontStyle, setTextAlign, setUnderline,
  setLinethrough, setFontStyleList, setFontWeightList, setCharSpacing, setLineHeight, setTextTransform, setTextShadow, setTextDecorationEffect, setTextColor, setDesignType,
  setShapeFill, setShapeStroke, setShapeStrokeWidth, setShapeShadow, setShapeRx, setShapeRy,
} = selectedObjectSlice.actions;
export default selectedObjectSlice.reducer;
