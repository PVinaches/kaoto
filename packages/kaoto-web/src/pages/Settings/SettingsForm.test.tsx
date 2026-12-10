import { ROOT_PATH } from '@kaoto/forms';
import { act, fireEvent, screen } from '@testing-library/react';
import { useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CatalogLibraryContext, ICatalogLibraryContext } from '../../providers/catalog-library.provider';
import { SettingsContext, SettingsProvider } from '../../providers/settings.provider';
import { SettingsState } from '../../store/settings/settings-state';
import { createSettingsStore } from '../../store/settings/settings-store';
import { InMemorySettingsAdapter } from '../../stubs/in-memory-settings-adapter';
import { CATALOG_LIBRARY } from '../../test/catalog-library';
import { renderInDataRouter } from '../../test/data-router';
import { SettingsForm } from './SettingsForm';

const CATALOG_URL_BANNER = 'Catalog versions will be recomputed after saving a custom catalog.';

const LocationDisplay = () => <div data-testid="location">{useLocation().pathname}</div>;

describe('SettingsForm', () => {
  let adapter: InMemorySettingsAdapter;
  let catalogContext: ICatalogLibraryContext;

  const renderForm = () =>
    renderInDataRouter(
      <>
        <SettingsProvider adapter={adapter}>
          <CatalogLibraryContext.Provider value={catalogContext}>
            <SettingsForm />
          </CatalogLibraryContext.Provider>
        </SettingsProvider>
        <LocationDisplay />
      </>,
      '/settings',
    );

  beforeEach(() => {
    adapter = new InMemorySettingsAdapter();
    catalogContext = {
      catalogLibrary: CATALOG_LIBRARY,
      catalogStatus: 'ready',
      error: undefined,
      retryCatalogFetch: vi.fn(),
    };
  });

  it('shows the spinner while the settings are loading', async () => {
    const delayedReads = adapter.delayReads();
    renderForm();

    expect(screen.getByTestId('settings-loading')).toBeInTheDocument();

    delayedReads.release();
    expect(await screen.findByTestId('settings-form')).toBeInTheDocument();
  });

  it('shows an error notification when the settings cannot be loaded', async () => {
    adapter.readError = new Error('IndexedDB is unavailable');
    renderForm();

    expect(await screen.findByText('Failed to load settings.')).toBeInTheDocument();
    expect(screen.getByText('IndexedDB is unavailable')).toBeInTheDocument();
    expect(screen.queryByTestId('settings-form')).not.toBeInTheDocument();
  });

  it('renders all 10 configuration fields', async () => {
    renderForm();
    await screen.findByTestId('settings-form');

    const expectedFields = [
      'catalogUrl',
      'runtimeCatalogName',
      'testingCatalogName',
      'nodeLabel',
      'nodeToolbarTrigger',
      'colorScheme',
      'themeScheme',
      'canvasLayoutDirection',
      'rest.apicurioRegistryUrl',
      'rest.customMediaTypes',
    ];

    for (const field of expectedFields) {
      expect(screen.getByTestId(`${ROOT_PATH}.${field}__field-wrapper`)).toBeInTheDocument();
    }
  });

  it('fills the fields with the saved settings', async () => {
    adapter = new InMemorySettingsAdapter({
      catalogUrl: 'https://example.com/saved/index.json',
      runtimeCatalogName: 'Camel Quarkus 3.20.0',
      testingCatalogName: 'Citrus 4.9.0',
      rest: { apicurioRegistryUrl: 'https://apicurio.example.com', customMediaTypes: ['application/vnd.api+json'] },
    });
    renderForm();
    await screen.findByTestId('settings-form');

    expect(screen.getByLabelText('Camel Catalog URL')).toHaveValue('https://example.com/saved/index.json');
    expect(screen.getByLabelText('Apicurio Registry URL')).toHaveValue('https://apicurio.example.com');
    expect(screen.getByTestId(`${ROOT_PATH}.runtimeCatalogName-catalog-selector-toggle`)).toHaveTextContent(
      'Camel Quarkus 3.20.0',
    );
    expect(screen.getByTestId(`${ROOT_PATH}.testingCatalogName-catalog-selector-toggle`)).toHaveTextContent(
      'Citrus 4.9.0',
    );
    expect(screen.getByText('application/vnd.api+json')).toBeInTheDocument();
  });

  it('saves nothing until the Save button is clicked', async () => {
    renderForm();
    await screen.findByTestId('settings-form');

    fireEvent.change(screen.getByLabelText('Apicurio Registry URL'), {
      target: { value: 'https://apicurio.example.com' },
    });

    await expect(adapter.getSettings()).resolves.toMatchObject({ rest: { apicurioRegistryUrl: '' } });

    fireEvent.click(screen.getByTestId('settings-form-save-btn'));

    await vi.waitFor(async () => {
      await expect(adapter.getSettings()).resolves.toMatchObject({
        rest: { apicurioRegistryUrl: 'https://apicurio.example.com' },
      });
    });
  });

  /* `update` skips the values that are `undefined`, so a cleared field has to reach it as an empty string */
  it('saves a field that was cleared as empty', async () => {
    adapter = new InMemorySettingsAdapter({
      catalogUrl: 'https://example.com/saved/index.json',
      rest: { apicurioRegistryUrl: 'https://apicurio.example.com' },
    });
    renderForm();
    await screen.findByTestId('settings-form');

    fireEvent.change(screen.getByLabelText('Camel Catalog URL'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Apicurio Registry URL'), { target: { value: '' } });
    fireEvent.click(screen.getByTestId('settings-form-save-btn'));

    await vi.waitFor(async () => {
      await expect(adapter.getSettings()).resolves.toMatchObject({
        catalogUrl: '',
        rest: { apicurioRegistryUrl: '' },
      });
    });
  });

  it('displays info banner when catalogUrl is changed and stays on the page after saving', async () => {
    renderForm();
    await screen.findByTestId('settings-form');

    expect(screen.queryByText(CATALOG_URL_BANNER)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Camel Catalog URL'), {
      target: { value: 'https://example.com/custom/index.json' },
    });

    expect(screen.getByText(CATALOG_URL_BANNER)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('settings-form-save-btn'));

    expect(await screen.findByText('Settings saved.')).toBeInTheDocument();
    expect(screen.queryByText(CATALOG_URL_BANNER)).not.toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/settings');
  });

  it('does not announce new catalogs when the catalog URL changes only by its spaces, and leaves after saving', async () => {
    adapter = new InMemorySettingsAdapter({ catalogUrl: 'https://example.com/saved/index.json' });
    renderForm();
    await screen.findByTestId('settings-form');

    fireEvent.change(screen.getByLabelText('Camel Catalog URL'), {
      target: { value: ' https://example.com/saved/index.json ' },
    });

    expect(screen.queryByText(CATALOG_URL_BANNER)).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('settings-form-save-btn'));

    await vi.waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/workspace');
    });
  });

  it('hides the success notification once the form is edited again', async () => {
    renderForm();
    await screen.findByTestId('settings-form');

    fireEvent.change(screen.getByLabelText('Camel Catalog URL'), {
      target: { value: 'https://example.com/custom/index.json' },
    });
    fireEvent.click(screen.getByTestId('settings-form-save-btn'));
    expect(await screen.findByText('Settings saved.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Apicurio Registry URL'), {
      target: { value: 'https://apicurio.example.com' },
    });

    expect(screen.queryByText('Settings saved.')).not.toBeInTheDocument();
  });

  it('navigates to the workspace when saved without a catalogUrl change', async () => {
    renderForm();
    await screen.findByTestId('settings-form');

    fireEvent.change(screen.getByLabelText('Apicurio Registry URL'), {
      target: { value: 'https://apicurio.example.com' },
    });

    fireEvent.click(screen.getByTestId('settings-form-save-btn'));

    await vi.waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/workspace');
    });
  });

  describe('leaving with unsaved changes', () => {
    const editApicurioUrl = () =>
      fireEvent.change(screen.getByLabelText('Apicurio Registry URL'), {
        target: { value: 'https://apicurio.example.com' },
      });

    const isDiscardModalOpen = () => screen.getByTestId('settings-form-discard-modal').classList.contains('is-visible');

    it('leaves right away when nothing was edited', async () => {
      const { router } = renderForm();
      await screen.findByTestId('settings-form');

      await act(() => router.navigate('/workspace'));

      expect(screen.getByTestId('location')).toHaveTextContent('/workspace');
      expect(isDiscardModalOpen()).toBe(false);
    });

    it('asks before leaving, and stays with the edits when asked to keep editing', async () => {
      const { router } = renderForm();
      await screen.findByTestId('settings-form');
      editApicurioUrl();

      await act(() => router.navigate('/workspace'));

      expect(screen.getByTestId('location')).toHaveTextContent('/settings');
      await vi.waitFor(() => {
        expect(isDiscardModalOpen()).toBe(true);
      });

      fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));

      await vi.waitFor(() => {
        expect(isDiscardModalOpen()).toBe(false);
      });
      expect(screen.getByTestId('location')).toHaveTextContent('/settings');
      expect(screen.getByLabelText('Apicurio Registry URL')).toHaveValue('https://apicurio.example.com');
    });

    it('leaves without saving when the discard is confirmed', async () => {
      const { router } = renderForm();
      await screen.findByTestId('settings-form');
      editApicurioUrl();
      await act(() => router.navigate('/workspace'));

      fireEvent.click(screen.getByRole('button', { name: 'Discard' }));

      await vi.waitFor(() => {
        expect(screen.getByTestId('location')).toHaveTextContent('/workspace');
      });
      await expect(adapter.getSettings()).resolves.toMatchObject({ rest: { apicurioRegistryUrl: '' } });
    });

    it('asks again when going back with the browser button', async () => {
      const { router } = renderForm();
      await screen.findByTestId('settings-form');
      await act(() => router.navigate('/workspace'));
      await act(() => router.navigate('/settings'));
      editApicurioUrl();

      await act(() => router.navigate(-1));

      await vi.waitFor(() => {
        expect(isDiscardModalOpen()).toBe(true);
      });
      expect(screen.getByTestId('location')).toHaveTextContent('/settings');
    });

    it('does not ask after the edits are reset to what is saved', async () => {
      const { router } = renderForm();
      await screen.findByTestId('settings-form');
      editApicurioUrl();
      fireEvent.change(screen.getByLabelText('Apicurio Registry URL'), { target: { value: '' } });

      await act(() => router.navigate('/workspace'));

      expect(screen.getByTestId('location')).toHaveTextContent('/workspace');
    });
  });

  describe('Reset to defaults', () => {
    it('is disabled while the form shows the defaults', async () => {
      renderForm();
      await screen.findByTestId('settings-form');

      expect(screen.getByTestId('settings-form-reset-btn')).toBeDisabled();
    });

    it('puts the defaults in the form and saves them only with Save', async () => {
      adapter = new InMemorySettingsAdapter({ rest: { apicurioRegistryUrl: 'https://apicurio.example.com' } });
      renderForm();
      await screen.findByTestId('settings-form');

      fireEvent.click(screen.getByTestId('settings-form-reset-btn'));

      expect(screen.getByLabelText('Apicurio Registry URL')).toHaveValue('');
      expect(screen.getByTestId('settings-form-reset-btn')).toBeDisabled();
      await expect(adapter.getSettings()).resolves.toMatchObject({
        rest: { apicurioRegistryUrl: 'https://apicurio.example.com' },
      });

      fireEvent.click(screen.getByTestId('settings-form-save-btn'));

      await vi.waitFor(async () => {
        await expect(adapter.getSettings()).resolves.toMatchObject({ rest: { apicurioRegistryUrl: '' } });
      });
    });
  });

  describe('unsaved changes', () => {
    const dispatchBeforeUnload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event;
    };

    it('does not ask before the page unloads when nothing was edited', async () => {
      renderForm();
      await screen.findByTestId('settings-form');

      expect(dispatchBeforeUnload().defaultPrevented).toBe(false);
    });

    it('asks before the page unloads once the form is edited', async () => {
      renderForm();
      await screen.findByTestId('settings-form');

      fireEvent.change(screen.getByLabelText('Apicurio Registry URL'), {
        target: { value: 'https://apicurio.example.com' },
      });

      expect(dispatchBeforeUnload().defaultPrevented).toBe(true);
    });

    it('stops asking once the edits are saved', async () => {
      renderForm();
      await screen.findByTestId('settings-form');
      fireEvent.change(screen.getByLabelText('Camel Catalog URL'), {
        target: { value: 'https://example.com/custom/index.json' },
      });
      fireEvent.click(screen.getByTestId('settings-form-save-btn'));
      await screen.findByText('Settings saved.');

      expect(dispatchBeforeUnload().defaultPrevented).toBe(false);
    });
  });

  it('shows error notification and keeps edits when save fails', async () => {
    adapter.writeError = new Error('IndexedDB quota exceeded');
    renderForm();
    await screen.findByTestId('settings-form');

    fireEvent.change(screen.getByLabelText('Camel Catalog URL'), {
      target: { value: 'https://example.com/index.json' },
    });

    fireEvent.click(screen.getByTestId('settings-form-save-btn'));

    expect(await screen.findByText('Failed to save settings.')).toBeInTheDocument();
    expect(screen.getByText('IndexedDB quota exceeded')).toBeInTheDocument();
    expect(screen.getByLabelText('Camel Catalog URL')).toHaveValue('https://example.com/index.json');
  });

  it('displays catalog fetch error with retry button when catalog load fails', async () => {
    catalogContext.catalogStatus = 'error';
    catalogContext.error = new Error('Network error loading catalogs');

    renderForm();
    await screen.findByTestId('settings-form');

    expect(screen.getByText('Failed to load catalog library.')).toBeInTheDocument();
    expect(screen.getByText('Network error loading catalogs')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(catalogContext.retryCatalogFetch).toHaveBeenCalled();
  });

  it('falls back to a generic subtitle when the catalog failure carries no error', async () => {
    catalogContext.catalogStatus = 'error';

    renderForm();
    await screen.findByTestId('settings-form');

    expect(screen.getByText('Could not fetch catalog definitions')).toBeInTheDocument();
  });

  /*
   * The store always reports an `Error`, so these two states cannot be produced through
   * `SettingsProvider`. The form states them anyway, and a store handed to it directly is the only
   * way to pin what it then shows.
   */
  describe('over a store that fails without an Error', () => {
    const renderFormOverStore = (state: Partial<SettingsState>) => {
      const store = createSettingsStore(adapter);
      store.setState(state);

      return renderInDataRouter(
        <>
          <SettingsContext.Provider value={store}>
            <CatalogLibraryContext.Provider value={catalogContext}>
              <SettingsForm />
            </CatalogLibraryContext.Provider>
          </SettingsContext.Provider>
          <LocationDisplay />
        </>,
        '/settings',
      );
    };

    it('shows a generic subtitle when the load failed without an error', () => {
      renderFormOverStore({ status: 'error', error: undefined });

      expect(screen.getByText('Failed to load settings.')).toBeInTheDocument();
      expect(screen.getByText('Unknown error')).toBeInTheDocument();
    });

    it('shows a generic message when the save rejected with something other than an Error', async () => {
      renderFormOverStore({ status: 'ready', update: () => Promise.reject('the disk is on fire') });

      fireEvent.click(screen.getByTestId('settings-form-save-btn'));

      expect(await screen.findByText('Failed to save settings.')).toBeInTheDocument();
      expect(screen.getByText('Unable to save settings')).toBeInTheDocument();
      expect(screen.getByTestId('location')).toHaveTextContent('/settings');
    });
  });
});
