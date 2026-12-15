import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import App from './App.jsx';
import * as api from './services/api.js';

vi.mock('./services/api.js', () => ({
  fetchTrains: vi.fn(),
  fetchFlights: vi.fn(),
  fetchBuses: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.history.pushState({}, '', '/');
});

describe('App nested and lazy routing', () => {
  it('renders Home through the nested MainLayout on /', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Where Will Your Journey Take You?' })
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('banner')).getByRole('link', { name: 'Trains' })
    ).toBeInTheDocument();
  });

  it('lazy-loads the Train page at /train', async () => {
    api.fetchTrains.mockResolvedValueOnce([]);
    window.history.pushState({}, '', '/train');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Your Journey Begins on the Right Track.' })
    ).toBeInTheDocument();
  });

  it('renders NotFound page for invalid routes', async () => {
    window.history.pushState({}, '', '/does-not-exist');
    render(<App />);

    expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Home/i })).toBeInTheDocument();
  });
});
