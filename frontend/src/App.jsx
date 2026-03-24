import { useState, useCallback, lazy, Suspense, useEffect } from 'react';
import { AppHeader, Toast } from './components/index.jsx';
import { LegalFooter } from './components/LegalFooter.jsx';
import { BarberLoadingScreen } from './components/BarberLoadingScreen.jsx';
import { Home } from './screens/Home.jsx';
import { DESIGN_TOKENS } from './tokens/design-tokens.js';
import { APP_CONFIG } from './config/appConfig.js';

const ClientBook = lazy(() => import('./screens/ClientBook.jsx').then((mod) => ({ default: mod.ClientBook })));
const ClientCancel = lazy(() => import('./screens/ClientCancel.jsx').then((mod) => ({ default: mod.ClientCancel })));
const Admin = lazy(() => import('./screens/Admin.jsx').then((mod) => ({ default: mod.Admin })));

const { colors, spacing } = DESIGN_TOKENS;

// ════════════════════════════════════════════════════════════════════════════
// MAIN APP COMPONENT
// ════════════════════════════════════════════════════════════════════════════

export default function App() {
  const [isBootLoading, setIsBootLoading] = useState(true);
  const [screen, setScreen] = useState('home');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsBootLoading(false);
    }, 2400);

    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3800);
  }, []);

  const navigate = (newScreen) => {
    setScreen(newScreen);
  };

  const containerStyle = {
    minHeight: '100vh',
    background: colors.background,
    maxWidth: '480px',
    margin: '0 auto',
    padding: '0',
    paddingBottom: spacing.xxl,
  };

  const screenLoadingStyle = {
    minHeight: '240px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: colors.textSecondary,
    fontSize: '14px',
  };

  const screenLoader = <div style={screenLoadingStyle}>Chargement...</div>;

  if (isBootLoading) {
    return <BarberLoadingScreen />;
  }

  return (
    <div style={containerStyle} className="mobile-app-shell">
      <AppHeader
        salonName={APP_CONFIG.name}
        city={APP_CONFIG.city}
        currentScreen={screen}
        onNavigate={navigate}
      />

      <div key={screen} className={`mobile-screen-enter mobile-screen-enter--${screen}`}>
        {screen === 'home' && (
          <Home onNavigate={navigate} salon={APP_CONFIG} />
        )}

        {screen === 'book' && (
          <Suspense fallback={screenLoader}>
            <ClientBook
              onBack={() => navigate('home')}
              onSuccess={() => {
                navigate('home');
                showToast("RDV réservé avec succès!", 'success');
              }}
              onError={(err) => showToast(err, 'error')}
            />
          </Suspense>
        )}

        {screen === 'cancel' && (
          <Suspense fallback={screenLoader}>
            <ClientCancel
              onBack={() => navigate('home')}
              onSuccess={() => {
                navigate('home');
                showToast('RDV annulé', 'success');
              }}
              onError={(err) => showToast(err, 'error')}
            />
          </Suspense>
        )}

        {screen === 'admin' && (
          <Suspense fallback={screenLoader}>
            <Admin
              onBack={() => navigate('home')}
              onSuccess={(msg) => showToast(msg, 'success')}
              onError={(err) => showToast(err, 'error')}
            />
          </Suspense>
        )}
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onDismiss={() => setToast(null)}
        />
      )}

      <LegalFooter salonName={APP_CONFIG.name} city={APP_CONFIG.city} />
    </div>
  );
}
