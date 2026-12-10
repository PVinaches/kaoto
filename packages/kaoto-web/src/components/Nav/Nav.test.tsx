import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { IntegrationHeaderContext } from '../../providers/integration-header.provider';
import { Nav } from './Nav';

const renderNav = (path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Nav />
    </MemoryRouter>,
  );

describe('Nav', () => {
  it('renders the header banner landmark', () => {
    renderNav();
    expect(screen.getByRole('banner')).toBeInTheDocument();
  });

  it('renders the Kaoto logo image', () => {
    renderNav();
    expect(screen.getByAltText('Kaoto')).toBeInTheDocument();
  });

  it('renders the skip-to-content link', () => {
    renderNav();
    expect(screen.getByRole('link', { name: /skip to main content/i })).toBeInTheDocument();
  });

  it('renders the menu toggle button', () => {
    renderNav();
    expect(screen.getByRole('button', { name: /open menu/i })).toBeInTheDocument();
  });

  it('toggles the side nav when the menu button is clicked', async () => {
    renderNav();
    const button = screen.getByRole('button', { name: /open menu/i });
    await userEvent.click(button);
    expect(screen.getByRole('button', { name: /close menu/i })).toBeInTheDocument();
  });

  it('renders the Workspace link in the side nav', () => {
    renderNav();
    const link = screen.getByRole('link', { name: 'Workspace' });
    expect(link).toHaveAttribute('href', '/workspace');
  });

  it.each([
    ['/workspace', true],
    ['/workspace/file/main-flow', true],
    ['/workspaces', false],
    ['/settings', false],
  ])('marks the Workspace link as active on %s: %s', (path, isActive) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <Nav />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: 'Workspace' });
    expect(link.getAttribute('aria-current') === 'true').toBe(isActive);
  });

  it('renders the Settings link in the side nav', () => {
    renderNav();
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  });

  it.each([
    ['/settings', true],
    ['/workspace', false],
  ])('marks the Settings link as active on %s: %s', (path, isActive) => {
    renderNav(path);

    const link = screen.getByRole('link', { name: 'Settings' });
    expect(link.getAttribute('aria-current') === 'true').toBe(isActive);
  });

  it('closes the side nav when the Workspace link in the side nav is clicked', async () => {
    renderNav();
    await userEvent.click(screen.getByRole('button', { name: /open menu/i }));
    expect(screen.getByRole('button', { name: /close menu/i })).toBeInTheDocument();
    const sideNavLink = screen.getByRole('link', { name: 'Workspace' });
    await userEvent.click(sideNavLink);
    expect(screen.getByRole('button', { name: /open menu/i })).toBeInTheDocument();
  });

  it('does not render the breadcrumb without an active integration', () => {
    renderNav();
    expect(screen.queryByTestId('nav-breadcrumb')).not.toBeInTheDocument();
  });

  const renderNavWithHeader = (header: { current?: string; pageTitle?: string }) =>
    render(
      <MemoryRouter>
        <IntegrationHeaderContext.Provider
          value={{
            breadcrumbItems: [{ label: 'routes', href: '/workspace' }],
            current: '',
            pageTitle: '',
            viewMode: 'design',
            setViewMode: () => {},
            setBreadcrumbItems: () => {},
            setCurrent: () => {},
            setPageTitle: () => {},
            ...header,
          }}
        >
          <Nav />
        </IntegrationHeaderContext.Provider>
      </MemoryRouter>,
    );

  it('renders the breadcrumb of the active integration', () => {
    renderNavWithHeader({ current: 'my-flow' });

    expect(screen.getByTestId('nav-breadcrumb')).toHaveTextContent('routes');
    expect(screen.getByTestId('nav-breadcrumb')).toHaveTextContent('my-flow');
  });

  it('does not name the page without a page title', () => {
    renderNav();

    expect(screen.queryByTestId('nav-page-title')).not.toBeInTheDocument();
  });

  it('names the page in the middle of the bar as its heading', () => {
    renderNavWithHeader({ pageTitle: 'Settings' });

    expect(screen.getByTestId('nav-page-title')).toHaveTextContent('Settings');
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.queryByTestId('nav-breadcrumb')).not.toBeInTheDocument();
  });

  /* The trail of the open file takes the middle of the bar, so a page title left behind cannot double up with it */
  it('shows the trail of the open file rather than the page title', () => {
    renderNavWithHeader({ current: 'my-flow', pageTitle: 'Settings' });

    expect(screen.getByTestId('nav-breadcrumb')).toHaveTextContent('my-flow');
    expect(screen.queryByTestId('nav-page-title')).not.toBeInTheDocument();
  });
});
