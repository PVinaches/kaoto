import { FieldTestProvider } from '@kaoto/forms/testing';
import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { CatalogLibraryContext, ICatalogLibraryContext } from '../../../providers/catalog-library.provider';
import { CATALOG_LIBRARY } from '../../../test/catalog-library';
import { RuntimeCatalogNameField, TestingCatalogNameField } from './CatalogSelectorField';

describe('CatalogSelectorField', () => {
  const renderField = (ui: ReactNode, contextValue: Partial<ICatalogLibraryContext> = {}) => {
    const defaultContext: ICatalogLibraryContext = {
      catalogLibrary: CATALOG_LIBRARY,
      catalogStatus: 'ready',
      error: undefined,
      retryCatalogFetch: () => undefined,
      ...contextValue,
    };
    return render(<CatalogLibraryContext.Provider value={defaultContext}>{ui}</CatalogLibraryContext.Provider>);
  };

  /** Renders the field over the form providers, so that it reads a model value and writes the picked one back */
  const renderFieldWithModel = (
    ui: ReactNode,
    { model, title }: { model?: object; title: string },
    contextValue: Partial<ICatalogLibraryContext> = {},
  ) => {
    const { Provider, onChange } = FieldTestProvider({
      schema: { type: 'string', title },
      model,
    });

    renderField(<Provider>{ui}</Provider>, contextValue);
    return { onChange };
  };

  /** The testid sits on the field, and the control that opens the list is the combobox inside it */
  const openCatalogList = async (propName: string) => {
    const user = userEvent.setup();
    await user.click(within(screen.getByTestId(`${propName}-catalog-selector-toggle`)).getByRole('combobox'));
    return user;
  };

  const getListedCatalogs = () => screen.getAllByRole('option').map((option) => option.textContent?.trim());

  it('renders RuntimeCatalogNameField with integration runtime groups', () => {
    renderField(<RuntimeCatalogNameField propName="runtimeCatalogName" />);
    expect(screen.getByTestId('runtimeCatalogName-catalog-selector-toggle')).toBeInTheDocument();
  });

  it('renders TestingCatalogNameField with testing runtime groups', () => {
    renderField(<TestingCatalogNameField propName="testingCatalogName" />);
    expect(screen.getByTestId('testingCatalogName-catalog-selector-toggle')).toBeInTheDocument();
  });

  it('shows loading state when catalogStatus is loading', () => {
    renderField(<RuntimeCatalogNameField propName="runtimeCatalogName" />, {
      catalogStatus: 'loading',
      catalogLibrary: undefined,
    });
    expect(screen.getByText('Loading catalogs...')).toBeInTheDocument();
  });

  it('says the catalogs are unavailable when the catalog fetch failed', () => {
    renderField(<RuntimeCatalogNameField propName="runtimeCatalogName" />, {
      catalogStatus: 'error',
      catalogLibrary: undefined,
      error: new Error('Network error'),
    });

    expect(screen.getByText('Catalogs unavailable')).toBeInTheDocument();
    expect(screen.queryByText('Loading catalogs...')).not.toBeInTheDocument();
  });

  /*
   * The empty name is what the workspace resolves with `findDefaultCatalog`, so the field has to name the same
   * catalog: the highest redhat Main for the integrations, the highest Citrus for the test files. Naming the first
   * catalog of the library instead would tell the user a runtime that the workspace is not using.
   */
  it('names the integration catalog the workspace defaults to when the model holds no value', () => {
    renderFieldWithModel(<RuntimeCatalogNameField propName="runtimeCatalogName" />, {
      title: 'Integrations runtime version',
    });

    const toggle = screen.getByTestId('runtimeCatalogName-catalog-selector-toggle');
    expect(within(toggle).getByText('Camel Main 4.20.0.redhat-00010')).toBeInTheDocument();
    expect(within(toggle).getByAltText('Red Hat logo')).toBeInTheDocument();
  });

  it('names the testing catalog the workspace defaults to when the model holds no value', () => {
    renderFieldWithModel(<TestingCatalogNameField propName="testingCatalogName" />, {
      title: 'Testing runtime version',
    });

    const toggle = screen.getByTestId('testingCatalogName-catalog-selector-toggle');
    expect(within(toggle).getByText('Citrus 4.9.0')).toBeInTheDocument();
    expect(within(toggle).getByAltText('Citrus logo')).toBeInTheDocument();
  });

  it('shows the saved catalog of the model rather than the fallback', () => {
    renderFieldWithModel(<RuntimeCatalogNameField propName="runtimeCatalogName" />, {
      model: { runtimeCatalogName: 'Camel Quarkus 3.20.0' },
      title: 'Integrations runtime version',
    });

    const toggle = screen.getByTestId('runtimeCatalogName-catalog-selector-toggle');
    expect(within(toggle).getByText('Camel Quarkus 3.20.0')).toBeInTheDocument();
    expect(within(toggle).getByAltText('Quarkus logo')).toBeInTheDocument();
  });

  it('groups the integration catalogs under their runtime, leaving the testing ones out', async () => {
    renderFieldWithModel(<RuntimeCatalogNameField propName="runtimeCatalogName" />, {
      title: 'Integrations runtime version',
    });

    await openCatalogList('runtimeCatalogName');

    // The group headers are rows of the list too, each one followed by the catalogs of that runtime
    expect(getListedCatalogs()).toEqual([
      'Main',
      'Camel Main 4.18.3.redhat-00005',
      'Camel Main 4.20.0.redhat-00010',
      'Camel Main 4.23.0',
      'Quarkus',
      'Camel Quarkus 3.20.0',
    ]);
  });

  it('offers only the Citrus catalogs in the testing selector', async () => {
    renderFieldWithModel(<TestingCatalogNameField propName="testingCatalogName" />, {
      title: 'Testing runtime version',
    });

    await openCatalogList('testingCatalogName');

    expect(getListedCatalogs()).toEqual(['Citrus', 'Citrus 4.8.0', 'Citrus 4.9.0']);
  });

  it('writes the picked catalog to the model', async () => {
    const { onChange } = renderFieldWithModel(<RuntimeCatalogNameField propName="runtimeCatalogName" />, {
      title: 'Integrations runtime version',
    });

    const user = await openCatalogList('runtimeCatalogName');
    await user.click(screen.getByRole('option', { name: 'Camel Main 4.23.0' }));

    expect(onChange).toHaveBeenCalledWith('runtimeCatalogName', 'Camel Main 4.23.0');
  });
});
