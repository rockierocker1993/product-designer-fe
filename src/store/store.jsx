import { configureStore } from '@reduxjs/toolkit';
import addCanvasItemReducer from './CanvasAddItem';
import propertiesValueReducer from './PropertiesValue';
import objectAligmentReducer from './ObjectAlignment';
import propertiesReducer from './Properties';


const store = configureStore({
  reducer: {
    addCanvasItem: addCanvasItemReducer,
    propertiesValue: propertiesValueReducer,
    objectAligment: objectAligmentReducer,
    properties: propertiesReducer,
  },
});

export default store;
