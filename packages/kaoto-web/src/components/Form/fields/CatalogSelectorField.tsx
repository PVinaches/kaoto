import { CatalogLibraryEntry } from '@kaoto/camel-catalog/types';
import { FieldProps, GroupedSelectField, GroupedSelectOptionGroup } from '@kaoto/forms';
import { FunctionComponent, useMemo } from 'react';

import { useCatalogLibraryContext } from '../../../providers/catalog-library.provider';
import { CatalogStatus } from '../../../providers/runtime.provider';
import { findDefaultCatalog } from '../../../services/catalog/catalog-selection';
import { getRuntimeIcon } from '../../Icons/RuntimeIcon/RuntimeIcon';

interface CatalogSelectorFieldProps extends FieldProps {
  validRuntimes: string[];
  /** Picks the default of the test files rather than the one of the integrations, as the workspace does */
  isTestingSelector: boolean;
}

/** What the field says in place of the dropdown while the catalog library it needs is not there */
const getMissingCatalogsText = (catalogStatus: CatalogStatus): string =>
  catalogStatus === 'error' ? 'Catalogs unavailable' : 'Loading catalogs...';

/** Groups the catalogs by runtime, in the order the catalog library lists them. */
const getRuntimeGroupsFromCatalogs = (catalogs: CatalogLibraryEntry[]): GroupedSelectOptionGroup[] => {
  const catalogsByRuntime = catalogs.reduce<Record<string, CatalogLibraryEntry[]>>((accumulator, catalog) => {
    accumulator[catalog.runtime] ??= [];
    accumulator[catalog.runtime].push(catalog);
    return accumulator;
  }, {});

  return Object.entries(catalogsByRuntime).map(([runtime, runtimeCatalogs]) => ({
    label: runtime,
    icon: getRuntimeIcon(runtime),
    options: runtimeCatalogs.map((catalog) => ({
      value: catalog.name,
      label: catalog.name,
      icon: getRuntimeIcon(catalog.name),
    })),
  }));
};

const CatalogSelectorField: FunctionComponent<CatalogSelectorFieldProps> = ({
  propName,
  required,
  validRuntimes,
  isTestingSelector,
}) => {
  const { catalogLibrary, catalogStatus } = useCatalogLibraryContext();

  const validCatalogs = useMemo(
    () => (catalogLibrary?.definitions ?? []).filter((catalog) => validRuntimes.includes(catalog.runtime)),
    [catalogLibrary?.definitions, validRuntimes],
  );

  const runtimeGroups = useMemo(() => getRuntimeGroupsFromCatalogs(validCatalogs), [validCatalogs]);

  /*
   * What the field shows while the settings hold no catalog name. `findDefaultCatalog` is the rule `RuntimeProvider`
   * applies to the very same empty name, so the page names the catalog the workspace is really using.
   */
  const defaultCatalogName = useMemo(
    () => findDefaultCatalog(validCatalogs, isTestingSelector)?.name,
    [validCatalogs, isTestingSelector],
  );

  return (
    <GroupedSelectField
      propName={propName}
      required={required}
      groups={catalogLibrary ? runtimeGroups : undefined}
      fallbackValue={defaultCatalogName}
      placeholder="Select a version"
      loadingText={getMissingCatalogsText(catalogStatus)}
      data-testid={`${propName}-catalog-selector-toggle`}
    />
  );
};

const INTEGRATION_RUNTIMES = ['Main', 'Quarkus', 'Spring Boot'];
export const RuntimeCatalogNameField: FunctionComponent<FieldProps> = (props) => (
  <CatalogSelectorField validRuntimes={INTEGRATION_RUNTIMES} isTestingSelector={false} {...props} />
);

const TESTING_RUNTIMES = ['Citrus'];
export const TestingCatalogNameField: FunctionComponent<FieldProps> = (props) => (
  <CatalogSelectorField validRuntimes={TESTING_RUNTIMES} isTestingSelector {...props} />
);
