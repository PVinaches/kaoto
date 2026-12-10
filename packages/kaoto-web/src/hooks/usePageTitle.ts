import { useEffect } from 'react';

import { useIntegrationHeader } from './useIntegrationHeader';

/**
 * Names the open page in the middle of the top bar, where a project page shows the trail of the open file, and
 * clears the name when the page is left. A page that uses this shows no title of its own.
 */
export const usePageTitle = (title: string): void => {
  const header = useIntegrationHeader();

  useEffect(() => {
    if (!header) return;

    header.setPageTitle(title);
    return () => {
      header.setPageTitle('');
    };
    // `header` is a stable context reference (never changes identity).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title]);
};
