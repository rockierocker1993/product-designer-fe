import { configureStore } from '@reduxjs/toolkit';
import addCanvasItemReducer from './CanvasAddItem';
import propertiesValueReducer from './PropertiesValue';
import objectAligmentReducer from './ObjectAlignment';
import propertiesReducer from './Properties';
import productPropertiesReducer from './ProductProperties';


const store = configureStore({
  reducer: {
    addCanvasItem: addCanvasItemReducer,
    propertiesValue: propertiesValueReducer,
    objectAligment: objectAligmentReducer,
    properties: propertiesReducer,
    productProperties: productPropertiesReducer,
  },
});

export default store;
