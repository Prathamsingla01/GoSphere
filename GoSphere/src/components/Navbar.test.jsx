import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import travelReducer, { saveTrip, removeTrip } from '../redux/travelSlice.js';
import Navbar from './Navbar.jsx';

afterEach(() => {
  cleanup();
});

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="current-path">{location.pathname}</div>;
}

function createTestStore(savedTrips = []) {
  return configureStore({
    reducer: {
      travel: travelReducer,
    },
    preloadedState: {
      travel: { savedTrips },
    },
  });
}

function renderNavbar({ initialRoute = '/', savedTrips = [] } = {}) {
  const store = createTestStore(savedTrips);

  const view = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Navbar />
        <LocationDisplay />
      </MemoryRouter>
    </Provider>
  );

  return { ...view, store };
}

describe('Navbar component', () => {
  it('renders brand logo, main navigation links, and saved trips button', () => {
    renderNavbar();

    expect(screen.getByRole('link', { name: /GoSphere/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Trains' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Flights' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buses' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Book Travel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Saved \(0\)/i })).toBeInTheDocument();
  });

  it('navigates between Home, Trains, Flights, and Buses routes', async () => {
    const user = userEvent.setup();
    renderNavbar({ initialRoute: '/train' });

    expect(screen.getByTestId('current-path')).toHaveTextContent('/train');
    expect(screen.getByRole('link', { name: 'Trains' })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('link', { name: 'Flights' }));
    expect(screen.getByTestId('current-path')).toHaveTextContent('/flight');
    expect(screen.getByRole('link', { name: 'Flights' })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('link', { name: 'Buses' }));
    expect(screen.getByTestId('current-path')).toHaveTextContent('/bus');
    expect(screen.getByRole('link', { name: 'Buses' })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('link', { name: 'Home' }));
    expect(screen.getByTestId('current-path')).toHaveTextContent('/');
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('link', { name: 'Trains' }));
    expect(screen.getByTestId('current-path')).toHaveTextContent('/train');
  });

  it('displays initial saved trips count from Redux and updates when store state changes', () => {
    const initialTrips = [
      { id: 'train-1', name: 'Vande Bharat Express', mode: 'Train', from: 'Delhi', to: 'Chandigarh', price: 850 },
      { id: 'flight-1', name: 'IndiGo (6E 234)', mode: 'Flight', from: 'Delhi', to: 'Mumbai', price: 4299 },
    ];
    const { store } = renderNavbar({ savedTrips: initialTrips });

    expect(screen.getByRole('button', { name: /Saved \(2\)/i })).toBeInTheDocument();

    act(() => {
      store.dispatch(
        saveTrip({ id: 'bus-1', name: 'Volvo Multi-Axle', mode: 'Bus', from: 'Chandigarh', to: 'Delhi', price: 1200 })
      );
    });
    expect(screen.getByRole('button', { name: /Saved \(3\)/i })).toBeInTheDocument();

    act(() => {
      store.dispatch(removeTrip('train-1'));
    });
    expect(screen.getByRole('button', { name: /Saved \(2\)/i })).toBeInTheDocument();
  });

  it('opens and closes the SavedTripsModal from the Saved button', async () => {
    const user = userEvent.setup();
    renderNavbar();

    expect(screen.queryByRole('heading', { name: /Shortlisted Journeys/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Saved \(0\)/i }));
    expect(screen.getByRole('heading', { name: /Shortlisted Journeys \(0\)/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close modal' }));
    expect(screen.queryByRole('heading', { name: /Shortlisted Journeys/i })).not.toBeInTheDocument();
  });

  it('opens and closes the mobile menu when toggling the menu button', async () => {
    const user = userEvent.setup();
    renderNavbar();

    const toggleButton = screen.getByRole('button', { name: 'Toggle menu' });
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: /Saved Journeys/i })).not.toBeInTheDocument();

    await user.click(toggleButton);
    expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: /Saved Journeys \(0\)/i })).toBeInTheDocument();

    await user.click(toggleButton);
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: /Saved Journeys/i })).not.toBeInTheDocument();
  });
});
