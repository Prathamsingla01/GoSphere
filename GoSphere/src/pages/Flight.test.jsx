import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import travelReducer from '../redux/travelSlice.js';
import { SearchProvider, useSearchContext } from '../context/SearchContext.jsx';
import { AppProvider, useAppContext } from '../context/AppContext.jsx';
import Flight from './Flight.jsx';
import { fetchFlights } from '../services/api.js';

vi.mock('../services/api.js', () => ({
  fetchFlights: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const sampleFlights = [
  {
    id: 1,
    airline: 'IndiGo',
    flightNumber: '6E 234',
    from: 'Delhi',
    fromCode: 'DEL',
    to: 'Mumbai',
    toCode: 'BOM',
    departureTime: '08:30 AM',
    departureHour: 8,
    arrivalTime: '11:00 AM',
    duration: '2h 30m',
    durationMins: 150,
    stops: 0,
    travelClass: 'Economy',
    price: 3000,
    amenities: ['📶 Entertainment', '🍽️ Meals'],
  },
  {
    id: 2,
    airline: 'Air India',
    flightNumber: 'AI 101',
    from: 'Delhi',
    fromCode: 'DEL',
    to: 'Bangalore',
    toCode: 'BLR',
    departureTime: '06:15 AM',
    departureHour: 6,
    arrivalTime: '07:35 AM',
    duration: '1h 20m',
    durationMins: 80,
    stops: 0,
    travelClass: 'Business',
    price: 6000,
    amenities: ['🛋️ Lounge Access'],
  },
  {
    id: 3,
    airline: 'Vistara',
    flightNumber: 'UK 955',
    from: 'Mumbai',
    fromCode: 'BOM',
    to: 'Goa',
    toCode: 'GOA',
    departureTime: '01:00 PM',
    departureHour: 13,
    arrivalTime: '02:40 PM',
    duration: '1h 40m',
    durationMins: 100,
    stops: 1,
    travelClass: 'Economy',
    price: 2500,
    amenities: ['🍽️ Meals', '🧳 Cabin Baggage'],
  },
];

function SearchAndAppObserver() {
  const { latestFlightSearch } = useSearchContext();
  const { recentSearches, recentSeenTicket } = useAppContext();
  return (
    <div data-testid="flight-context-observer">
      {latestFlightSearch
        ? `${latestFlightSearch.fromCity}-${latestFlightSearch.toCity}-${latestFlightSearch.adults}-${latestFlightSearch.travelClass}-${latestFlightSearch.date}`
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

function renderFlightPage(savedTrips = []) {
  const store = createTestStore(savedTrips);

  const view = render(
    <Provider store={store}>
      <SearchProvider>
        <AppProvider>
          <Flight />
          <SearchAndAppObserver />
        </AppProvider>
      </SearchProvider>
    </Provider>
  );

  return { ...view, store };
}

describe('Flight page integration', () => {
  it('shows loading state while fetch is pending and hides it after flights load', async () => {
    let resolveFetch;
    fetchFlights.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFetch = resolve;
      })
    );

    renderFlightPage();

    expect(screen.getByRole('heading', { name: 'Loading Flight Schedules...' })).toBeInTheDocument();
    expect(screen.queryByText('No Flight Records Available')).not.toBeInTheDocument();

    resolveFetch(sampleFlights);

    expect(await screen.findByText('IndiGo')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Loading Flight Schedules...' })).not.toBeInTheDocument();
    expect(fetchFlights).toHaveBeenCalledWith(expect.any(AbortSignal));
  });

  it('renders fetched flight cards with airline, flight number, route, duration, and price', async () => {
    fetchFlights.mockResolvedValueOnce(sampleFlights);

    renderFlightPage();

    expect(await screen.findByText('IndiGo')).toBeInTheDocument();
    expect(screen.getByText('6E 234')).toBeInTheDocument();
    expect(screen.getByText('⏱ 2h 30m')).toBeInTheDocument();
    expect(screen.getByText('💰 ₹3,000')).toBeInTheDocument();

    expect(screen.getByText('Air India')).toBeInTheDocument();
    expect(screen.getByText('AI 101')).toBeInTheDocument();
    expect(screen.getByText('Vistara')).toBeInTheDocument();
    expect(screen.getByText('UK 955')).toBeInTheDocument();
    expect(screen.getByText('1 stop')).toBeInTheDocument();
  });

  it('renders empty state when the API returns an empty array', async () => {
    fetchFlights.mockResolvedValueOnce([]);

    renderFlightPage();

    expect(await screen.findByRole('heading', { name: 'No Flight Records Available' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Unable to Load Flight Schedules' })).not.toBeInTheDocument();
  });

  it('renders error state on API failure and retries when clicking Retry', async () => {
    const user = userEvent.setup();
    fetchFlights
      .mockRejectedValueOnce(new Error('Sky server down'))
      .mockResolvedValueOnce(sampleFlights);

    renderFlightPage();

    expect(await screen.findByRole('heading', { name: 'Unable to Load Flight Schedules' })).toBeInTheDocument();
    expect(screen.getByText('Sky server down')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Retry/i }));

    expect(await screen.findByText('IndiGo')).toBeInTheDocument();
    expect(fetchFlights).toHaveBeenCalledTimes(2);
  });

  it('supports city swap, passenger selector, travel class toggle, date validation, and search submission', async () => {
    const user = userEvent.setup();
    fetchFlights.mockResolvedValueOnce(sampleFlights);

    renderFlightPage();
    await screen.findByText('IndiGo');

    const fromInput = screen.getByPlaceholderText('Delhi (DEL)');
    const toInput = screen.getByPlaceholderText('Mumbai (BOM)');
    const dateInput = screen.getByPlaceholderText('DD-MM-YYYY');
    const searchBtn = screen.getByRole('button', { name: 'Search Flights' });

    // Missing date shows validation error
    await user.click(searchBtn);
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a travel date.');

    // Update cities, swap them, increase passengers to 2, select Business class
    await user.clear(fromInput);
    await user.type(fromInput, 'Chennai');
    await user.clear(toInput);
    await user.type(toInput, 'Goa');
    await user.click(screen.getByRole('button', { name: 'Swap cities' }));

    expect(fromInput).toHaveValue('Goa');
    expect(toInput).toHaveValue('Chennai');

    await user.click(screen.getByRole('button', { name: '+' }));
    await user.click(screen.getByRole('button', { name: 'Business' }));
    await user.type(dateInput, '25-12-2030');
    await user.click(searchBtn);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Flights from Goa to Chennai' })).toBeInTheDocument();
    expect(screen.getByText('25-12-2030 · 2 passengers · Business')).toBeInTheDocument();
    expect(screen.getByTestId('flight-context-observer')).toHaveTextContent(
      'Goa-Chennai-2-Business-25-12-2030 | 1 | IndiGo (6E 234)'
    );
  });

  it('sorts flights by Cheapest, Fastest, and Best Value', async () => {
    const user = userEvent.setup();
    fetchFlights.mockResolvedValueOnce(sampleFlights);

    renderFlightPage();
    await screen.findByText('6E 234');

    const getDisplayedFlightNumbers = () =>
      ['6E 234', 'AI 101', 'UK 955']
        .map((num) => ({ num, el: screen.getByText(num) }))
        .sort((a, b) =>
          a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
        )
        .map((item) => item.num);

    expect(getDisplayedFlightNumbers()).toEqual(['6E 234', 'AI 101', 'UK 955']);

    // Cheapest: 2500 (UK 955), 3000 (6E 234), 6000 (AI 101)
    await user.click(screen.getByRole('button', { name: /Cheapest/i }));
    expect(getDisplayedFlightNumbers()).toEqual(['UK 955', '6E 234', 'AI 101']);

    // Fastest: 80m (AI 101), 100m (UK 955), 150m (6E 234)
    await user.click(screen.getByRole('button', { name: /Fastest/i }));
    expect(getDisplayedFlightNumbers()).toEqual(['AI 101', 'UK 955', '6E 234']);

    // Best Value: 20/min (6E 234), 25/min (UK 955), 75/min (AI 101)
    await user.click(screen.getByRole('button', { name: /Best Value/i }));
    expect(getDisplayedFlightNumbers()).toEqual(['6E 234', 'UK 955', 'AI 101']);
  });

  it('saves and unsaves a flight in the Redux store', async () => {
    const user = userEvent.setup();
    fetchFlights.mockResolvedValueOnce(sampleFlights);

    const { store } = renderFlightPage();
    await screen.findByText('IndiGo');

    const saveButtons = screen.getAllByRole('button', { name: '★ Save' });
    await user.click(saveButtons[0]);

    expect(store.getState().travel.savedTrips).toEqual([
      {
        id: 'flight-1',
        name: 'IndiGo (6E 234)',
        mode: 'Flight',
        from: 'Delhi',
        to: 'Mumbai',
        price: 3000,
        icon: '✈️',
      },
    ]);
    expect(screen.getByRole('button', { name: '✓ Saved' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '✓ Saved' }));
    expect(store.getState().travel.savedTrips).toEqual([]);
  });

  it('opens and closes FlightDetails modal and transitions into BookingForm on Book', async () => {
    const user = userEvent.setup();
    fetchFlights.mockResolvedValueOnce(sampleFlights);

    renderFlightPage();
    await screen.findByText('IndiGo');

    const viewButtons = screen.getAllByRole('button', { name: /View Flight/i });
    await user.click(viewButtons[0]);

    // FlightDetails modal is open
    expect(screen.getByRole('button', { name: 'Book This Flight →' })).toBeInTheDocument();
    expect(screen.getByText('Flight No.')).toBeInTheDocument();
    expect(screen.getByText('Amenities')).toBeInTheDocument();

    // Close modal using Close button
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('button', { name: 'Book This Flight →' })).not.toBeInTheDocument();

    // Re-open and transition to BookingForm
    await user.click(viewButtons[0]);
    await user.click(screen.getByRole('button', { name: 'Book This Flight →' }));

    expect(screen.queryByRole('button', { name: 'Book This Flight →' })).not.toBeInTheDocument();
    expect(screen.getByText(/Book Your Ticket/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'IndiGo (6E 234)' })).toBeInTheDocument();
    expect(screen.getByText(/08:30 AM – 11:00 AM/)).toBeInTheDocument();
  });
});
