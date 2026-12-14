import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import travelReducer from '../redux/travelSlice.js';
import { SearchProvider, useSearchContext } from '../context/SearchContext.jsx';
import { AppProvider, useAppContext } from '../context/AppContext.jsx';
import Bus from './Bus.jsx';
import { fetchBuses } from '../services/api.js';

vi.mock('../services/api.js', () => ({
  fetchBuses: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const sampleBuses = [
  {
    id: 1,
    operator: 'Volvo Multi-Axle',
    type: 'Sleeper',
    from: 'Chandigarh',
    to: 'Delhi',
    departureTime: '10:00 PM',
    arrivalTime: '05:00 AM',
    durationHours: 7,
    durationLabel: '7h',
    price: 1200,
    seatsAvailable: 18,
    amenities: ['AC', 'Sleeper', 'WiFi', 'Charging'],
    comfortFactors: {
      sleeper: true,
      ac: true,
      wifi: true,
      charging: true,
      seatQuality: 8,
    },
    route: ['Chandigarh', 'Karnal', 'Panipat', 'Delhi'],
  },
  {
    id: 2,
    operator: 'Zoom Yatra Express',
    type: 'Seater',
    from: 'Chandigarh',
    to: 'Delhi',
    departureTime: '06:30 AM',
    arrivalTime: '11:30 AM',
    durationHours: 5,
    durationLabel: '5h',
    price: 1500,
    seatsAvailable: 32,
    amenities: ['AC', 'Charging'],
    comfortFactors: {
      sleeper: false,
      ac: true,
      wifi: false,
      charging: true,
      seatQuality: 6,
    },
    route: ['Chandigarh', 'Ambala', 'Delhi'],
  },
  {
    id: 3,
    operator: 'HighwayKing Travels',
    type: 'Non-AC',
    from: 'Chandigarh',
    to: 'Delhi',
    departureTime: '11:15 PM',
    arrivalTime: '05:15 AM',
    durationHours: 6,
    durationLabel: '6h',
    price: 500,
    seatsAvailable: 25,
    amenities: ['Charging'],
    comfortFactors: {
      sleeper: false,
      ac: false,
      wifi: false,
      charging: true,
      seatQuality: 7,
    },
    route: ['Chandigarh', 'Rajpura', 'Delhi'],
  },
];

function SearchAndAppObserver() {
  const { latestBusSearch } = useSearchContext();
  const { recentSearches, recentSeenTicket } = useAppContext();
  return (
    <div data-testid="bus-context-observer">
      {latestBusSearch
        ? `${latestBusSearch.fromCity}-${latestBusSearch.toCity}-${latestBusSearch.busType}-${latestBusSearch.date}`
        : 'none'}
      {' | '}
      {recentSearches.length}
      {' | '}
      {recentSeenTicket ? recentSeenTicket.name : 'no-ticket'}
    </div>
  );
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

function renderBusPage(savedTrips = []) {
  const store = createTestStore(savedTrips);

  const view = render(
    <Provider store={store}>
      <SearchProvider>
        <AppProvider>
          <Bus />
          <SearchAndAppObserver />
        </AppProvider>
      </SearchProvider>
    </Provider>
  );

  return { ...view, store };
}

describe('Bus page integration', () => {
  it('shows loading state while fetch is pending and hides it after buses load', async () => {
    let resolveFetch;
    fetchBuses.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFetch = resolve;
      })
    );

    renderBusPage();

    expect(screen.getByRole('heading', { name: 'Loading Bus Schedules...' })).toBeInTheDocument();
    expect(screen.queryByText('No Bus Records Available')).not.toBeInTheDocument();

    resolveFetch(sampleBuses);

    expect(await screen.findByRole('heading', { name: 'Volvo Multi-Axle' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Loading Bus Schedules...' })).not.toBeInTheDocument();
    expect(fetchBuses).toHaveBeenCalledWith(expect.any(AbortSignal));
  });

  it('renders fetched bus operators, route details, comfort ratings, and prices', async () => {
    fetchBuses.mockResolvedValueOnce(sampleBuses);

    renderBusPage();

    expect(await screen.findByRole('heading', { name: 'Volvo Multi-Axle' })).toBeInTheDocument();
    expect(screen.getByText('₹1200')).toBeInTheDocument();
    expect(screen.getByText('10:00 PM')).toBeInTheDocument();
    expect(screen.getByText('05:00 AM')).toBeInTheDocument();
    expect(screen.getByText('96/100')).toBeInTheDocument();
    expect(screen.getByText('🟢 18 Seats left')).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Zoom Yatra Express' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'HighwayKing Travels' })).toBeInTheDocument();
  });

  it('renders empty state when the API returns an empty array', async () => {
    fetchBuses.mockResolvedValueOnce([]);

    renderBusPage();

    expect(await screen.findByRole('heading', { name: 'No Bus Records Available' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Unable to Load Bus Schedules' })).not.toBeInTheDocument();
  });

  it('renders error state on API failure and retries when clicking Retry', async () => {
    const user = userEvent.setup();
    fetchBuses
      .mockRejectedValueOnce(new Error('Road API unavailable'))
      .mockResolvedValueOnce(sampleBuses);

    renderBusPage();

    expect(await screen.findByRole('heading', { name: 'Unable to Load Bus Schedules' })).toBeInTheDocument();
    expect(screen.getByText('Road API unavailable')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Retry/i }));

    expect(await screen.findByRole('heading', { name: 'Volvo Multi-Axle' })).toBeInTheDocument();
    expect(fetchBuses).toHaveBeenCalledTimes(2);
  });

  it('validates search date, updates Context API, and filters by bus configuration and result filters', async () => {
    const user = userEvent.setup();
    fetchBuses.mockResolvedValueOnce(sampleBuses);

    renderBusPage();
    await screen.findByRole('heading', { name: 'Volvo Multi-Axle' });

    const fromInput = screen.getByPlaceholderText('Chandigarh');
    const toInput = screen.getByPlaceholderText('Delhi');
    const dateInput = screen.getByPlaceholderText('DD-MM-YYYY');
    const searchBtn = screen.getByRole('button', { name: 'Search Buses' });

    // Missing date triggers validation error
    await user.click(searchBtn);
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a travel date.');

    // Filter results using Sleeper Only / AC Coach Only / Show All
    await user.click(screen.getByRole('button', { name: 'Sleeper Only' }));
    expect(screen.getByRole('heading', { name: 'Volvo Multi-Axle' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Zoom Yatra Express' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Show All' }));
    expect(screen.getByRole('heading', { name: 'HighwayKing Travels' })).toBeInTheDocument();

    // Update cities, swap them, choose Non-AC type, and submit valid date
    await user.clear(fromInput);
    await user.type(fromInput, 'Jaipur');
    await user.clear(toInput);
    await user.type(toInput, 'Udaipur');
    await user.click(screen.getByTitle('Swap cities'));

    expect(fromInput).toHaveValue('Udaipur');
    expect(toInput).toHaveValue('Jaipur');

    await user.click(screen.getByRole('button', { name: 'Non-AC' }));
    await user.type(dateInput, '25-12-2030');
    await user.click(searchBtn);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByTestId('bus-context-observer')).toHaveTextContent(
      'Udaipur-Jaipur-Non-AC-25-12-2030 | 1 | Volvo Multi-Axle (Sleeper)'
    );
    // Bus page filters by busType (Non-AC), not by city names
    expect(screen.getByRole('heading', { name: 'HighwayKing Travels' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Volvo Multi-Axle' })).not.toBeInTheDocument();
  });

  it('sorts buses by Best Comfort, Low Price, and Fast Route', async () => {
    const user = userEvent.setup();
    fetchBuses.mockResolvedValueOnce(sampleBuses);

    renderBusPage();
    await screen.findByRole('heading', { name: 'Volvo Multi-Axle' });

    const operatorNames = ['Volvo Multi-Axle', 'Zoom Yatra Express', 'HighwayKing Travels'];
    const getDisplayedOperators = () =>
      screen
        .getAllByRole('heading', { level: 3 })
        .filter((h) => operatorNames.includes(h.textContent))
        .map((h) => h.textContent);

    // Default: Best Comfort (96, 47, 29)
    expect(getDisplayedOperators()).toEqual([
      'Volvo Multi-Axle',
      'Zoom Yatra Express',
      'HighwayKing Travels',
    ]);

    // Low Price (500, 1200, 1500)
    await user.click(screen.getByRole('button', { name: /Low Price/i }));
    expect(getDisplayedOperators()).toEqual([
      'HighwayKing Travels',
      'Volvo Multi-Axle',
      'Zoom Yatra Express',
    ]);

    // Fast Route (5h, 6h, 7h)
    await user.click(screen.getByRole('button', { name: /Fast Route/i }));
    expect(getDisplayedOperators()).toEqual([
      'Zoom Yatra Express',
      'HighwayKing Travels',
      'Volvo Multi-Axle',
    ]);
  });

  it('saves and unsaves a bus in the Redux store', async () => {
    const user = userEvent.setup();
    fetchBuses.mockResolvedValueOnce(sampleBuses);

    const { store } = renderBusPage();
    await screen.findByRole('heading', { name: 'Volvo Multi-Axle' });

    const saveButtons = screen.getAllByRole('button', { name: '★ Save' });
    await user.click(saveButtons[0]);

    expect(store.getState().travel.savedTrips).toEqual([
      {
        id: 'bus-1',
        name: 'Volvo Multi-Axle (Sleeper)',
        mode: 'Bus',
        from: 'Chandigarh',
        to: 'Delhi',
        price: 1200,
        icon: '🚌',
      },
    ]);
    expect(screen.getByRole('button', { name: '✓ Saved' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '✓ Saved' }));
    expect(store.getState().travel.savedTrips).toEqual([]);
  });

  it('opens and closes BusDetails modal and transitions into BookingForm on Book Seats Now', async () => {
    const user = userEvent.setup();
    fetchBuses.mockResolvedValueOnce(sampleBuses);

    renderBusPage();
    await screen.findByRole('heading', { name: 'Volvo Multi-Axle' });

    const viewButtons = screen.getAllByRole('button', { name: /View & Book/i });
    await user.click(viewButtons[0]);

    // BusDetails modal is open
    expect(screen.getByRole('heading', { name: 'Boarding & Dropping Points' })).toBeInTheDocument();
    expect(screen.getByText('Karnal')).toBeInTheDocument();
    expect(screen.getByText('Panipat')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Book Seats Now →' })).toBeInTheDocument();

    // Close BusDetails modal
    await user.click(screen.getByRole('button', { name: '✕' }));
    expect(screen.queryByRole('button', { name: 'Book Seats Now →' })).not.toBeInTheDocument();

    // Reopen and transition into BookingForm
    await user.click(viewButtons[0]);
    await user.click(screen.getByRole('button', { name: 'Book Seats Now →' }));

    expect(screen.queryByRole('button', { name: 'Book Seats Now →' })).not.toBeInTheDocument();
    expect(screen.getByText(/Book Your Ticket/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Volvo Multi-Axle (Sleeper)' })
    ).toBeInTheDocument();
    expect(screen.getByText(/10:00 PM – 05:00 AM/)).toBeInTheDocument();
  });
});
