import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { SearchProvider, useSearchContext } from '../context/SearchContext.jsx';
import Home from './Home.jsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="home-current-path">{location.pathname}</div>;
}

function SearchSeeder() {
  const { setLatestSearch, setLatestFlightSearch, setLatestBusSearch } = useSearchContext();

  return (
    <button
      type="button"
      onClick={() => {
        setLatestSearch({ from: 'Delhi', to: 'Chandigarh', date: '25-12-2030' });
        setLatestFlightSearch({
          fromCity: 'Delhi',
          toCity: 'Mumbai',
          date: '26-12-2030',
          adults: 2,
          travelClass: 'Business',
        });
        setLatestBusSearch({
          fromCity: 'Chandigarh',
          toCity: 'Manali',
          date: '27-12-2030',
          busType: 'Sleeper',
        });
      }}
    >
      Seed Searches
    </button>
  );
}

function renderHome({ initialRoute = '/', withSeeder = false } = {}) {
  return render(
    <SearchProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        {withSeeder && <SearchSeeder />}
        <Home />
        <LocationDisplay />
      </MemoryRouter>
    </SearchProvider>
  );
}

describe('Home page integration', () => {
  it('renders hero, travel mode cards, travel assistant, and Why GoSphere sections', () => {
    renderHome();

    expect(
      screen.getByRole('heading', { name: 'Where Will Your Journey Take You?' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start Exploring/i })).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: 'Three ways to travel, one platform' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Trains/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Flights/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Buses/i })).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: 'Tell us what matters most' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save Money/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save Time/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Comfort/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Best Balance/i })).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Built to make travel simple' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'One Platform' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Easy Comparison' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Travel Your Way' })).toBeInTheDocument();
  });

  it('navigates to /train, /flight, and /bus when clicking travel mode cards', async () => {
    const user = userEvent.setup();
    renderHome();

    expect(screen.getByTestId('home-current-path')).toHaveTextContent('/');

    await user.click(screen.getByRole('link', { name: /Explore Trains/i }));
    expect(screen.getByTestId('home-current-path')).toHaveTextContent('/train');

    await user.click(screen.getByRole('link', { name: /Explore Flights/i }));
    expect(screen.getByTestId('home-current-path')).toHaveTextContent('/flight');

    await user.click(screen.getByRole('link', { name: /Explore Buses/i }));
    expect(screen.getByTestId('home-current-path')).toHaveTextContent('/bus');
  });

  it('does not render recent search cards when SearchContext has no searches', () => {
    renderHome();

    expect(screen.queryByText('YOUR RECENT TRAIN SEARCH')).not.toBeInTheDocument();
    expect(screen.queryByText('YOUR RECENT FLIGHT SEARCH')).not.toBeInTheDocument();
    expect(screen.queryByText('YOUR RECENT BUS SEARCH')).not.toBeInTheDocument();
  });

  it('displays recent train, flight, and bus searches from SearchContext and links back to each page', async () => {
    const user = userEvent.setup();
    renderHome({ withSeeder: true });

    await user.click(screen.getByRole('button', { name: 'Seed Searches' }));

    expect(screen.getByText('YOUR RECENT TRAIN SEARCH')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Delhi Chandigarh' })).toBeInTheDocument();
    expect(screen.getByText('Journey date: 25-12-2030')).toBeInTheDocument();

    expect(screen.getByText('YOUR RECENT FLIGHT SEARCH')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Delhi Mumbai' })).toBeInTheDocument();
    expect(
      screen.getByText('Journey date: 26-12-2030 · 2 passengers · Business')
    ).toBeInTheDocument();

    expect(screen.getByText('YOUR RECENT BUS SEARCH')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Chandigarh Manali' })).toBeInTheDocument();
    expect(
      screen.getByText('Journey date: 27-12-2030 · Bus type: Sleeper')
    ).toBeInTheDocument();

    const searchAgainLinks = screen.getAllByRole('link', { name: /Search Again/i });
    expect(searchAgainLinks).toHaveLength(3);

    await user.click(searchAgainLinks[0]);
    expect(screen.getByTestId('home-current-path')).toHaveTextContent('/train');

    await user.click(searchAgainLinks[1]);
    expect(screen.getByTestId('home-current-path')).toHaveTextContent('/flight');

    await user.click(searchAgainLinks[2]);
    expect(screen.getByTestId('home-current-path')).toHaveTextContent('/bus');
  });

  it('updates TravelAssistant recommendation based on selected priority and navigates on click', async () => {
    const user = userEvent.setup();
    renderHome();

    expect(screen.queryByText('GoSphere Recommends')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Save Money/i }));
    expect(screen.getByText('GoSphere Recommends')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Bus' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Save Time/i }));
    expect(screen.getByRole('heading', { name: 'Flight' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Comfort/i }));
    expect(screen.getByRole('heading', { name: 'Flight or Premium Train' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Best Balance/i }));
    expect(screen.getByRole('heading', { name: 'Train' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Explore This Option/i }));
    expect(screen.getByTestId('home-current-path')).toHaveTextContent('/train');
  });

  it('scrolls smoothly to travel modes section when clicking Start Exploring', async () => {
    const user = userEvent.setup();
    const scrollMock = vi.fn();
    Element.prototype.scrollIntoView = scrollMock;

    renderHome();
    await user.click(screen.getByRole('button', { name: /Start Exploring/i }));

    expect(scrollMock).toHaveBeenCalledTimes(1);
    expect(scrollMock).toHaveBeenCalledWith({ behavior: 'smooth' });
  });
});
