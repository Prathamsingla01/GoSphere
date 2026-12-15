import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useParams } from "react-router-dom";
import { useSearchContext } from "../context/SearchContext.jsx";
import { useAppContext } from "../context/AppContext.jsx";
import { useSelector, useDispatch } from "react-redux";
import { saveTrip, removeTrip } from "../redux/travelSlice.js";
import BookingForm from "../components/BookingForm.jsx";
import { validateManualDate } from "../utils/dateUtils.js";
import { matchesPlaceQuery } from "../utils/searchUtils.js";
import { useModalAccessibility } from "../hooks/useModalAccessibility.js";
import { fetchBuses } from "../services/api.js";
import { Loader2, AlertCircle, RotateCcw, Bus as BusIcon } from "lucide-react";
import "../styles/Bus.css";

// Bus records are fetched asynchronously from JSON Server (/buses) via src/services/api.js

// ============================================
// HELPER METHODS
// ============================================

const calculateComfortScore = (factors) => {
  let score = 0;
  if (factors.sleeper) score += 30;
  if (factors.ac) score += 20;
  if (factors.wifi) score += 15;
  if (factors.charging) score += 15;
  score += factors.seatQuality * 2;
  return Math.min(score, 100);
};

const getComfortLevel = (score) => {
  if (score >= 85) return "⭐ Ultimate Luxury";
  if (score >= 70) return "🛋️ High Comfort";
  if (score >= 50) return "✅ Standard Travel";
  return "⚙️ Budget Seating";
};

// ============================================
// SUB-COMPONENTS
// ============================================

function BusHero() {
  return (
    <section className="bus-hero">
      <div className="hero-route-line" aria-hidden="true">
        <span className="route-dot start" />
        <span className="route-line" />
        <span className="route-dot end">🚌</span>
      </div>

      <h1 className="hero-title">Travel by Road. Connect with Ease.</h1>
      <p className="hero-subtitle">
        Find schedules, compare comforts and book luxury coach tickets.
      </p>
      <a href="#bus-search" className="hero-cta">
        Explore Buses 🚌
      </a>
    </section>
  );
}

function BusSearch({ onSearch }) {
  const { latestBusSearch, setLatestBusSearch } = useSearchContext();
  const [fromCity, setFromCity] = useState(latestBusSearch?.fromCity || "Chandigarh");
  const [toCity, setToCity] = useState(latestBusSearch?.toCity || "Delhi");
  const [date, setDate] = useState(latestBusSearch?.date || "");
  const [busType, setBusType] = useState(latestBusSearch?.busType || "All");
  const [error, setError] = useState("");

  const types = ["All", "Sleeper", "Seater", "AC", "Non-AC"];

  function handleSwap() {
    const temp = fromCity;
    setFromCity(toCity);
    setToCity(temp);
    setError("");
  }

  function handleSearchClick(e) {
    if (e && e.preventDefault) e.preventDefault();
    const cleanFrom = fromCity.trim();
    const cleanTo = toCity.trim();
    if (!cleanFrom || !cleanTo) {
      setError("Please enter both departure and destination cities.");
      return;
    }
    if (cleanFrom.toLowerCase() === cleanTo.toLowerCase()) {
      setError("Departure and destination cities must be different.");
      return;
    }

    const dateResult = validateManualDate(date);
    if (!dateResult.valid) {
      setError(dateResult.error);
      return;
    }

    setError("");
    const searchData = { fromCity: cleanFrom, toCity: cleanTo, date: dateResult.date, busType };
    setLatestBusSearch(searchData);
    onSearch(searchData);
  }

  return (
    <section id="bus-search" className="section search-section">
      <form className="search-panel glass-card" onSubmit={handleSearchClick} noValidate>
        <div className="search-row">
          <div className="field">
            <label htmlFor="bus-from">From</label>
            <input
              id="bus-from"
              type="text"
              placeholder="Chandigarh"
              value={fromCity}
              onChange={(e) => {
                setFromCity(e.target.value);
                setError("");
              }}
            />
          </div>

          <button
            type="button"
            className="swap-btn"
            onClick={handleSwap}
            title="Swap cities"
            aria-label="Swap cities"
          >
            ⇄
          </button>

          <div className="field">
            <label htmlFor="bus-to">To</label>
            <input
              id="bus-to"
              type="text"
              placeholder="Delhi"
              value={toCity}
              onChange={(e) => {
                setToCity(e.target.value);
                setError("");
              }}
            />
          </div>

          <div className="field">
            <label htmlFor="bus-date">Travel Date</label>
            <input
              id="bus-date"
              type="text"
              placeholder="DD-MM-YYYY"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setError("");
              }}
            />
          </div>
        </div>

        <div className="bus-type-row">
          <span className="bus-type-label">Bus Configuration</span>
          <div className="bus-type-options">
            {types.map((type) => (
              <button
                type="button"
                key={type}
                className={busType === type ? "bus-type-btn selected" : "bus-type-btn"}
                onClick={() => setBusType(type)}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p style={{ color: "#f87171", fontSize: "0.85rem", marginTop: "10px" }} role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="search-btn">
          Search Buses
        </button>
      </form>
    </section>
  );
}

function ComfortMeter({ factors }) {
  const score = calculateComfortScore(factors);
  const comfortLevel = getComfortLevel(score);

  return (
    <div className="comfort-meter">
      <div className="comfort-meter-header">
        <span>GoSphere Comfort Rating</span>
        <span className="comfort-score">{score}/100</span>
      </div>
      <div className="comfort-bar-track">
        <div className="comfort-bar-fill" style={{ width: `${score}%` }}></div>
      </div>
      <span className="comfort-label">{comfortLevel}</span>
    </div>
  );
}

function BusCard({ bus, onViewDetails, onSave, isSaved }) {
  return (
    <div className="bus-card glass-card">
      <div className="bus-card-top">
        <div>
          <h3 className="bus-operator">{bus.operator}</h3>
          <span className="bus-type-tag">{bus.type}</span>
        </div>
        <span className="bus-price">₹{bus.price}</span>
      </div>

      <div className="bus-route-row">
        <div className="route-point">
          <span className="time">{bus.departureTime}</span>
          <span className="city">{bus.from}</span>
        </div>
        <div className="route-visual">
          <span className="duration">{bus.durationLabel}</span>
          <div className="route-divider" />
        </div>
        <div className="route-point" style={{ textAlign: "right", alignItems: "flex-end" }}>
          <span className="time">{bus.arrivalTime}</span>
          <span className="city">{bus.to}</span>
        </div>
      </div>

      <div className="bus-amenities">
        {bus.amenities.map((item) => (
          <span key={item} className="amenity-pill">
            {item}
          </span>
        ))}
      </div>

      <div className="seats-available">🟢 {bus.seatsAvailable} Seats left</div>

      <ComfortMeter factors={bus.comfortFactors} />

      <div style={{ display: "flex", gap: "8px", marginTop: "16px" }}>
        <button
          type="button"
          className={`btn-save ${isSaved ? "is-saved" : ""}`}
          onClick={() => onSave(bus)}
          title={isSaved ? "Remove from Shortlist" : "Save to Shortlist"}
          style={{ flex: 1 }}
        >
          {isSaved ? "✓ Saved" : "★ Save"}
        </button>
        <button
          type="button"
          className="view-bus-btn"
          onClick={() => onViewDetails(bus)}
          style={{ flex: 2, marginTop: 0 }}
        >
          View & Book →
        </button>
      </div>
    </div>
  );
}

function BusResults({
  buses,
  activeSearch,
  selectedBusType,
  onViewDetails,
  onSave,
  onResetSearch,
  savedTrips,
}) {
  const [filterType, setFilterType] = useState("all");
  const [sortBy, setSortBy] = useState("best");

  const filterOptions = [
    { key: "all", label: "Show All" },
    { key: "sleeper", label: "Sleeper Only" },
    { key: "ac", label: "AC Coach Only" },
  ];

  const sortOptions = [
    { key: "best", label: "⭐ Best Comfort" },
    { key: "cheap", label: "💰 Low Price" },
    { key: "fast", label: "⚡ Fast Route" },
  ];

  const displayBuses = useMemo(() => {
    let list = [...buses];

    if (filterType === "sleeper") {
      list = list.filter((b) => b.comfortFactors.sleeper);
    } else if (filterType === "ac") {
      list = list.filter((b) => b.comfortFactors.ac);
    }

    if (sortBy === "cheap") {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === "fast") {
      list.sort((a, b) => a.durationHours - b.durationHours);
    } else {
      list.sort(
        (a, b) =>
          calculateComfortScore(b.comfortFactors) - calculateComfortScore(a.comfortFactors)
      );
    }

    return list;
  }, [buses, filterType, sortBy]);

  return (
    <section className="section results-section">
      {activeSearch && (
        <div className="bus-route-banner">
          <h2>
            Buses from {activeSearch.fromCity} to {activeSearch.toCity}
          </h2>
          <p>
            Journey date: {activeSearch.date} · Configuration: {selectedBusType}
          </p>
        </div>
      )}

      <div className="results-controls">
        <div>
          <span className="control-label">Filter Out</span>
          <div className="control-options">
            {filterOptions.map((opt) => (
              <button
                type="button"
                key={opt.key}
                className={filterType === opt.key ? "control-btn selected" : "control-btn"}
                onClick={() => setFilterType(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="control-label">Order By</span>
          <div className="control-options">
            {sortOptions.map((opt) => (
              <button
                type="button"
                key={opt.key}
                className={sortBy === opt.key ? "control-btn selected" : "control-btn"}
                onClick={() => setSortBy(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {displayBuses.length === 0 ? (
        <div className="no-results">
          <p>No buses found matching your criteria.</p>
          {(activeSearch || selectedBusType !== "All") && (
            <button
              type="button"
              className="bus-retry-btn"
              onClick={onResetSearch}
            >
              Show All Buses
            </button>
          )}
        </div>
      ) : (
        <div className="bus-grid">
          {displayBuses.map((bus) => {
            const isSaved = savedTrips.some((item) => item.id === `bus-${bus.id}`);
            return (
              <BusCard
                key={bus.id}
                bus={bus}
                onViewDetails={onViewDetails}
                onSave={onSave}
                isSaved={isSaved}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

function BusDetails({ bus, onClose, onBook }) {
  const closeButtonRef = useRef(null);
  useModalAccessibility(Boolean(bus), onClose, closeButtonRef);

  if (!bus) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content glass-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bus-details-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeButtonRef}
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close modal"
        >
          ✕
        </button>

        <h3 id="bus-details-title" className="modal-title">{bus.operator}</h3>
        <span className="bus-type-tag">{bus.type}</span>

        <div className="modal-route">
          <h4 style={{ fontSize: "0.8rem", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 12 }}>
            Boarding & Dropping Points
          </h4>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {bus.route.map((stop, idx) => (
              <div key={stop} className="route-stop">
                <div>
                  <span className="stop-marker">📍</span>
                  <span className="stop-name">{stop}</span>
                </div>
                {idx < bus.route.length - 1 && <span className="stop-arrow">↓</span>}
              </div>
            ))}
          </div>
        </div>

        <div className="modal-info-grid">
          <div className="info-block">
            <span className="info-label">Departure</span>
            <span className="info-value">{bus.departureTime}</span>
          </div>
          <div className="info-block">
            <span className="info-label">Arrival</span>
            <span className="info-value">{bus.arrivalTime}</span>
          </div>
          <div className="info-block">
            <span className="info-label">Duration</span>
            <span className="info-value">{bus.durationLabel}</span>
          </div>
          <div className="info-block">
            <span className="info-label">Fare</span>
            <span className="info-value" style={{ color: "var(--orange)" }}>₹{bus.price}</span>
          </div>
        </div>

        <h4 style={{ fontSize: "0.8rem", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 8 }}>
          Amenities
        </h4>
        <div className="modal-amenities">
          {bus.amenities.map((item) => (
            <span key={item} className="amenity-pill" style={{ color: "var(--text-light)" }}>
              {item}
            </span>
          ))}
        </div>

        <button
          type="button"
          className="search-btn"
          onClick={() => {
            onClose();
            onBook(bus);
          }}
        >
          Book Seats Now →
        </button>
      </div>
    </div>
  );
}

function BusBenefits() {
  const benefits = [
    {
      icon: "🛣️",
      title: "Flexible Routes",
      desc: "Connect directly to local bus stands and terminal hubs.",
    },
    {
      icon: "💺",
      title: "Full Recliners",
      desc: "Opt for sleeper or semi-sleeper layouts for comfortable long trips.",
    },
    {
      icon: "🍵",
      title: "Pit Stops included",
      desc: "Stop for refreshments at trusted local diners.",
    },
  ];

  return (
    <section className="section benefits-section">
      <h2 className="section-heading">Road Travel Redefined</h2>
      <p className="section-subheading">Choose GoSphere for reliable intercity coach journeys.</p>

      <div className="benefits-grid">
        {benefits.map((b) => (
          <div className="benefit-card glass-card" key={b.title}>
            <span className="benefit-icon">{b.icon}</span>
            <h3 className="benefit-title">{b.title}</h3>
            <p className="benefit-desc">{b.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ============================================
// MAIN PAGE EXPORT
// ============================================

export default function Bus() {
  const { id: routeBusId } = useParams();
  const [buses, setBuses] = useState([]);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [selectedBus, setSelectedBus] = useState(null);
  const [dismissedRouteId, setDismissedRouteId] = useState(null);
  const [activeSearch, setActiveSearch] = useState(null);
  const [selectedBusType, setSelectedBusType] = useState("All");
  const [bookingTrip, setBookingTrip] = useState(null);

  // Redux Toolkit hooks
  const dispatch = useDispatch();
  const savedTrips = useSelector((state) => state.travel.savedTrips);

  // Shared search context — stores the latest bus search
  const { latestBusSearch, setLatestBusSearch } = useSearchContext();
  const { recordSearch, recordSeenTicket } = useAppContext();

  // Fetch buses from JSON Server API on mount and when Retry is triggered
  useEffect(() => {
    const controller = new AbortController();

    async function loadBuses() {
      try {
        const data = await fetchBuses(controller.signal);

        if (!Array.isArray(data)) {
          throw new Error("Unexpected response format from buses API.");
        }

        setBuses(data);
        setStatus(data.length === 0 ? "empty" : "success");
      } catch (err) {
        if (err.name === "AbortError") {
          return;
        }
        setBuses([]);
        setErrorMessage(
          err.message || "Unable to fetch bus schedules from the server."
        );
        setStatus("error");
      }
    }

    loadBuses();

    return () => {
      controller.abort();
    };
  }, [retryCount]);

  const busesToShow = useMemo(() => {
    let list = buses;

    if (selectedBusType !== "All") {
      list = list.filter((bus) => bus.type === selectedBusType);
    }

    if (activeSearch) {
      list = list.filter(
        (bus) =>
          matchesPlaceQuery(bus.from, activeSearch.fromCity) &&
          matchesPlaceQuery(bus.to, activeSearch.toCity)
      );
    }

    return list;
  }, [buses, selectedBusType, activeSearch]);

  const routeSelectedBus =
    routeBusId && dismissedRouteId !== routeBusId
      ? buses.find((bus) => String(bus.id) === String(routeBusId)) || null
      : null;

  const activeModalBus = selectedBus || routeSelectedBus;

  const handleCloseDetails = useCallback(() => {
    setSelectedBus(null);
    if (routeBusId) {
      setDismissedRouteId(routeBusId);
    }
  }, [routeBusId]);

  const handleRetry = () => {
    setStatus("loading");
    setErrorMessage("");
    setRetryCount((prev) => prev + 1);
  };

  const handleSearch = (searchValues) => {
    setLatestBusSearch(searchValues);
    setActiveSearch(searchValues);
    setSelectedBusType(searchValues.busType);
    recordSearch({
      mode: "Bus",
      from: searchValues.fromCity || "Chandigarh",
      to: searchValues.toCity || "Delhi",
      date: searchValues.date,
      busType: searchValues.busType,
    });
    const matched = buses.find(
      (bus) =>
        matchesPlaceQuery(bus.from, searchValues.fromCity) &&
        matchesPlaceQuery(bus.to, searchValues.toCity) &&
        (searchValues.busType === "All" || bus.type === searchValues.busType)
    );
    if (matched) {
      recordSeenTicket({ ...matched, mode: "Bus", travelDate: searchValues.date });
    } else if (buses.length > 0) {
      recordSeenTicket({ ...buses[0], mode: "Bus", travelDate: searchValues.date });
    }
  };

  // Toggle saving bus journey in Redux store
  const handleSave = (bus) => {
    const tripId = `bus-${bus.id}`;
    const alreadySaved = savedTrips.some((t) => t.id === tripId);
    if (alreadySaved) {
      dispatch(removeTrip(tripId));
    } else {
      dispatch(
        saveTrip({
          id: tripId,
          name: `${bus.operator} (${bus.type})`,
          mode: "Bus",
          from: bus.from,
          to: bus.to,
          price: bus.price,
          icon: "🚌",
          travelDate: activeSearch?.date || latestBusSearch?.date || "",
        })
      );
    }
  };

  const handleBook = (bus) => {
    const travelDate = activeSearch?.date || latestBusSearch?.date || "";
    recordSeenTicket({ ...bus, mode: "Bus", travelDate });
    setBookingTrip({
      name: `${bus.operator} (${bus.type})`,
      mode: "Bus",
      from: bus.from,
      to: bus.to,
      price: bus.price,
      depTime: bus.departureTime,
      arrTime: bus.arrivalTime,
      classes: ["Standard Seater", "AC Sleeper"],
      travelDate,
    });
  };

  return (
    <div className="bus-page">
      <BusHero />
      <BusSearch onSearch={handleSearch} />

      {status === "loading" && (
        <section className="section results-section" aria-busy="true" aria-live="polite">
          <div className="bus-state-card glass-card">
            <Loader2 size={28} className="bus-spinner" />
            <h3>Loading Bus Schedules...</h3>
            <p>Fetching coach routes and comfort ratings from GoSphere Road API.</p>
          </div>
          <div className="bus-grid">
            {[1, 2, 3].map((item) => (
              <div key={item} className="bus-skeleton-card glass-card" aria-hidden="true">
                <div className="bus-skeleton-line bus-skeleton-title" />
                <div className="bus-skeleton-line bus-skeleton-route" />
                <div className="bus-skeleton-line bus-skeleton-meta" />
              </div>
            ))}
          </div>
        </section>
      )}

      {status === "error" && (
        <section className="section results-section" role="alert">
          <div className="bus-state-card bus-state-error glass-card">
            <AlertCircle size={32} className="bus-error-icon" />
            <h3>Unable to Load Bus Schedules</h3>
            <p>{errorMessage}</p>
            <p className="bus-state-hint">
              Please verify that JSON Server is running on http://localhost:3001.
            </p>
            <button
              type="button"
              className="bus-retry-btn"
              onClick={handleRetry}
            >
              <RotateCcw size={16} /> Retry
            </button>
          </div>
        </section>
      )}

      {status === "empty" && (
        <section className="section results-section">
          <div className="bus-state-card glass-card">
            <BusIcon size={32} className="bus-empty-icon" />
            <h3>No Bus Records Available</h3>
            <p>There are currently no bus schedules returned for this route.</p>
          </div>
        </section>
      )}

      {status === "success" && (
        <BusResults
          buses={busesToShow}
          activeSearch={activeSearch}
          selectedBusType={selectedBusType}
          onViewDetails={setSelectedBus}
          onSave={handleSave}
          onResetSearch={() => {
            setActiveSearch(null);
            setSelectedBusType("All");
          }}
          savedTrips={savedTrips}
        />
      )}

      <BusBenefits />

      {activeModalBus && (
        <BusDetails
          bus={activeModalBus}
          onClose={handleCloseDetails}
          onBook={handleBook}
        />
      )}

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