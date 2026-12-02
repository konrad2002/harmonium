import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jost/400.css'
import '@fontsource/jost/400-italic.css'
import '@fontsource/jost/500.css'
import '@fontsource/jost/500-italic.css'
import './index.scss'
import App from './App.tsx'
import {I18nProvider} from "./i18n.tsx";

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
)
