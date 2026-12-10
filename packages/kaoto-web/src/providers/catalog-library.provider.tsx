import { CatalogLibrary } from '@kaoto/camel-catalog/types';
import {
  createContext,
  FunctionComponent,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useSettingsStore } from '../hooks/useSettingsStore';
import { fetchCatalogLibrary } from '../services/catalog/catalog-library';
import { resolveCatalogUrl } from '../services/catalog/catalog-url';
import { CatalogStatus } from './runtime.provider';

export interface ICatalogLibraryContext {
  catalogLibrary: CatalogLibrary | undefined;
  catalogStatus: CatalogStatus;
  error: Error | undefined;
  retryCatalogFetch: () => void;
}

export const CatalogLibraryContext = createContext<ICatalogLibraryContext | undefined>(undefined);

export const useCatalogLibraryContext = (): ICatalogLibraryContext => {
  const context = useContext(CatalogLibraryContext);
  if (!context) {
    throw new Error('`useCatalogLibraryContext()` must be used within `CatalogLibraryProvider`');
  }
  return context;
};

interface ICatalogFetchResult {
  requestKey: string;
  library?: CatalogLibrary;
  error?: Error;
}

/**
 * Provides the catalogs of the saved catalog URL to the settings page, which sits outside the `RuntimeProvider` of the
 * project pages. Unlike it, this one can fetch again on request, so the page offers a retry when the fetch fails.
 */
export const CatalogLibraryProvider: FunctionComponent<PropsWithChildren> = ({ children }) => {
  const savedCatalogUrl = useSettingsStore((state) => state.settings.catalogUrl);
  const catalogUrl = resolveCatalogUrl(savedCatalogUrl);
  const settingsStatus = useSettingsStore((state) => state.status);
  const [fetchResult, setFetchResult] = useState<ICatalogFetchResult | undefined>(undefined);
  const [retryCounter, setRetryCounter] = useState(0);

  const retryCatalogFetch = useCallback(() => {
    setRetryCounter((count) => count + 1);
  }, []);

  /* A result only counts for the URL and retry it was fetched for, otherwise the catalog is loading */
  const requestKey = `${retryCounter}:${catalogUrl}`;

  useEffect(
    function fetchCatalogLibraryEffect() {
      if (settingsStatus !== 'ready') return;

      const controller = new AbortController();

      fetchCatalogLibrary(catalogUrl, controller.signal)
        .then((library) => {
          if (controller.signal.aborted) return;
          setFetchResult({ requestKey, library });
        })
        .catch((fetchError: unknown) => {
          if (controller.signal.aborted) return;
          setFetchResult({
            requestKey,
            error: fetchError instanceof Error ? fetchError : new Error(String(fetchError)),
          });
        });

      return () => {
        controller.abort();
      };
    },
    [settingsStatus, catalogUrl, requestKey],
  );

  const value = useMemo<ICatalogLibraryContext>(() => {
    const currentResult =
      settingsStatus === 'ready' && fetchResult?.requestKey === requestKey ? fetchResult : undefined;
    const catalogStatus: CatalogStatus = !currentResult ? 'loading' : currentResult.error ? 'error' : 'ready';

    return { catalogLibrary: currentResult?.library, catalogStatus, error: currentResult?.error, retryCatalogFetch };
  }, [settingsStatus, fetchResult, requestKey, retryCatalogFetch]);

  return <CatalogLibraryContext.Provider value={value}>{children}</CatalogLibraryContext.Provider>;
};
