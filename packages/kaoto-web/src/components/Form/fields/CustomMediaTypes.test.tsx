import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CustomMediaTypes } from './CustomMediaTypes';

describe('CustomMediaTypes', () => {
  it('renders the ArrayBadgesField with the custom media type placeholder', () => {
    render(<CustomMediaTypes propName="rest.customMediaTypes" />);
    expect(screen.getByPlaceholderText('Add media type (e.g., application/vnd.api+json)')).toBeInTheDocument();
  });
});
