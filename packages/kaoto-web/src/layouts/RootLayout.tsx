import { Content } from '@carbon/react';
import { Suspense, useMemo, useState } from 'react';
import { Outlet } from 'react-router';

import { BreadcrumbLink } from '../components/Breadcrumbs/Breadcrumbs';
import { ColorSchemeApplier } from '../components/ColorSchemeApplier/ColorSchemeApplier';
import { LoadingState } from '../components/LoadingState/LoadingState';
import { Nav } from '../components/Nav/Nav';
import { IntegrationHeaderContext, ViewMode } from '../providers/integration-header.provider';
import { SettingsProvider } from '../providers/settings.provider';
import { indexedDbSettingsAdapter } from '../services/settings/indexed-db-settings-adapter';

export const RootLayout = () => {
  const [breadcrumbItems, setBreadcrumbItems] = useState<BreadcrumbLink[]>([]);
  const [current, setCurrent] = useState('');
  const [pageTitle, setPageTitle] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('design');

  const ctxValue = useMemo(
    () => ({
      breadcrumbItems,
      current,
      pageTitle,
      viewMode,
      setViewMode,
      setBreadcrumbItems,
      setCurrent,
      setPageTitle,
    }),
    // setViewMode / setBreadcrumbItems / setCurrent / setPageTitle are stable (useState setters never change identity)
    [breadcrumbItems, current, pageTitle, viewMode],
  );

  return (
    <SettingsProvider adapter={indexedDbSettingsAdapter}>
      <ColorSchemeApplier />
      <IntegrationHeaderContext.Provider value={ctxValue}>
        <div className="cs--page-layout">
          <Nav />
          <Content id="main-content" className="cs--content">
            <Suspense fallback={<LoadingState withOverlay />}>
              <Outlet />
            </Suspense>
          </Content>
        </div>
      </IntegrationHeaderContext.Provider>
    </SettingsProvider>
  );
};
