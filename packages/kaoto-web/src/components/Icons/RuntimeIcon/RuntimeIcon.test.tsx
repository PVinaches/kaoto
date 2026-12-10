import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { getRuntimeIcon } from './RuntimeIcon';

describe('RuntimeIcon', () => {
  it.each([
    ['Camel Main 4.0.0.redhat-00001', 'Red Hat logo'],
    ['Citrus 4.1.0', 'Citrus logo'],
    ['Quarkus 3.2.0', 'Quarkus logo'],
    ['Spring Boot 3.1.0', 'Spring Boot logo'],
    ['Camel Main 4.0.0', 'Apache Camel logo'],
    ['', 'Apache Camel logo'],
  ])('renders the %s icon as %s', (runtimeName, expectedAlt) => {
    render(<>{getRuntimeIcon(runtimeName)}</>);
    expect(screen.getByAltText(expectedAlt)).toBeInTheDocument();
  });
});
