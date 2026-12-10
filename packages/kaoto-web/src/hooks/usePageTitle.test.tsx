import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { IntegrationHeaderContext } from '../providers/integration-header.provider';
import { usePageTitle } from './usePageTitle';

const PageWithTitle = ({ title }: { title: string }) => {
  usePageTitle(title);
  return null;
};

describe('usePageTitle', () => {
  const renderWithHeader = (title: string) => {
    const setPageTitle = vi.fn();
    const view = render(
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
        <PageWithTitle title={title} />
      </IntegrationHeaderContext.Provider>,
    );
    return { setPageTitle, ...view };
  };

  it('names the page in the header while it is open and clears the name when it is left', () => {
    const { setPageTitle, unmount } = renderWithHeader('Settings');

    expect(setPageTitle).toHaveBeenCalledWith('Settings');

    unmount();

    expect(setPageTitle).toHaveBeenLastCalledWith('');
  });

  it('does nothing outside the header provider', () => {
    expect(() => render(<PageWithTitle title="Settings" />)).not.toThrow();
  });
});
