import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useSettingsStoreApi } from '../hooks/useSettingsStore';
import { CATALOG_URL } from '../services/catalog/catalog-url';
import { InMemorySettingsAdapter } from '../stubs/in-memory-settings-adapter';
import { CATALOG_LIBRARY, stubCatalogFetch } from '../test/catalog-library';
import { CatalogLibraryProvider, useCatalogLibraryContext } from './catalog-library.provider';
import { SettingsProvider } from './settings.provider';

const OTHER_CATALOG_URL = 'https://example.com/other/index.json';

const TestConsumer = () => {
  const { catalogLibrary, catalogStatus, error, retryCatalogFetch } = useCatalogLibraryContext();
  const settingsStore = useSettingsStoreApi();

  return (
    <div>
      <span data-testid="status">{catalogStatus}</span>
      <span data-testid="count">{catalogLibrary?.definitions.length ?? 0}</span>
      <span data-testid="error">{error?.message ?? ''}</span>
      <button onClick={retryCatalogFetch}>Retry</button>
      <button
        onClick={() => {
          void settingsStore.getState().update({ catalogUrl: OTHER_CATALOG_URL });
        }}
      >
        Save another catalog URL
      </button>
    </div>
  );
};

describe('CatalogLibraryProvider', () => {
  let adapter: InMemorySettingsAdapter;

  beforeEach(() => {
    adapter = new InMemorySettingsAdapter();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches and provides the catalog library for the saved catalogUrl', async () => {
    stubCatalogFetch();
    render(
      <SettingsProvider adapter={adapter}>
        <CatalogLibraryProvider>
          <TestConsumer />
        </CatalogLibraryProvider>
      </SettingsProvider>,
    );

    expect(screen.getByTestId('status')).toHaveTextContent('loading');
    expect(await screen.findByTestId('status')).toHaveTextContent('ready');
    expect(screen.getByTestId('count')).toHaveTextContent(String(CATALOG_LIBRARY.definitions.length));
  });

  /* The field is empty until someone points it somewhere else, and an empty field means the bundled catalog */
  it('fetches the bundled catalog when no catalog URL is saved', async () => {
    const fetchStub = stubCatalogFetch();
    render(
      <SettingsProvider adapter={adapter}>
        <CatalogLibraryProvider>
          <TestConsumer />
        </CatalogLibraryProvider>
      </SettingsProvider>,
    );

    expect(await screen.findByTestId('status')).toHaveTextContent('ready');
    expect(fetchStub).toHaveBeenCalledWith(CATALOG_URL, expect.anything());
  });

  it('provides error status when fetching fails', async () => {
    stubCatalogFetch(() => Promise.resolve(new Response('', { status: 500 })));
    render(
      <SettingsProvider adapter={adapter}>
        <CatalogLibraryProvider>
          <TestConsumer />
        </CatalogLibraryProvider>
      </SettingsProvider>,
    );

    expect(await screen.findByTestId('status')).toHaveTextContent('error');
    expect(screen.getByTestId('error')).not.toBeEmptyDOMElement();
  });

  /* What the settings page promises when it keeps the user on the page after a catalog URL was saved */
  it('fetches the library again from the catalog URL that was just saved', async () => {
    const user = userEvent.setup();
    const fetchStub = stubCatalogFetch();
    render(
      <SettingsProvider adapter={adapter}>
        <CatalogLibraryProvider>
          <TestConsumer />
        </CatalogLibraryProvider>
      </SettingsProvider>,
    );
    expect(await screen.findByTestId('status')).toHaveTextContent('ready');

    await user.click(screen.getByRole('button', { name: 'Save another catalog URL' }));

    await vi.waitFor(() => {
      expect(fetchStub).toHaveBeenLastCalledWith(OTHER_CATALOG_URL, expect.anything());
    });
    expect(await screen.findByTestId('status')).toHaveTextContent('ready');
  });

  it('fetches the library again when the retry is asked for', async () => {
    const user = userEvent.setup();
    let hasFailed = false;
    const fetchStub = stubCatalogFetch(() => {
      if (hasFailed) return Promise.resolve(new Response(JSON.stringify(CATALOG_LIBRARY)));
      hasFailed = true;
      return Promise.reject(new Error('offline'));
    });
    render(
      <SettingsProvider adapter={adapter}>
        <CatalogLibraryProvider>
          <TestConsumer />
        </CatalogLibraryProvider>
      </SettingsProvider>,
    );
    expect(await screen.findByTestId('status')).toHaveTextContent('error');

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByTestId('status')).toHaveTextContent('ready');
    expect(screen.getByTestId('count')).toHaveTextContent(String(CATALOG_LIBRARY.definitions.length));
    expect(fetchStub).toHaveBeenCalledTimes(2);
  });
});
