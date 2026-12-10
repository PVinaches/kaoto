import { CustomFieldsFactory, EnumField } from '@kaoto/forms';

import { RuntimeCatalogNameField, TestingCatalogNameField } from './CatalogSelectorField';
import { CustomMediaTypes } from './CustomMediaTypes';

type SettingsSchema = Parameters<CustomFieldsFactory>[0];

const isEnumField = (schema: SettingsSchema): boolean => Array.isArray(schema.enum) && schema.enum.length > 0;

const isIntegrationRuntimeSelectorField = (schema: SettingsSchema): boolean =>
  schema.type === 'string' && schema.title === 'Integrations runtime version';

const isTestingRuntimeSelectorField = (schema: SettingsSchema): boolean =>
  schema.type === 'string' && schema.title === 'Testing runtime version';

const isCustomMediaTypesField = (schema: SettingsSchema): boolean =>
  schema.type === 'array' && schema.title === 'Custom media types';

/**
 * Ordered [predicate, field component] pairs evaluated by `customFieldsFactory`.
 */
const CUSTOM_FIELD_ENTRIES: [(schema: SettingsSchema) => boolean, ReturnType<CustomFieldsFactory>][] = [
  [isEnumField, EnumField],
  [isIntegrationRuntimeSelectorField, RuntimeCatalogNameField],
  [isTestingRuntimeSelectorField, TestingCatalogNameField],
  [isCustomMediaTypesField, CustomMediaTypes],
];

/** Picks the custom field for a settings schema; the default @kaoto/forms field is used when undefined */
export const customFieldsFactory: CustomFieldsFactory = (schema) =>
  CUSTOM_FIELD_ENTRIES.find(([predicate]) => predicate(schema))?.[1];
