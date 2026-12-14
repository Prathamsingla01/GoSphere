import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

describe('Testing Environment Smoke Test', () => {
  it('renders a React element in jsdom and finds its text', () => {
    render(<div>GoSphere Testing Ready</div>);
    expect(screen.getByText('GoSphere Testing Ready')).toBeInTheDocument();
  });
});
