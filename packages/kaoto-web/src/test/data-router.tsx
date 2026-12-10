import { render } from '@testing-library/react';
import { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';

/**
 * Renders what `useBlocker` can live in: a data router, the kind `main.tsx` mounts, where one splat route holds the
 * `ui` (and so the `Routes` it may have). The `router` lets a test navigate.
 */
export const renderInDataRouter = (ui: ReactNode, initialPath: string) => {
  const router = createMemoryRouter([{ path: '*', element: ui }], { initialEntries: [initialPath] });

  return { router, ...render(<RouterProvider router={router} />) };
};
