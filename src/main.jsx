import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/global.css'
import './assets/css/button-custom.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import MessageCenter from './components/MessageCenter.jsx';
import { Provider } from 'react-redux';
import store from './store/store.jsx';
import { initTheme } from './utils/theme.js';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { APP_MODE } from './constant/appMode';
// ...

// Initialize theme from .env configuration
initTheme();

createRoot(document.getElementById('content')).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/design/:productId" element={<App mode={APP_MODE.DESIGN} />} />
          <Route path="/config-text/:productId/:textId" element={<App mode={APP_MODE.CONFIG_TEXT} />} />
          <Route path="/config-template/:productId" element={<App mode={APP_MODE.CONFIG_TEMPLATE} />} />
        </Routes>
      </BrowserRouter>
      <MessageCenter />
    </Provider>
  </StrictMode>
)
