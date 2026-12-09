import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { BrowsePage } from '@/pages/BrowsePage';
import { DiscoveryPage } from '@/pages/DiscoveryPage';
import { FeedPage } from '@/pages/FeedPage';
import { LoginPage } from '@/pages/LoginPage';
import { PlayPage } from '@/pages/PlayPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { SearchPage } from '@/pages/SearchPage';
import { TheaterPage } from '@/pages/TheaterPage';
import { VodDetailPage } from '@/pages/VodDetailPage';
import { useAppStore } from '@/stores/useAppStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AuthBootstrap() {
  const refreshUser = useAppStore((s) => s.refreshUser);
  const hydrateWebAppConfig = useAppStore((s) => s.hydrateWebAppConfig);
  useEffect(() => {
    refreshUser();
    hydrateWebAppConfig();
  }, [refreshUser, hydrateWebAppConfig]);
  return null;
}

export function App() {
  const basename = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '') || '/';

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename={basename}>
        <AuthBootstrap />
        <AppShell>
          <Routes>
            <Route path="/" element={<DiscoveryPage />} />
            <Route path="/feed" element={<FeedPage />} />
            <Route path="/theater/:id" element={<TheaterPage />} />
            <Route path="/browse" element={<BrowsePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/vod/:id" element={<VodDetailPage />} />
            <Route path="/play/:id/:sid?/:nid?" element={<PlayPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
