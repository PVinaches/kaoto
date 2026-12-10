// Third-party imports
import { FeatureFlags } from '@carbon/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';

import { ErrorBoundary } from './components/ErrorBoundary/ErrorBoundary';
import { AppProvider } from './providers/app.provider';
import { Router } from './routes';
// App level imports
import { initializeTheme } from './utils/theme';

try {
  initializeTheme();

  /* A data router, which `useBlocker` needs (the settings page asks before it is left with unsaved changes). The single
     splat route hands every path to the `Routes` of `Router`, which holds the routes of the app. */
  const router = createBrowserRouter([{ path: '*', element: <Router /> }], { basename: import.meta.env.BASE_URL });

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {/* The v12 styles (styles/_carbon-feature-flags.scss) expect the v12 icons in radio tiles. `enableV12Release`
          would also switch behaviour (e.g. the overflow menu of the forms), which has to wait for the move to v12. */}
      <FeatureFlags enableV12TileRadioIcons>
        <ErrorBoundary>
          <AppProvider>
            <RouterProvider router={router} />
          </AppProvider>
        </ErrorBoundary>
      </FeatureFlags>
    </StrictMode>,
  );
} finally {
  document.body.classList.add('ready');
}
