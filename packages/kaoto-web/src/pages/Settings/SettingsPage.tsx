import './SettingsPage.scss';

import { usePageTitle } from '../../hooks/usePageTitle';
import { PageLayout } from '../../layouts/PageLayout';
import { CatalogLibraryProvider } from '../../providers/catalog-library.provider';
import { SettingsForm } from './SettingsForm';

const SettingsPage = () => {
  // The page is named in the middle of the top bar rather than above the form
  usePageTitle('Settings');

  return (
    <PageLayout className="cs--settings-page">
      <div className="cs--settings-page__body" data-testid="settings-page">
        <CatalogLibraryProvider>
          <SettingsForm />
        </CatalogLibraryProvider>
      </div>
    </PageLayout>
  );
};

export default SettingsPage;
