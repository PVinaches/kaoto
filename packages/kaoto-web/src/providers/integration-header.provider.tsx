import { createContext, Dispatch, SetStateAction } from 'react';

import { BreadcrumbLink } from '../components/Breadcrumbs/Breadcrumbs';

export type ViewMode = 'design' | 'code';

export interface IIntegrationHeaderContext {
  breadcrumbItems: BreadcrumbLink[];
  current: string;
  /** The name of the open page, shown in the middle of the top bar by pages that have no trail of their own */
  pageTitle: string;
  viewMode: ViewMode;
  setViewMode: Dispatch<SetStateAction<ViewMode>>;
  setBreadcrumbItems: Dispatch<SetStateAction<BreadcrumbLink[]>>;
  setCurrent: Dispatch<SetStateAction<string>>;
  setPageTitle: Dispatch<SetStateAction<string>>;
}

export const IntegrationHeaderContext = createContext<IIntegrationHeaderContext | null>(null);
