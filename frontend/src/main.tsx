import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/cormorant-garamond/latin-400.css';
import '@fontsource/cormorant-garamond/latin-400-italic.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/jost/latin-400.css';
import '@fontsource/jost/latin-500.css';
import './styles/app.css';
import './styles/admin.css';
import { AuthProvider } from './hooks/AuthContext';
import { EstabelecimentoProvider } from './hooks/EstabelecimentoContext';
import { AppRoutes } from './routes/AppRoutes';
import { usarAdminApi } from './services/admin';
import { demoAdminApi } from './services/demoStore';
import { HashSyncRouter } from './routes/HashSyncRouter';

// Versao de demonstracao: o painel usa dados em memoria (nao ha backend).
if (import.meta.env.VITE_PREVIEW === 'true') usarAdminApi(demoAdminApi);

// Arquivo unico aberto direto do disco (file://): rotas espelhadas no # sem usar a API de historico.
const Router = import.meta.env.VITE_ROUTER === 'hash' ? HashSyncRouter : BrowserRouter;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Router>
      <EstabelecimentoProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </EstabelecimentoProvider>
    </Router>
  </React.StrictMode>,
);
