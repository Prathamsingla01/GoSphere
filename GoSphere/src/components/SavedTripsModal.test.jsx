import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import travelReducer from '../redux/travelSlice.js';
import SavedTripsModal from './SavedTripsModal.jsx';

afterEach(() => {
  cleanup();
});

const sampleTrips = [
  {
    id: 'train-1',
    name: 'Vande Bharat Express',
    mode: 'Train',
    from: 'Delhi',
    to: 'Chandigarh',
    price: 850,
    icon: '🚆',
  },
  {
    id: 'flight-1',
    name: 'IndiGo (6E 234)',
    mode: 'Flight',
    from: 'Delhi',
    to: 'Mumbai',
    price: 4299,
    icon: '✈️',
  },
];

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

function renderSavedTripsModal({ isOpen = true, savedTrips = [], onClose = vi.fn(), onBookTrip } = {}) {
  const store = createTestStore(savedTrips);

  const view = render(
    <Provider store={store}>
      <SavedTripsModal isOpen={isOpen} onClose={onClose} onBookTrip={onBookTrip} />
    </Provider>
  );

  return { ...view, store, onClose, onBookTrip };
}

describe('SavedTripsModal component', () => {
  it('renders nothing when isOpen is false', () => {
    renderSavedTripsModal({ isOpen: false, savedTrips: sampleTrips });
    expect(screen.queryByRole('heading', { name: /Shortlisted Journeys/i })).not.toBeInTheDocument();
  });

  it('displays the empty state when Redux savedTrips is empty', () => {
    renderSavedTripsModal({ isOpen: true, savedTrips: [] });

    expect(screen.getByRole('heading', { name: 'Shortlisted Journeys (0)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close modal' })).toBeInTheDocument();
    expect(screen.getByText('No journeys shortlisted yet.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear All' })).not.toBeInTheDocument();
  });

  it('renders saved journeys from Redux with count, mode, route, and fare', () => {
    renderSavedTripsModal({ savedTrips: sampleTrips });

    expect(screen.getByRole('heading', { name: 'Shortlisted Journeys (2)' })).toBeInTheDocument();
    expect(screen.getByText('Vande Bharat Express')).toBeInTheDocument();
    expect(screen.getByText('Train')).toBeInTheDocument();
    expect(screen.getByText('Delhi → Chandigarh | ₹850')).toBeInTheDocument();

    expect(screen.getByText('IndiGo (6E 234)')).toBeInTheDocument();
    expect(screen.getByText('Flight')).toBeInTheDocument();
    expect(screen.getByText('Delhi → Mumbai | ₹4299')).toBeInTheDocument();
  });

  it('removes one saved trip via Redux when clicking Remove while keeping the other', async () => {
    const user = userEvent.setup();
    renderSavedTripsModal({ savedTrips: sampleTrips });

    const removeButtons = screen.getAllByRole('button', { name: 'Remove' });
    expect(removeButtons).toHaveLength(2);

    await user.click(removeButtons[0]);

    expect(screen.queryByText('Vande Bharat Express')).not.toBeInTheDocument();
    expect(screen.getByText('IndiGo (6E 234)')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Shortlisted Journeys (1)' })).toBeInTheDocument();
  });

  it('clears all saved trips when clicking Clear All', async () => {
    const user = userEvent.setup();
    renderSavedTripsModal({ savedTrips: sampleTrips });

    await user.click(screen.getByRole('button', { name: 'Clear All' }));

    expect(screen.getByRole('heading', { name: 'Shortlisted Journeys (0)' })).toBeInTheDocument();
    expect(screen.getByText('No journeys shortlisted yet.')).toBeInTheDocument();
  });

  it('calls onClose when clicking the close button', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSavedTripsModal({ savedTrips: sampleTrips });

    await user.click(screen.getByRole('button', { name: 'Close modal' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders Book buttons when onBookTrip is provided and calls onClose and onBookTrip with the trip', async () => {
    const user = userEvent.setup();
    const onBookTrip = vi.fn();
    const { onClose } = renderSavedTripsModal({ savedTrips: sampleTrips, onBookTrip });

    const bookButtons = screen.getAllByRole('button', { name: 'Book' });
    expect(bookButtons).toHaveLength(2);

    await user.click(bookButtons[1]);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onBookTrip).toHaveBeenCalledTimes(1);
    expect(onBookTrip).toHaveBeenCalledWith(sampleTrips[1]);
  });
});
