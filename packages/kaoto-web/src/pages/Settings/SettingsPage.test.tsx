import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { IntegrationHeaderContext } from '../../providers/integration-header.provider';
import { SettingsProvider } from '../../providers/settings.provider';
import { InMemorySettingsAdapter } from '../../stubs/in-memory-settings-adapter';
import { stubCatalogFetch } from '../../test/catalog-library';
import { renderInDataRouter } from '../../test/data-router';
import SettingsPage from './SettingsPage';

describe('SettingsPage', () => {
  let adapter: InMemorySettingsAdapter;
  let fetchStub: ReturnType<typeof stubCatalogFetch>;

  const renderPage = () =>
    renderInDataRouter(
      <SettingsProvider adapter={adapter}>
        <SettingsPage />
      </SettingsProvider>,
      '/settings',
    );

  beforeEach(() => {
    adapter = new InMemorySettingsAdapter();
    fetchStub = stubCatalogFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the settings form', async () => {
    renderPage();

    expect(await screen.findByTestId('settings-form')).toBeInTheDocument();
  });

  /* The page is named in the middle of the top bar instead of above the form, so it sets the name of the header */
  it('names itself in the top bar while it is open, and clears the name when it is left', async () => {
    const setPageTitle = vi.fn();
    const { unmount } = renderInDataRouter(
      <IntegrationHeaderContext.Provider
        value={{
          breadcrumbItems: [],
          current: '',
          pageTitle: '',
          viewMode: 'design',
          setViewMode: () => {},
          setBreadcrumbItems: () => {},
          setCurrent: () => {},
          setPageTitle,
        }}
      >
        <SettingsProvider adapter={adapter}>
          <SettingsPage />
        </SettingsProvider>
      </IntegrationHeaderContext.Provider>,
      '/settings',
    );
    await screen.findByTestId('settings-form');

    expect(setPageTitle).toHaveBeenCalledWith('Settings');

    unmount();

    expect(setPageTitle).toHaveBeenLastCalledWith('');
  });

  it('shows no title of its own above the form', async () => {
    renderPage();
    await screen.findByTestId('settings-form');

    expect(screen.queryByRole('heading', { name: 'Settings' })).not.toBeInTheDocument();
  });

  it('fills the runtime selectors from the fetched catalog library', async () => {
    renderPage();
    await screen.findByTestId('settings-form');

    const runtimeToggle = await screen.findByTestId('#.runtimeCatalogName-catalog-selector-toggle');
    expect(within(runtimeToggle).getByText('Camel Main 4.20.0.redhat-00010')).toBeInTheDocument();

    const testingToggle = screen.getByTestId('#.testingCatalogName-catalog-selector-toggle');
    expect(within(testingToggle).getByText('Citrus 4.9.0')).toBeInTheDocument();
  });

  /* The page keeps the user here after a catalog URL was saved, so the selectors can reload from the new URL */
  it('reloads the catalog library from a newly saved catalog URL', async () => {
    renderPage();
    await screen.findByTestId('settings-form');

    fireEvent.change(screen.getByLabelText('Camel Catalog URL'), {
      target: { value: 'https://example.com/other/index.json' },
    });
    fireEvent.click(screen.getByTestId('settings-form-save-btn'));

    expect(await screen.findByText('Settings saved.')).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(fetchStub).toHaveBeenLastCalledWith('https://example.com/other/index.json', expect.anything());
    });
  });
});
