import { Navigate } from 'react-router';

/** The settings page moved from `/config` to `/settings`. Replaces the history entry, so Back skips the redirect. */
const SettingsRedirect = () => <Navigate to="/settings" replace />;

export default SettingsRedirect;
