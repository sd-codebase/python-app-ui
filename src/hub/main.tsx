import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { App as AntApp, ConfigProvider } from 'antd';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import 'antd/dist/reset.css';
import { readSession } from './api';
import { SignIn } from './SignIn';
import { Shell } from './Shell';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false, staleTime: 30_000 } } });

const Root = () => {
  const [signedIn, setSignedIn] = useState(() => !!readSession());
  useEffect(() => {
    const out = () => { queryClient.clear(); setSignedIn(false); };
    window.addEventListener('admin-signed-out', out);
    // the session ends at midnight even if the page stays open
    const timer = window.setInterval(() => { if (!readSession()) out(); }, 30_000);
    return () => { window.removeEventListener('admin-signed-out', out); window.clearInterval(timer); };
  }, []);
  return signedIn ? <Shell /> : <SignIn onDone={() => setSignedIn(true)} />;
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider theme={{ token: { colorPrimary: '#0958d9' } }}>
      <AntApp>
        <QueryClientProvider client={queryClient}>
          <Root />
        </QueryClientProvider>
      </AntApp>
    </ConfigProvider>
  </React.StrictMode>,
);
