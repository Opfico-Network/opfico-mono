import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@opfico/ui/styles.css';
import './pages/auth-pages.css';
import './pages/dashboard.css';
import './pages/info-page.css';
import './components/LiveInstructor.css';
import App from './App';


createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
