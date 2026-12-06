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

// Initialize theme from .env configuration
initTheme();

createRoot(document.getElementById('content')).render(
  <StrictMode>
     <Provider store={store}>
      <App />
      <MessageCenter />
    </Provider>
  </StrictMode>,
)
