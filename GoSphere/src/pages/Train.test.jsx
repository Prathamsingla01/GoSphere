import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import travelReducer from '../redux/travelSlice.js';
import { SearchProvider, useSearchContext } from '../context/SearchContext.jsx';
import { AppProvider, useAppContext } from '../context/AppContext.jsx';
import Train from './Train.jsx';
import { fetchTrains } from '../services/api.js';

vi.mock('../services/api.js', () => ({
  fetchTrains: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const sampleTrains = [
  {
    id: 1,
    name: 'Vande Bharat Express',
    number: '22439',
    from: 'Delhi',
    to: 'Chandigarh',
    depTime: '06:00 AM',
    arrTime: '09:20 AM',
    durationLabel: '3h 20m',
    durationMinutes: 200,
    price: 850,
    classes: ['Executive Chair Car', 'AC Chair Car'],
    score: { overall: 94, speed: 96, value: 82, comfort: 95, eco: 90 },
  },
  {
    id: 2,
    name: 'Shatabdi Express',
    number: '12005',
    from: 'Delhi',
    to: 'Chandigarh',
    depTime: '07:40 AM',
    arrTime: '10:30 AM',
    durationLabel: '2h 50m',
    durationMinutes: 170,
    price: 950,
    classes: ['AC Chair Car', 'Executive Chair Car'],
    score: { overall: 86, speed: 90, value: 85, comfort: 88, eco: 84 },
  },
  {
    id: 3,
    name: 'Jan Shatabdi Express',
    number: '12046',
    from: 'Delhi',
    to: 'Chandigarh',
    depTime: '05:15 AM',
    arrTime: '09:15 AM',
    durationLabel: '4h 00m',
    durationMinutes: 240,
    price: 410,
    classes: ['AC Chair Car', 'Second Sitting'],
    score: { overall: 74, speed: 78, value: 90, comfort: 68, eco: 80 },
  },
];

function SearchAndAppObserver() {
  const { latestSearch } = useSearchContext();
  const { recentSearches, recentSeenTicket } = useAppContext();
  return (
    <div data-testid="context-observer">
      {latestSearch ? `${latestSearch.from}-${latestSearch.to}-${latestSearch.date}` : 'none'}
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

function renderTrainPage(savedTrips = []) {
  const store = createTestStore(savedTrips);

  const view = render(
    <Provider store={store}>
      <SearchProvider>
        <AppProvider>
          <Train />
          <SearchAndAppObserver />
        </AppProvider>
      </SearchProvider>
    </Provider>
  );

  return { ...view, store };
}

describe('Train page integration', () => {
  it('shows loading state while fetch is pending and hides it after trains load', async () => {
    let resolveFetch;
    fetchTrains.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFetch = resolve;
      })
    );

    renderTrainPage();

    expect(screen.getByRole('heading', { name: 'Loading Train Schedules...' })).toBeInTheDocument();
    expect(screen.queryByText('No Train Records Available')).not.toBeInTheDocument();

    resolveFetch(sampleTrains);

    expect(await screen.findByRole('heading', { name: 'Vande Bharat Express' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Loading Train Schedules...' })).not.toBeInTheDocument();
    expect(fetchTrains).toHaveBeenCalledWith(expect.any(AbortSignal));
  });

  it('renders fetched train details after a successful API response', async () => {
    fetchTrains.mockResolvedValueOnce(sampleTrains);

    renderTrainPage();

    expect(await screen.findByRole('heading', { name: 'Vande Bharat Express' })).toBeInTheDocument();
    expect(screen.getByText('Train No. 22439')).toBeInTheDocument();
    expect(screen.getByText('💰 Starting ₹850')).toBeInTheDocument();
    expect(screen.getByText('3h 20m')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Shatabdi Express' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Jan Shatabdi Express' })).toBeInTheDocument();
  });

  it('renders the empty state when the API returns an empty array', async () => {
    fetchTrains.mockResolvedValueOnce([]);

    renderTrainPage();

    expect(await screen.findByRole('heading', { name: 'No Train Records Available' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Unable to Load Train Schedules' })).not.toBeInTheDocument();
  });

  it('renders error state on API failure and retries when clicking Retry', async () => {
    const user = userEvent.setup();
    fetchTrains
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce(sampleTrains);

    renderTrainPage();

    expect(await screen.findByRole('heading', { name: 'Unable to Load Train Schedules' })).toBeInTheDocument();
    expect(screen.getByText('Network unavailable')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Retry/i }));

    expect(await screen.findByRole('heading', { name: 'Vande Bharat Express' })).toBeInTheDocument();
    expect(fetchTrains).toHaveBeenCalledTimes(2);
  });

  it('validates date input, swaps stations, and updates SearchContext and AppContext on search', async () => {
    const user = userEvent.setup();
    fetchTrains.mockResolvedValueOnce(sampleTrains);

    renderTrainPage();
    await screen.findByRole('heading', { name: 'Vande Bharat Express' });

    const fromInput = screen.getByLabelText('From');
    const toInput = screen.getByLabelText('To');
    const dateInput = screen.getByLabelText('Journey Date');
    const searchBtn = screen.getByRole('button', { name: /Search Trains/i });

    // Missing date triggers validation error
    await user.click(searchBtn);
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a travel date.');

    // Enter custom stations, swap them, and submit a valid future date
    await user.clear(fromInput);
    await user.type(fromInput, 'Jaipur');
    await user.clear(toInput);
    await user.type(toInput, 'Delhi');
    await user.click(screen.getByRole('button', { name: 'Swap stations' }));

    expect(fromInput).toHaveValue('Delhi');
    expect(toInput).toHaveValue('Jaipur');

    await user.type(dateInput, '25-12-2030');
    await user.click(searchBtn);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByTestId('context-observer')).toHaveTextContent(
      'Delhi-Jaipur-25-12-2030 | 1 | Vande Bharat Express'
    );
  });

  it('sorts trains by Best Overall, Fastest, and Cheapest', async () => {
    const user = userEvent.setup();
    fetchTrains.mockResolvedValueOnce(sampleTrains);

    renderTrainPage();
    await screen.findByRole('heading', { name: 'Vande Bharat Express' });

    const getTrainOrder = () =>
      screen
        .getAllByRole('heading', { level: 3 })
        .filter((h) => /Express/i.test(h.textContent))
        .map((h) => h.textContent);

    // Default: Best Overall (94, 86, 74)
    expect(getTrainOrder()).toEqual([
      'Vande Bharat Express',
      'Shatabdi Express',
      'Jan Shatabdi Express',
    ]);

    // Fastest (170m, 200m, 240m)
    await user.click(screen.getByRole('button', { name: /Fastest/i }));
    expect(getTrainOrder()).toEqual([
      'Shatabdi Express',
      'Vande Bharat Express',
      'Jan Shatabdi Express',
    ]);

    // Cheapest (410, 850, 950)
    await user.click(screen.getByRole('button', { name: /Cheapest/i }));
    expect(getTrainOrder()).toEqual([
      'Jan Shatabdi Express',
      'Vande Bharat Express',
      'Shatabdi Express',
    ]);
  });

  it('saves and unsaves a train in the Redux store', async () => {
    const user = userEvent.setup();
    fetchTrains.mockResolvedValueOnce(sampleTrains);

    const { store } = renderTrainPage();
    await screen.findByRole('heading', { name: 'Vande Bharat Express' });

    const saveButtons = screen.getAllByRole('button', { name: '★ Save' });
    await user.click(saveButtons[0]);

    expect(store.getState().travel.savedTrips).toEqual([
      {
        id: 'train-1',
        name: 'Vande Bharat Express',
        mode: 'Train',
        from: 'Delhi',
        to: 'Chandigarh',
        price: 850,
        icon: '🚆',
      },
    ]);
    expect(screen.getByRole('button', { name: '✓ Saved' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '✓ Saved' }));
    expect(store.getState().travel.savedTrips).toEqual([]);
  });

  it('opens BookingForm with the selected train details when clicking Book Ticket', async () => {
    const user = userEvent.setup();
    fetchTrains.mockResolvedValueOnce(sampleTrains);

    renderTrainPage();
    await screen.findByRole('heading', { name: 'Vande Bharat Express' });

    const bookButtons = screen.getAllByRole('button', { name: /Book Ticket/i });
    await user.click(bookButtons[1]);

    expect(screen.getByText(/Book Your Ticket/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Shatabdi Express' })).toBeInTheDocument();
    expect(screen.getByText(/07:40 AM – 10:30 AM/)).toBeInTheDocument();
  });
});
