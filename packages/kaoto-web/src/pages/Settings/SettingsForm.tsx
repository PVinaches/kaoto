import './SettingsForm.scss';

import { ActionableNotification, Button, InlineNotification, Modal } from '@carbon/react';
import { KaotoForm, KaotoFormProps } from '@kaoto/forms';
import { FunctionComponent, useEffect, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router';

import settingsSchema from '../../assets/settings-schema.json';
import { customFieldsFactory } from '../../components/Form/fields/custom-fields-factory';
import { LoadingState } from '../../components/LoadingState/LoadingState';
import { useSettingsStore, useSettingsStoreApi } from '../../hooks/useSettingsStore';
import { DEFAULT_SETTINGS, mergeSettings, SETTINGS_KEYS, WebSettingsModel } from '../../models/settings/settings.model';
import { useCatalogLibraryContext } from '../../providers/catalog-library.provider';
import { resolveCatalogUrl } from '../../services/catalog/catalog-url';

const WORKSPACE_PATH = '/workspace';

const areSettingsEqual = (first: WebSettingsModel, second: WebSettingsModel): boolean =>
  SETTINGS_KEYS.every((key) => JSON.stringify(first[key]) === JSON.stringify(second[key]));

export const SettingsForm: FunctionComponent = () => {
  const navigate = useNavigate();
  const settingsStore = useSettingsStoreApi();
  const storedSettings = useSettingsStore((state) => state.settings);
  const status = useSettingsStore((state) => state.status);
  const loadError = useSettingsStore((state) => state.error);
  const { catalogStatus, error: catalogError, retryCatalogFetch } = useCatalogLibraryContext();

  /** The stored settings the draft was taken from, so that the draft follows every load and save of the store */
  const [sourceSettings, setSourceSettings] = useState<WebSettingsModel>(storedSettings);
  /** A copy of its own: the form edits the nested values in place, which must not reach the stored settings */
  const [draftSettings, setDraftSettings] = useState<WebSettingsModel>(() => mergeSettings(storedSettings));
  const [savedCatalogUrl, setSavedCatalogUrl] = useState(storedSettings.catalogUrl);
  const [saveError, setSaveError] = useState<string | undefined>(undefined);
  const [isSaved, setIsSaved] = useState(false);
  const [hasSavedAndMustLeave, setHasSavedAndMustLeave] = useState(false);

  if (sourceSettings !== storedSettings) {
    // Adjust state while rendering (https://react.dev/learn/you-might-not-need-an-effect)
    setSourceSettings(storedSettings);
    setDraftSettings(mergeSettings(storedSettings));
    setSavedCatalogUrl(storedSettings.catalogUrl);
  }

  const hasUnsavedChanges = !areSettingsEqual(draftSettings, storedSettings);
  const isShowingDefaults = areSettingsEqual(draftSettings, DEFAULT_SETTINGS);

  /** Leaving the page by any link, the menu or the back button asks first; the page unloading is asked by the browser */
  const leaveBlocker = useBlocker(
    ({ currentLocation, nextLocation }) => hasUnsavedChanges && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(
    function warnBeforeLeavingWithUnsavedChanges() {
      if (!hasUnsavedChanges) return;

      const askForConfirmation = (event: BeforeUnloadEvent) => {
        event.preventDefault();
      };
      window.addEventListener('beforeunload', askForConfirmation);
      return () => {
        window.removeEventListener('beforeunload', askForConfirmation);
      };
    },
    [hasUnsavedChanges],
  );

  useEffect(
    function leaveForWorkspaceAfterSaving() {
      // Runs once the saved settings are in the page, so that the blocker no longer sees any unsaved change
      if (hasSavedAndMustLeave) {
        void navigate(WORKSPACE_PATH);
      }
    },
    [hasSavedAndMustLeave, navigate],
  );

  if (status === 'loading') {
    return <LoadingState description="Loading settings" data-testid="settings-loading" />;
  }

  if (status === 'error') {
    return (
      <InlineNotification
        className="cs--settings-form__notification"
        kind="error"
        lowContrast
        hideCloseButton
        title="Failed to load settings."
        subtitle={loadError?.message ?? 'Unknown error'}
      />
    );
  }

  // The catalogs follow the URL they are fetched from, so a change that fetches from the same one is not a change
  const hasPendingCatalogUrlChange = resolveCatalogUrl(draftSettings.catalogUrl) !== resolveCatalogUrl(savedCatalogUrl);

  const onChangeModel = (value: unknown) => {
    setDraftSettings(value as WebSettingsModel);
    setSaveError(undefined);
    setIsSaved(false);
  };

  const onSave = async () => {
    try {
      await settingsStore.getState().update(draftSettings);
      setSaveError(undefined);

      if (hasPendingCatalogUrlChange) {
        // The saved settings reach the store, so `savedCatalogUrl` follows them and the banner goes away
        setIsSaved(true);
      } else {
        setHasSavedAndMustLeave(true);
      }
    } catch (error) {
      setIsSaved(false);
      setSaveError(error instanceof Error ? error.message : 'Unable to save settings');
    }
  };

  const onResetToDefaults = () => {
    // Only the form changes; the defaults are stored with Save, like any other edit
    setDraftSettings(mergeSettings(DEFAULT_SETTINGS));
    setSaveError(undefined);
    setIsSaved(false);
  };

  return (
    <div className="cs--settings-form">
      <div className="cs--settings-form__body">
        {hasPendingCatalogUrlChange && (
          <InlineNotification
            className="cs--settings-form__notification"
            kind="info"
            lowContrast
            hideCloseButton
            title="Catalog versions will be recomputed after saving a custom catalog."
            subtitle="Runtime selector versions still reflect the currently saved catalog URL. Save the settings to recompute the available Camel and testing catalogs options from the new catalog URL."
          />
        )}
        {catalogStatus === 'error' && (
          <ActionableNotification
            className="cs--settings-form__notification"
            kind="error"
            lowContrast
            hideCloseButton
            title="Failed to load catalog library."
            subtitle={catalogError?.message ?? 'Could not fetch catalog definitions'}
            actionButtonLabel="Retry"
            onActionButtonClick={retryCatalogFetch}
          />
        )}
        {saveError && (
          <InlineNotification
            className="cs--settings-form__notification"
            kind="error"
            lowContrast
            hideCloseButton
            title="Failed to save settings."
            subtitle={saveError}
          />
        )}
        {isSaved && (
          <InlineNotification
            className="cs--settings-form__notification"
            kind="success"
            lowContrast
            hideCloseButton
            title="Settings saved."
          />
        )}
        <KaotoForm
          data-testid="settings-form"
          showFilterField
          schema={settingsSchema as KaotoFormProps['schema']}
          model={draftSettings}
          onChange={onChangeModel}
          customFieldsFactory={customFieldsFactory}
        />
      </div>

      <div className="cs--settings-form__footer">
        {/* `size`: the fields of the form are rendered at the small density, so the button matches their height */}
        <Button data-testid="settings-form-save-btn" kind="primary" size="sm" onClick={onSave}>
          Save
        </Button>
        <Button
          data-testid="settings-form-reset-btn"
          kind="ghost"
          size="sm"
          disabled={isShowingDefaults}
          onClick={onResetToDefaults}
        >
          Reset to defaults
        </Button>
      </div>

      <Modal
        open={leaveBlocker.state === 'blocked'}
        danger
        size="sm"
        modalHeading="Discard unsaved changes?"
        primaryButtonText="Discard"
        secondaryButtonText="Keep editing"
        onRequestSubmit={() => {
          leaveBlocker.proceed?.();
        }}
        onRequestClose={() => {
          leaveBlocker.reset?.();
        }}
        data-testid="settings-form-discard-modal"
      >
        <p>The changes you made to the settings will be lost.</p>
      </Modal>
    </div>
  );
};
