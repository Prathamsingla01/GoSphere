import { useState, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { useSearchContext } from "../context/SearchContext.jsx";
import { useAppContext } from "../context/AppContext.jsx";
import { useSelector, useDispatch } from "react-redux";
import { saveTrip, removeTrip } from "../redux/travelSlice.js";
import BookingForm from "../components/BookingForm.jsx";
import { validateManualDate } from "../utils/dateUtils.js";
import { matchesPlaceQuery } from "../utils/searchUtils.js";
import { fetchTrains } from "../services/api.js";
import {
    Train as TrainIcon,
    MapPin,
    Calendar,
    ArrowLeftRight,
    Search,
    Wallet,
    Smile,
    Leaf,
    Clock,
    Star,
    AlertCircle,
    RotateCcw,
    Loader2,
} from "lucide-react";
import "../styles/Train.css";

// Train records are fetched asynchronously from JSON Server (/trains) via src/services/api.js


// ============================================
// COMPONENT PARTS
// ============================================

function TrainHero() {
    return (
        <section className="hero">
            <div className="hero-rail-art" aria-hidden="true">
                <div className="rail-track" />
                <div className="rail-track rail-track-2" />
                <span className="station-dot dot-1" />
                <span className="station-dot dot-2" />
                <span className="station-dot dot-3" />
                <span className="station-dot dot-4" />
                <div className="moving-train">
                    <TrainIcon size={22} />
                </div>
            </div>

            <div className="hero-content">
                <span className="eyebrow">
                    <TrainIcon size={14} style={{ display: 'inline', marginRight: 4, transform: 'translateY(1px)' }} /> GOSPHERE &middot; TRAIN TRAVEL
                </span>
                <h1>Your Journey Begins on the Right Track.</h1>
                <p>
                    Explore train journeys, compare travel options and find the route
                    that fits you best.
                </p>
            </div>
        </section>
    );
}

// ============================================
// HELPER FUNCTIONS
// ============================================
function sortTrains(list, sortBy) {
    const copy = [...list];
    if (sortBy === "fastest") {
        copy.sort((a, b) => a.durationMinutes - b.durationMinutes);
    } else if (sortBy === "cheapest") {
        copy.sort((a, b) => a.price - b.price);
    } else {
        copy.sort((a, b) => b.score.overall - a.score.overall);
    }
    return copy;
}

function TrainSearch({ onSearch }) {
    const { latestSearch, setLatestSearch } = useSearchContext();
    const [from, setFrom] = useState(latestSearch?.from || "Delhi");
    const [to, setTo] = useState(latestSearch?.to || "Chandigarh");
    const [date, setDate] = useState(latestSearch?.date || "");
    const [error, setError] = useState("");

    function handleSwap() {
        const temp = from;
        setFrom(to);
        setTo(temp);
        setError("");
    }

    function handleSubmit(e) {
        e.preventDefault();
        const cleanFrom = from.trim();
        const cleanTo = to.trim();

        if (!cleanFrom || !cleanTo) {
            setError("Please enter both departure and destination stations.");
            return;
        }
        if (cleanFrom.toLowerCase() === cleanTo.toLowerCase()) {
            setError("Departure and destination stations must be different.");
            return;
        }

        const dateResult = validateManualDate(date);
        if (!dateResult.valid) {
            setError(dateResult.error);
            return;
        }

        setError("");
        const searchData = { from: cleanFrom, to: cleanTo, date: dateResult.date };
        setLatestSearch(searchData);
        onSearch(searchData);
    }

    return (
        <section className="search-section">
            <form className="search-card" onSubmit={handleSubmit} noValidate>
                <div className="ticket-strip">
                    <span>BOARDING PASS</span>
                    <span>GOSPHERE RAIL</span>
                </div>

                <div className="search-body">
                    <div className="search-fields">
                        <div className="field">
                            <label htmlFor="train-from">From</label>
                            <div className="field-input">
                                <MapPin size={16} />
                                <input
                                    id="train-from"
                                    type="text"
                                    placeholder="Delhi"
                                    value={from}
                                    onChange={(e) => {
                                        setFrom(e.target.value);
                                        setError("");
                                    }}
                                />
                            </div>
                        </div>

                        <button
                            type="button"
                            className="swap-btn train-swap-btn"
                            onClick={handleSwap}
                            title="Swap stations"
                            aria-label="Swap stations"
                        >
                            <ArrowLeftRight size={18} color="#ffffff" />
                        </button>

                        <div className="field">
                            <label htmlFor="train-to">To</label>
                            <div className="field-input">
                                <MapPin size={16} />
                                <input
                                    id="train-to"
                                    type="text"
                                    placeholder="Chandigarh"
                                    value={to}
                                    onChange={(e) => {
                                        setTo(e.target.value);
                                        setError("");
                                    }}
                                />
                            </div>
                        </div>

                        <div className="field">
                            <label htmlFor="train-date">Journey Date</label>
                            <div className="field-input">
                                <Calendar size={16} />
                                <input
                                    id="train-date"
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
                    </div>

                    {error && (
                        <p style={{ color: "#f87171", fontSize: "0.85rem", marginTop: "12px" }} role="alert">
                            {error}
                        </p>
                    )}

                    <div className="search-action-row">
                        <button
                            type="submit"
                            className="search-btn train-search-btn"
                        >
                            <Search size={18} color="#ffffff" /> <span style={{ color: "#ffffff" }}>Search Trains 🚆</span>
                        </button>
                    </div>
                </div>
            </form>
        </section>
    );
}

function TravelScore({ score }) {
    const factors = [
        { key: "speed", label: "⚡ Speed", value: score.speed },
        { key: "value", label: "💰 Value", value: score.value },
        { key: "comfort", label: "😌 Comfort", value: score.comfort },
        { key: "eco", label: "🌱 Eco-Friendly", value: score.eco },
    ];

    return (
        <div className="travel-score">
            <div className="score-circle">
                <span className="score-number">{score.overall}</span>
                <span className="score-max">/100</span>
            </div>
            <div className="score-bars">
                {factors.map((factor) => (
                    <div className="score-row" key={factor.key}>
                        <span className="score-label">{factor.label}</span>
                        <div className="score-track">
                            <div
                                className="score-fill"
                                style={{ width: factor.value + "%" }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function TrainCard({ train, onBook, onSave, isSaved, isHighlighted }) {
    return (
        <div className={`train-card ${isHighlighted ? "is-highlighted" : ""}`}>
            {isHighlighted && (
                <div className="train-route-highlight">
                    <span>Selected Train Route</span>
                    <Link to="/train" className="train-reset-link">
                        View All Trains
                    </Link>
                </div>
            )}
            <div className="train-card-top">
                <div>
                    <h3>{train.name}</h3>
                    <span className="train-number">Train No. {train.number}</span>
                </div>
                <span className="score-pill">
                    <Star size={14} /> {train.score.overall}/100
                </span>
            </div>

            <div className="route-row">
                <div className="route-point">
                    <span className="time">{train.depTime}</span>
                    <span className="station">{train.from}</span>
                </div>
                <div className="route-line-mini">
                    <Clock size={14} />
                    <span>{train.durationLabel}</span>
                </div>
                <div className="route-point align-right">
                    <span className="time">{train.arrTime}</span>
                    <span className="station">{train.to}</span>
                </div>
            </div>

            <div className="train-card-bottom">
                <div className="price-classes">
                    <span className="price">💰 Starting ₹{train.price}</span>
                    <span className="classes">{train.classes.join(" · ")}</span>
                </div>
                <TravelScore score={train.score} />
            </div>

            {/* Action buttons for Redux Toolkit (Save) and Form Handling/Context API (Book) */}
            <div className="card-actions-row">
                <button
                    type="button"
                    className={`btn-save ${isSaved ? "is-saved" : ""}`}
                    onClick={() => onSave(train)}
                    title={isSaved ? "Remove from Shortlist" : "Save to Shortlist"}
                >
                    {isSaved ? "✓ Saved" : "★ Save"}
                </button>
                <button
                    type="button"
                    className="btn-book-action"
                    onClick={() => onBook(train)}
                >
                    Book Ticket →
                </button>
            </div>
        </div>
    );
}

function SortBar({ sortBy, onSortChange }) {
    const options = [
        { key: "best", label: "⭐ Best Overall" },
        { key: "fastest", label: "⚡ Fastest" },
        { key: "cheapest", label: "💰 Cheapest" },
    ];

    return (
        <div className="sort-bar">
            {options.map((option) => (
                <button
                    type="button"
                    key={option.key}
                    className={sortBy === option.key ? "sort-btn active" : "sort-btn"}
                    onClick={() => onSortChange(option.key)}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}

function TrainResults({
    trains,
    activeSearch,
    selectedTrainId,
    sortBy,
    onSortChange,
    onBook,
    onSave,
    onResetSearch,
    savedTrips,
}) {
    const sortedTrains = useMemo(() => sortTrains(trains, sortBy), [trains, sortBy]);

    const routeHeading = activeSearch
        ? `Trains from ${activeSearch.from} to ${activeSearch.to}`
        : "Trains from Delhi to Chandigarh";

    return (
        <section className="results-section">
            <div className="results-header">
                <div>
                    <h2>{routeHeading}</h2>
                    {activeSearch?.date && (
                        <p className="results-sub">Journey Date: {activeSearch.date}</p>
                    )}
                </div>
                <SortBar sortBy={sortBy} onSortChange={onSortChange} />
            </div>

            {sortedTrains.length === 0 ? (
                <div className="train-state-card">
                    <TrainIcon size={32} className="train-empty-icon" />
                    <h3>No Trains Found for This Route</h3>
                    <p>
                        No sample trains matched {activeSearch?.from} to {activeSearch?.to}.
                    </p>
                    {activeSearch && (
                        <button
                            type="button"
                            className="train-retry-btn"
                            onClick={onResetSearch}
                        >
                            Show All Trains
                        </button>
                    )}
                </div>
            ) : (
                <div className="train-list">
                    {sortedTrains.map((train) => {
                        const isSaved = savedTrips.some((item) => item.id === `train-${train.id}`);
                        const isHighlighted = Boolean(
                            selectedTrainId && String(train.id) === String(selectedTrainId)
                        );
                        return (
                            <TrainCard
                                key={train.id}
                                train={train}
                                onBook={onBook}
                                onSave={onSave}
                                isSaved={isSaved}
                                isHighlighted={isHighlighted}
                            />
                        );
                    })}
                </div>
            )}
        </section>
    );
}

function TrainBenefits() {
    const benefits = [
        {
            icon: <Leaf size={22} />,
            title: "🌱 Eco-Friendly",
            text: "A more sustainable way to travel.",
        },
        {
            icon: <Smile size={22} />,
            title: "🛋️ Comfortable",
            text: "Relax and enjoy the journey.",
        },
        {
            icon: <Wallet size={22} />,
            title: "💰 Great Value",
            text: "A balanced combination of cost and convenience.",
        },
    ];
    return (

        <section className="benefits-section">
            <h2>Why Travel by Train?</h2>
            <div className="benefits-grid">
                {benefits.map((benefit) => (
                    <div className="benefit-card" key={benefit.title}>
                        <div className="benefit-icon">{benefit.icon}</div>
                        <h3>{benefit.title}</h3>
                        <p>{benefit.text}</p>
                    </div>
                ))}
            </div>
        </section>
    );
}

// ============================================
// EXPORTED COMPONENT
// ============================================

export default function Train() {
    const { id: selectedTrainId } = useParams();
    const [trains, setTrains] = useState([]);
    const [status, setStatus] = useState("loading");
    const [errorMessage, setErrorMessage] = useState("");
    const [retryCount, setRetryCount] = useState(0);
    const [activeSearch, setActiveSearch] = useState(null);
    const [sortBy, setSortBy] = useState("best");
    const [bookingTrip, setBookingTrip] = useState(null);

    // Redux Toolkit hooks
    const dispatch = useDispatch();
    const savedTrips = useSelector((state) => state.travel.savedTrips);

    // Shared search context — stores the latest train search
    const { latestSearch, setLatestSearch } = useSearchContext();
    const { recordSearch, recordSeenTicket } = useAppContext();

    // Fetch trains from JSON Server API on mount and when Retry is triggered
    useEffect(() => {
        const controller = new AbortController();

        async function loadTrains() {
            try {
                const data = await fetchTrains(controller.signal);

                if (!Array.isArray(data)) {
                    throw new Error("Unexpected response format from trains API.");
                }

                setTrains(data);
                setStatus(data.length === 0 ? "empty" : "success");
            } catch (err) {
                if (err.name === "AbortError") {
                    return;
                }
                setTrains([]);
                setErrorMessage(
                    err.message || "Unable to fetch train schedules from the server."
                );
                setStatus("error");
            }
        }

        loadTrains();

        return () => {
            controller.abort();
        };
    }, [retryCount]);

    const filteredTrains = useMemo(() => {
        let list = trains;

        if (selectedTrainId && !activeSearch) {
            const matchedById = trains.filter(
                (train) => String(train.id) === String(selectedTrainId)
            );
            if (matchedById.length > 0) {
                return matchedById;
            }
        }

        if (activeSearch) {
            list = list.filter(
                (train) =>
                    matchesPlaceQuery(train.from, activeSearch.from) &&
                    matchesPlaceQuery(train.to, activeSearch.to)
            );
        }

        return list;
    }, [trains, activeSearch, selectedTrainId]);

    function handleRetry() {
        setStatus("loading");
        setErrorMessage("");
        setRetryCount((prev) => prev + 1);
    }

    function handleSearch(searchValues) {
        setLatestSearch(searchValues);
        setActiveSearch(searchValues);
        recordSearch({
            mode: "Train",
            from: searchValues.from || "Delhi",
            to: searchValues.to || "Chandigarh",
            date: searchValues.date,
        });
        const matched = trains.find(
            (train) =>
                matchesPlaceQuery(train.from, searchValues.from) &&
                matchesPlaceQuery(train.to, searchValues.to)
        );
        if (matched) {
            recordSeenTicket({ ...matched, mode: "Train", travelDate: searchValues.date });
        } else if (trains.length > 0) {
            recordSeenTicket({ ...trains[0], mode: "Train", travelDate: searchValues.date });
        }
    }

    // Toggle saving a train journey in Redux store
    function handleSave(train) {
        const tripId = `train-${train.id}`;
        const alreadySaved = savedTrips.some((t) => t.id === tripId);
        if (alreadySaved) {
            dispatch(removeTrip(tripId));
        } else {
            dispatch(
                saveTrip({
                    id: tripId,
                    name: train.name,
                    mode: "Train",
                    from: train.from,
                    to: train.to,
                    price: train.price,
                    icon: "🚆",
                    travelDate: activeSearch?.date || latestSearch?.date || "",
                })
            );
        }
    }

    function handleBook(train) {
        const travelDate = activeSearch?.date || latestSearch?.date || "";
        recordSeenTicket({ ...train, mode: "Train", travelDate });
        setBookingTrip({
            name: train.name,
            mode: "Train",
            from: train.from,
            to: train.to,
            price: train.price,
            depTime: train.depTime,
            arrTime: train.arrTime,
            classes: train.classes,
            travelDate,
        });
    }

    return (
        <div className="train-page">
            <TrainHero />
            <TrainSearch onSearch={handleSearch} />

            {status === "loading" && (
                <section className="results-section" aria-busy="true" aria-live="polite">
                    <div className="train-state-card">
                        <Loader2 size={28} className="train-spinner" />
                        <h3>Loading Train Schedules...</h3>
                        <p>Fetching live routes and travel scores from GoSphere Rail API.</p>
                    </div>
                    <div className="train-list">
                        {[1, 2, 3].map((item) => (
                            <div key={item} className="train-skeleton-card" aria-hidden="true">
                                <div className="skeleton-line skeleton-title" />
                                <div className="skeleton-line skeleton-route" />
                                <div className="skeleton-line skeleton-meta" />
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {status === "error" && (
                <section className="results-section" role="alert">
                    <div className="train-state-card train-state-error">
                        <AlertCircle size={32} className="train-error-icon" />
                        <h3>Unable to Load Train Schedules</h3>
                        <p>{errorMessage}</p>
                        <p className="train-state-hint">
                            Please verify that JSON Server is running on http://localhost:3001.
                        </p>
                        <button
                            type="button"
                            className="train-retry-btn"
                            onClick={handleRetry}
                        >
                            <RotateCcw size={16} /> Retry
                        </button>
                    </div>
                </section>
            )}

            {status === "empty" && (
                <section className="results-section">
                    <div className="train-state-card">
                        <TrainIcon size={32} className="train-empty-icon" />
                        <h3>No Train Records Available</h3>
                        <p>There are currently no train schedules returned for this route.</p>
                    </div>
                </section>
            )}

            {status === "success" && (
                <TrainResults
                    trains={filteredTrains}
                    activeSearch={activeSearch}
                    selectedTrainId={selectedTrainId}
                    sortBy={sortBy}
                    onSortChange={setSortBy}
                    onBook={handleBook}
                    onSave={handleSave}
                    onResetSearch={() => setActiveSearch(null)}
                    savedTrips={savedTrips}
                />
            )}

            <TrainBenefits />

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