import { CanvasLayoutDirection, ColorScheme, NodeLabelType, NodeToolbarTrigger } from '@kaoto/kaoto/models';
import { describe, expect, it } from 'vitest';

import settingsSchema from '../../assets/settings-schema.json';
import { DEFAULT_SETTINGS, mergeSettings, SETTINGS_KEYS, withDefaultSettings } from './settings.model';

describe('settings model', () => {
  it('lists every setting of the model', () => {
    expect([...SETTINGS_KEYS].sort()).toEqual(Object.keys(DEFAULT_SETTINGS).sort());
  });

  it('lists the settings of the schema of the settings form, and nothing else', () => {
    expect(Object.keys(settingsSchema.properties).sort()).toEqual([...SETTINGS_KEYS].sort());
    expect(Object.keys(settingsSchema.properties.rest.properties).sort()).toEqual(
      Object.keys(DEFAULT_SETTINGS.rest).sort(),
    );
  });

  /* The empty strings are written as `<empty string>` in the schema, so only the other defaults can be compared */
  it('has the defaults that the schema of the settings form declares', () => {
    const { rest: restSchema, ...fieldSchemas } = settingsSchema.properties;
    const declaredDefaults = Object.entries({ ...fieldSchemas, ...restSchema.properties })
      .filter(([, fieldSchema]) => fieldSchema.default !== '<empty string>')
      .map(([key, fieldSchema]) => [key, fieldSchema.default]);
    const { rest: restDefaults, ...fieldDefaults } = DEFAULT_SETTINGS;
    const defaults: Record<string, unknown> = { ...fieldDefaults, ...restDefaults };

    expect(declaredDefaults.length).toBeGreaterThan(0);
    for (const [key, declaredDefault] of declaredDefaults) {
      expect(defaults[key as string], key as string).toEqual(declaredDefault);
    }
  });

  it('has the defaults of the editor settings, an empty catalog URL and the kaoto theme scheme', () => {
    expect(DEFAULT_SETTINGS).toEqual({
      catalogUrl: '',
      runtimeCatalogName: '',
      testingCatalogName: '',
      nodeLabel: NodeLabelType.Description,
      nodeToolbarTrigger: NodeToolbarTrigger.onHover,
      colorScheme: ColorScheme.Auto,
      canvasLayoutDirection: CanvasLayoutDirection.SelectInCanvas,
      themeScheme: 'kaoto',
      rest: { apicurioRegistryUrl: '', customMediaTypes: [] },
    });
  });

  describe('withDefaultSettings', () => {
    it('returns the defaults when nothing is stored', () => {
      expect(withDefaultSettings()).toEqual(DEFAULT_SETTINGS);
    });

    it('keeps the stored values and fills in the missing ones', () => {
      const settings = withDefaultSettings({ catalogUrl: 'https://localhost:8080', colorScheme: ColorScheme.Dark });

      expect(settings.catalogUrl).toBe('https://localhost:8080');
      expect(settings.colorScheme).toBe(ColorScheme.Dark);
      expect(settings.nodeLabel).toBe(NodeLabelType.Description);
    });

    it('fills in the missing rest settings of a stored record', () => {
      const settings = withDefaultSettings({ rest: { apicurioRegistryUrl: 'https://apicurio' } });

      expect(settings.rest).toEqual({ apicurioRegistryUrl: 'https://apicurio', customMediaTypes: [] });
    });

    it('does not share the default arrays between results', () => {
      const first = withDefaultSettings();
      first.rest.customMediaTypes.push('a/b');

      expect(withDefaultSettings().rest.customMediaTypes).toEqual([]);
      expect(DEFAULT_SETTINGS.rest.customMediaTypes).toEqual([]);
    });
  });

  describe('mergeSettings', () => {
    it('applies the patch over the settings', () => {
      const settings = mergeSettings(DEFAULT_SETTINGS, { runtimeCatalogName: 'Camel Main 4.23.0' });

      expect(settings.runtimeCatalogName).toBe('Camel Main 4.23.0');
      expect(settings.testingCatalogName).toBe('');
    });

    it('merges rest instead of replacing it', () => {
      const base = mergeSettings(DEFAULT_SETTINGS, { rest: { apicurioRegistryUrl: 'https://apicurio' } });

      const settings = mergeSettings(base, { rest: { customMediaTypes: ['a/b'] } });

      expect(settings.rest).toEqual({ apicurioRegistryUrl: 'https://apicurio', customMediaTypes: ['a/b'] });
    });

    it('ignores the values that are undefined in the patch', () => {
      const base = withDefaultSettings({ catalogUrl: 'https://catalog', rest: { apicurioRegistryUrl: 'https://a' } });

      const settings = mergeSettings(base, { catalogUrl: undefined, rest: { apicurioRegistryUrl: undefined } });

      expect(settings.catalogUrl).toBe('https://catalog');
      expect(settings.rest.apicurioRegistryUrl).toBe('https://a');
    });

    it('returns a new object and leaves the settings it was given untouched', () => {
      const base = withDefaultSettings({ rest: { customMediaTypes: ['a/b'] } });

      const settings = mergeSettings(base, { colorScheme: ColorScheme.Light });
      settings.rest.customMediaTypes.push('c/d');

      expect(settings).not.toBe(base);
      expect(base.colorScheme).toBe(ColorScheme.Auto);
      expect(base.rest.customMediaTypes).toEqual(['a/b']);
    });
  });
});
