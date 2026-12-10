import { EnumField } from '@kaoto/forms';
import { describe, expect, it } from 'vitest';

import { RuntimeCatalogNameField, TestingCatalogNameField } from './CatalogSelectorField';
import { customFieldsFactory } from './custom-fields-factory';
import { CustomMediaTypes } from './CustomMediaTypes';

describe('customFieldsFactory', () => {
  it('returns EnumField for schema with enum values', () => {
    expect(customFieldsFactory({ type: 'string', enum: ['a', 'b'] })).toBe(EnumField);
  });

  it('returns RuntimeCatalogNameField for integration runtime version title', () => {
    expect(customFieldsFactory({ type: 'string', title: 'Integrations runtime version' })).toBe(
      RuntimeCatalogNameField,
    );
  });

  it('returns TestingCatalogNameField for testing runtime version title', () => {
    expect(customFieldsFactory({ type: 'string', title: 'Testing runtime version' })).toBe(TestingCatalogNameField);
  });

  it('returns CustomMediaTypes for custom media types array title', () => {
    expect(customFieldsFactory({ type: 'array', title: 'Custom media types' })).toBe(CustomMediaTypes);
  });

  it('returns undefined for other schemas', () => {
    expect(customFieldsFactory({ type: 'string', title: 'Camel Catalog URL' })).toBeUndefined();
  });
});
