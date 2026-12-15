import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useSearchContext } from '../context/SearchContext.jsx';
import { useAppContext } from '../context/AppContext.jsx';
import { useSelector, useDispatch } from 'react-redux';
import { saveTrip, removeTrip } from '../redux/travelSlice.js';
import BookingForm from '../components/BookingForm.jsx';
import { validateManualDate } from '../utils/dateUtils.js';
import { matchesPlaceQuery } from '../utils/searchUtils.js';
import { useModalAccessibility } from '../hooks/useModalAccessibility.js';
import { fetchFlights } from '../services/api.js';
import { Loader2, AlertCircle, RotateCcw, Plane } from 'lucide-react';
import '../styles/Flight.css';

// Flight records are fetched asynchronously from JSON Server (/flights) via src/services/api.js

// ============================================
// HELPER PARTS
// ============================================

function PassengerSelector({ adults, onIncrement, onDecrement }) {
  return (
    <div className="passenger-selector">
      <button
        type="button"
        className="passenger-btn"
        onClick={onDecrement}
        disabled={adults <= 1}
        aria-label="Decrease passenger count"
      >
        −
      </button>
      <span className="passenger-count">{adults}</span>
      <button
        type="button"
        className="passenger-btn"
        onClick={onIncrement}
        disabled={adults >= 6}
        aria-label="Increase passenger count"
      >
        +
      </button>
    </div>
  );
}

function FlightHero() {
  return (
    <section className="flight-hero">
      <div className="cloud-field" aria-hidden="true">
        <div className="cloud-blob one"></div>
        <div className="cloud-blob two"></div>
        <div className="cloud-blob three"></div>
      </div>

      <div className="container flight-hero-inner">
        <span className="section-eyebrow">GoSphere · Flights</span>
        <h1 className="flight-hero-title">The World Is Closer Than You Think.</h1>
        <p className="flight-hero-subtitle">
          Explore faster journeys and discover the best way to reach your
          destination.
        </p>
        <a href="#flight-search" className="btn btn-primary flight-hero-cta">
          Explore Flights ✈️
        </a>
      </div>

      <div className="flight-path" aria-hidden="true">
        <svg className="flight-path-line" viewBox="0 0 1000 120" preserveAspectRatio="none">
          <path
            d="M 0 100 Q 500 -40 1000 100"
            fill="none"
            stroke="url(#route-gradient)"
            strokeWidth="2"
            strokeDasharray="10 12"
          />
          <defs>
            <linearGradient id="route-gradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--sky-purple-soft)" />
              <stop offset="100%" stopColor="var(--sky-blue-soft)" />
            </linearGradient>
          </defs>
        </svg>
        <div className="flight-path-plane">✈️</div>
      </div>
    </section>
  );
}

function FlightSearch({ onSearch }) {
  const { latestFlightSearch, setLatestFlightSearch } = useSearchContext();
  const [fromCity, setFromCity] = useState(latestFlightSearch?.fromCity || 'Delhi (DEL)');
  const [toCity, setToCity] = useState(latestFlightSearch?.toCity || 'Mumbai (BOM)');
  const [date, setDate] = useState(latestFlightSearch?.date || '');
  const [adults, setAdults] = useState(latestFlightSearch?.adults || 1);
  const [travelClass, setTravelClass] = useState(latestFlightSearch?.travelClass || 'Economy');
  const [error, setError] = useState('');

  function handleSwap() {
    const temp = fromCity;
    setFromCity(toCity);
    setToCity(temp);
    setError('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    const cleanFrom = fromCity.trim();
    const cleanTo = toCity.trim();
    if (!cleanFrom || !cleanTo) {
      setError('Please enter both departure and destination cities.');
      return;
    }
    if (cleanFrom.toLowerCase() === cleanTo.toLowerCase()) {
      setError('Departure and destination cities must be different.');
      return;
    }

    const dateResult = validateManualDate(date);
    if (!dateResult.valid) {
      setError(dateResult.error);
      return;
    }

    setError('');
    const searchDetails = {
      fromCity: cleanFrom,
      toCity: cleanTo,
      date: dateResult.date,
      adults,
      travelClass,
    };
    setLatestFlightSearch(searchDetails);
    onSearch(searchDetails);
  }

  return (
    <section id="flight-search" className="flight-search-section">
      <div className="container">
        <form className="flight-search-card glass-card" onSubmit={handleSubmit} noValidate>
          <div className="search-row">
            <div className="search-field">
              <label htmlFor="flight-from">From</label>
              <input
                id="flight-from"
                type="text"
                value={fromCity}
                onChange={(e) => {
                  setFromCity(e.target.value);
                  setError('');
                }}
                placeholder="Delhi (DEL)"
              />
            </div>

            <button
              type="button"
              className="swap-btn"
              onClick={handleSwap}
              aria-label="Swap cities"
            >
              ⇄
            </button>

            <div className="search-field">
              <label htmlFor="flight-to">To</label>
              <input
                id="flight-to"
                type="text"
                value={toCity}
                onChange={(e) => {
                  setToCity(e.target.value);
                  setError('');
                }}
                placeholder="Mumbai (BOM)"
              />
            </div>
          </div>

          <div className="search-row search-row-secondary">
            <div className="search-field">
              <label htmlFor="flight-date">Departure Date</label>
              <input
                id="flight-date"
                type="text"
                placeholder="DD-MM-YYYY"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setError('');
                }}
              />
            </div>

            <div className="search-field">
              <label>Passengers</label>
              <PassengerSelector
                adults={adults}
                onIncrement={() => setAdults((a) => Math.min(a + 1, 6))}
                onDecrement={() => setAdults((a) => Math.max(a - 1, 1))}
              />
            </div>

            <div className="search-field">
              <label>Travel Class</label>
              <div className="class-toggle">
                <button
                  type="button"
                  className={travelClass === 'Economy' ? 'btn btn-outline active' : 'btn btn-outline'}
                  onClick={() => setTravelClass('Economy')}
                >
                  Economy
                </button>
                <button
                  type="button"
                  className={travelClass === 'Business' ? 'btn btn-outline active' : 'btn btn-outline'}
                  onClick={() => setTravelClass('Business')}
                >
                  Business
                </button>
              </div>
            </div>
          </div>

          {error && (
            <p style={{ color: '#f87171', fontSize: '0.85rem', marginTop: '10px' }} role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn-primary search-submit">
            Search Flights
          </button>
        </form>
      </div>
    </section>
  );
}

function FlightCard({ flight, badges, onViewDetails, onSave, isSaved }) {
  const stopsLabel = flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}`;

  return (
    <div className="flight-card glass-card">
      {badges.length > 0 && (
        <div className="flight-card-badges">
          {badges.map((badge) => (
            <span key={badge} className="badge">
              {badge}
            </span>
          ))}
        </div>
      )}

      <div className="flight-card-top">
        <div className="flight-card-airline">
          <div className="airline-icon">✈️</div>
          <div>
            <div className="airline-name">{flight.airline}</div>
            <div className="airline-number">{flight.flightNumber}</div>
          </div>
        </div>
        <div className="flight-card-class">{flight.travelClass}</div>
      </div>

      <div className="flight-card-route">
        <div className="route-point">
          <div className="route-time">{flight.departureTime}</div>
          <div className="route-city">{flight.fromCode}</div>
        </div>

        <div className="route-middle">
          <div className="route-duration">⏱ {flight.duration}</div>
          <div className="route-track">
            <span className="route-dot"></span>
            <span className="route-dash"></span>
            <span className="route-plane">✈️</span>
            <span className="route-dash"></span>
            <span className="route-dot"></span>
          </div>
          <div className="route-stops">{stopsLabel}</div>
        </div>

        <div className="route-point">
          <div className="route-time">{flight.arrivalTime}</div>
          <div className="route-city">{flight.toCode}</div>
        </div>
      </div>

      <div className="flight-card-bottom">
        <div className="flight-price">💰 ₹{flight.price.toLocaleString('en-IN')}</div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            className={`btn-save ${isSaved ? 'is-saved' : ''}`}
            onClick={() => onSave(flight)}
            title={isSaved ? 'Remove from Shortlist' : 'Save to Shortlist'}
          >
            {isSaved ? '✓ Saved' : '★ Save'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onViewDetails(flight)}
          >
            View Flight →
          </button>
        </div>
      </div>
    </div>
  );
}

function FlightDetails({ flight, onClose, onBook }) {
  const closeButtonRef = useRef(null);
  useModalAccessibility(Boolean(flight), onClose, closeButtonRef);

  const stopsLabel = flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}`;

  return (
    <div className="details-overlay" onClick={onClose}>
      <div
        className="details-modal glass-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="flight-details-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeButtonRef}
          type="button"
          className="details-close"
          onClick={onClose}
          aria-label="Close"
        >
          ✕
        </button>

        <div className="details-header">
          <div className="airline-icon">✈️</div>
          <div>
            <div id="flight-details-title" className="airline-name">{flight.airline}</div>
            <div className="airline-number">{flight.flightNumber}</div>
          </div>
        </div>

        <div className="vertical-route">
          <div className="vertical-point">
            <div className="vertical-icon">🛫</div>
            <div>
              <div className="vertical-code">{flight.fromCode}</div>
              <div className="vertical-city">{flight.from}</div>
              <div className="vertical-time">{flight.departureTime}</div>
            </div>
          </div>

          <div className="vertical-connector">
            <span className="vertical-line"></span>
            <span className="vertical-duration">⏱ {flight.duration}</span>
            <span className="vertical-line"></span>
          </div>

          <div className="vertical-point">
            <div className="vertical-icon">🛬</div>
            <div>
              <div className="vertical-code">{flight.toCode}</div>
              <div className="vertical-city">{flight.to}</div>
              <div className="vertical-time">{flight.arrivalTime}</div>
            </div>
          </div>
        </div>

        <div className="details-grid">
          <div>
            <div className="details-label">Airline</div>
            <div className="details-value">{flight.airline}</div>
          </div>
          <div>
            <div className="details-label">Flight No.</div>
            <div className="details-value">{flight.flightNumber}</div>
          </div>
          <div>
            <div className="details-label">Stops</div>
            <div className="details-value">{stopsLabel}</div>
          </div>
          <div>
            <div className="details-label">Class</div>
            <div className="details-value">{flight.travelClass}</div>
          </div>
        </div>

        <div className="details-amenities">
          <div className="details-label">Amenities</div>
          <div className="amenities-list">
            {flight.amenities.map((item) => (
              <span key={item} className="amenity-chip">
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="details-footer">
          <div className="flight-price">💰 ₹{flight.price.toLocaleString('en-IN')}</div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onClose();
              onBook(flight);
            }}
          >
            Book This Flight →
          </button>
        </div>
      </div>
    </div>
  );
}

function FlightBenefits() {
  const benefits = [
    {
      icon: '⚡',
      title: 'Save Time',
      description: 'Reach distant destinations faster.',
    },
    {
      icon: '🌍',
      title: 'Go Further',
      description: 'Connect cities and countries.',
    },
    {
      icon: '⭐',
      title: 'Travel Comfortably',
      description: 'Choose an experience that fits your journey.',
    },
  ];

  return (
    <section className="flight-benefits-section">
      <div className="container">
        <div className="benefits-heading">
          <span className="section-eyebrow">The GoSphere Difference</span>
          <h2 className="section-title">Designed for Every Journey</h2>
        </div>

        <div className="benefits-grid">
          {benefits.map((benefit) => (
            <div className="benefit-card glass-card" key={benefit.title}>
              <div className="benefit-icon">{benefit.icon}</div>
              <h3>{benefit.title}</h3>
              <p>{benefit.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FlightResults({
  flights,
  allFlights,
  routeFlightId,
  hasActiveSearch,
  tripInfo,
  onSave,
  onBook,
  onResetSearch,
  savedTrips,
}) {
  const [sortBy, setSortBy] = useState('default');
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [dismissedRouteId, setDismissedRouteId] = useState(null);

  const badgeLeaders = useMemo(() => {
    if (!flights || flights.length === 0) return null;
    const cheapestFlight = flights.reduce((a, b) => (b.price < a.price ? b : a));
    const fastestFlight = flights.reduce((a, b) => (b.durationMins < a.durationMins ? b : a));
    const bestValueFlight = flights.reduce((a, b) =>
      b.price / b.durationMins < a.price / a.durationMins ? b : a
    );
    return { cheapestFlight, fastestFlight, bestValueFlight };
  }, [flights]);

  const sortedFlights = useMemo(() => {
    if (!flights || flights.length === 0) return [];
    return [...flights].sort((a, b) => {
      if (sortBy === 'cheapest') return a.price - b.price;
      if (sortBy === 'fastest') return a.durationMins - b.durationMins;
      if (sortBy === 'value') return a.price / a.durationMins - b.price / b.durationMins;
      return 0;
    });
  }, [flights, sortBy]);

  const routeSelectedFlight =
    routeFlightId && dismissedRouteId !== routeFlightId
      ? (allFlights || flights).find((f) => String(f.id) === String(routeFlightId)) || null
      : null;

  const activeModalFlight = selectedFlight || routeSelectedFlight;

  const handleCloseDetails = useCallback(() => {
    setSelectedFlight(null);
    if (routeFlightId) {
      setDismissedRouteId(routeFlightId);
    }
  }, [routeFlightId]);

  function getBadges(flight) {
    if (!badgeLeaders) return [];
    const badges = [];
    if (flight.id === badgeLeaders.fastestFlight.id) badges.push('⚡ Fastest Flight');
    if (flight.id === badgeLeaders.cheapestFlight.id) badges.push('💰 Best Price');
    if (flight.id === badgeLeaders.bestValueFlight.id) badges.push('⭐ Best Value');
    if (flight.departureHour >= 5 && flight.departureHour < 11) badges.push('🌅 Morning Choice');
    return badges;
  }

  return (
    <section className="flight-results-section">
      <div className="container">
        <div className="results-header">
          <div>
            <h2 className="section-title">
              Flights from {tripInfo.fromCity} to {tripInfo.toCity}
            </h2>
            <p>
              {tripInfo.date || 'Any date'} · {tripInfo.adults} passenger
              {tripInfo.adults > 1 ? 's' : ''} · {tripInfo.travelClass}
            </p>
          </div>

          <div className="sort-buttons">
            <button
              type="button"
              className={sortBy === 'cheapest' ? 'btn btn-outline active' : 'btn btn-outline'}
              onClick={() => setSortBy('cheapest')}
            >
              💰 Cheapest
            </button>
            <button
              type="button"
              className={sortBy === 'fastest' ? 'btn btn-outline active' : 'btn btn-outline'}
              onClick={() => setSortBy('fastest')}
            >
              ⚡ Fastest
            </button>
            <button
              type="button"
              className={sortBy === 'value' ? 'btn btn-outline active' : 'btn btn-outline'}
              onClick={() => setSortBy('value')}
            >
              ⭐ Best Value
            </button>
          </div>
        </div>

        {sortedFlights.length === 0 ? (
          <div className="flight-state-card glass-card">
            <Plane size={32} className="flight-empty-icon" />
            <h3>No Matching Flights Found</h3>
            <p>
              No sample {tripInfo.travelClass} flights matched {tripInfo.fromCity} to {tripInfo.toCity}.
            </p>
            {hasActiveSearch && (
              <button
                type="button"
                className="btn btn-primary flight-retry-btn"
                onClick={onResetSearch}
              >
                Show All Flights
              </button>
            )}
          </div>
        ) : (
          <div className="flight-results-grid">
            {sortedFlights.map((flight) => {
              const isSaved = savedTrips.some((item) => item.id === `flight-${flight.id}`);
              return (
                <FlightCard
                  key={flight.id}
                  flight={flight}
                  badges={getBadges(flight)}
                  onViewDetails={setSelectedFlight}
                  onSave={onSave}
                  isSaved={isSaved}
                />
              );
            })}
          </div>
        )}
      </div>

      {activeModalFlight && (
        <FlightDetails
          flight={activeModalFlight}
          onClose={handleCloseDetails}
          onBook={onBook}
        />
      )}
    </section>
  );
}

// ============================================
// MAIN PAGE EXPORT
// ============================================

export default function Flight() {
  const { id: routeFlightId } = useParams();
  const [flights, setFlights] = useState([]);
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [activeSearch, setActiveSearch] = useState(null);
  const [bookingTrip, setBookingTrip] = useState(null);

  // Redux Toolkit hooks
  const dispatch = useDispatch();
  const savedTrips = useSelector((state) => state.travel.savedTrips);

  // Shared search context — stores the latest flight search
  const { latestFlightSearch, setLatestFlightSearch } = useSearchContext();
  const { recordSearch, recordSeenTicket } = useAppContext();

  // Fetch flights from JSON Server API on mount and when Retry is triggered
  useEffect(() => {
    const controller = new AbortController();

    async function loadFlights() {
      try {
        const data = await fetchFlights(controller.signal);

        if (!Array.isArray(data)) {
          throw new Error('Unexpected response format from flights API.');
        }

        setFlights(data);
        setStatus(data.length === 0 ? 'empty' : 'success');
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }
        setFlights([]);
        setErrorMessage(
          err.message || 'Unable to fetch flight schedules from the server.'
        );
        setStatus('error');
      }
    }

    loadFlights();

    return () => {
      controller.abort();
    };
  }, [retryCount]);

  const filteredFlights = useMemo(() => {
    if (!activeSearch) return flights;

    return flights.filter((flight) => {
      const routeMatches =
        matchesPlaceQuery(flight.from, activeSearch.fromCity, flight.fromCode) &&
        matchesPlaceQuery(flight.to, activeSearch.toCity, flight.toCode);
      const classMatches =
        !activeSearch.travelClass ||
        flight.travelClass.toLowerCase() === activeSearch.travelClass.toLowerCase();
      return routeMatches && classMatches;
    });
  }, [flights, activeSearch]);

  function handleRetry() {
    setStatus('loading');
    setErrorMessage('');
    setRetryCount((prev) => prev + 1);
  }

  function handleSearch(searchDetails) {
    setLatestFlightSearch(searchDetails);
    setActiveSearch(searchDetails);
    recordSearch({
      mode: 'Flight',
      from: searchDetails.fromCity || 'Delhi',
      to: searchDetails.toCity || 'Mumbai',
      date: searchDetails.date,
      travelClass: searchDetails.travelClass,
    });
    const matched = flights.find(
      (flight) =>
        matchesPlaceQuery(flight.from, searchDetails.fromCity, flight.fromCode) &&
        matchesPlaceQuery(flight.to, searchDetails.toCity, flight.toCode) &&
        flight.travelClass.toLowerCase() === searchDetails.travelClass.toLowerCase()
    );
    if (matched) {
      recordSeenTicket({ ...matched, mode: 'Flight', travelDate: searchDetails.date });
    } else if (flights.length > 0) {
      recordSeenTicket({ ...flights[0], mode: 'Flight', travelDate: searchDetails.date });
    }
  }

  // Toggle saving flight in Redux store
  function handleSave(flight) {
    const tripId = `flight-${flight.id}`;
    const alreadySaved = savedTrips.some((t) => t.id === tripId);
    if (alreadySaved) {
      dispatch(removeTrip(tripId));
    } else {
      dispatch(
        saveTrip({
          id: tripId,
          name: `${flight.airline} (${flight.flightNumber})`,
          mode: 'Flight',
          from: flight.from,
          to: flight.to,
          price: flight.price,
          icon: '✈️',
          travelDate: activeSearch?.date || latestFlightSearch?.date || '',
        })
      );
    }
  }

  function handleBook(flight) {
    const travelDate = activeSearch?.date || latestFlightSearch?.date || '';
    recordSeenTicket({ ...flight, mode: 'Flight', travelDate });
    setBookingTrip({
      name: `${flight.airline} (${flight.flightNumber})`,
      mode: 'Flight',
      from: flight.from,
      to: flight.to,
      price: flight.price,
      depTime: flight.departureTime,
      arrTime: flight.arrivalTime,
      classes: ['Economy', 'Premium Economy', 'Business'],
      travelDate,
    });
  }

  const activeTripInfo = activeSearch || latestFlightSearch || {
    fromCity: 'Delhi (DEL)',
    toCity: 'Mumbai (BOM)',
    date: '',
    adults: 1,
    travelClass: 'Economy',
  };

  return (
    <div className="flight-page">
      <FlightHero />
      <FlightSearch onSearch={handleSearch} />

      {status === 'loading' && (
        <section className="flight-results-section" aria-busy="true" aria-live="polite">
          <div className="container">
            <div className="flight-state-card glass-card">
              <Loader2 size={28} className="flight-spinner" />
              <h3>Loading Flight Schedules...</h3>
              <p>Fetching available routes and fares from GoSphere Sky API.</p>
            </div>
            <div className="flight-results-grid">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="flight-skeleton-card glass-card" aria-hidden="true">
                  <div className="flight-skeleton-line flight-skeleton-title" />
                  <div className="flight-skeleton-line flight-skeleton-route" />
                  <div className="flight-skeleton-line flight-skeleton-meta" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {status === 'error' && (
        <section className="flight-results-section" role="alert">
          <div className="container">
            <div className="flight-state-card flight-state-error glass-card">
              <AlertCircle size={32} className="flight-error-icon" />
              <h3>Unable to Load Flight Schedules</h3>
              <p>{errorMessage}</p>
              <p className="flight-state-hint">
                Please verify that JSON Server is running on http://localhost:3001.
              </p>
              <button
                type="button"
                className="btn btn-primary flight-retry-btn"
                onClick={handleRetry}
              >
                <RotateCcw size={16} /> Retry
              </button>
            </div>
          </div>
        </section>
      )}

      {status === 'empty' && (
        <section className="flight-results-section">
          <div className="container">
            <div className="flight-state-card glass-card">
              <Plane size={32} className="flight-empty-icon" />
              <h3>No Flight Records Available</h3>
              <p>There are currently no flight schedules returned for this route.</p>
            </div>
          </div>
        </section>
      )}

      {status === 'success' && (
        <FlightResults
          flights={filteredFlights}
          allFlights={flights}
          routeFlightId={routeFlightId}
          hasActiveSearch={Boolean(activeSearch)}
          tripInfo={activeTripInfo}
          onSave={handleSave}
          onBook={handleBook}
          onResetSearch={() => setActiveSearch(null)}
          savedTrips={savedTrips}
        />
      )}

      <FlightBenefits />

      {/* Controlled booking form modal */}
      <BookingForm
        key={bookingTrip ? `${bookingTrip.mode}-${bookingTrip.name}-${bookingTrip.price}` : 'booking-modal'}
        trip={bookingTrip}
        isOpen={Boolean(bookingTrip)}
        onClose={() => setBookingTrip(null)}
      />
    </div>
  );
}