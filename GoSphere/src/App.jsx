import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './redux/store.js';
import { AppProvider } from './context/AppContext.jsx';
import { SearchProvider } from './context/SearchContext.jsx';

import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';

const Home = lazy(() => import('./pages/Home.jsx'));
const Train = lazy(() => import('./pages/Train.jsx'));
const Flight = lazy(() => import('./pages/Flight.jsx'));
const Bus = lazy(() => import('./pages/Bus.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

function PageLoader() {
  return (
    <div className="container page-loader" role="status" aria-live="polite">
      <span className="page-loader-spinner" aria-hidden="true" />
      <p>Loading GoSphere...</p>
    </div>
  );
}

function MainLayout() {
  return (
    <div id="app-container">
      <Navbar />
      <main>
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

function App() {
  return (
    // Redux Toolkit Provider gives entire app access to Redux store
    <Provider store={store}>
      {/* SearchContext Provider shares latest search info across pages */}
      <SearchProvider>
        {/* Context API Provider gives entire app access to shared booking context */}
        <AppProvider>
          <Router>
            <Routes>
              {/* Nested layout route keeps shared Navbar and Footer across all pages */}
              <Route path="/" element={<MainLayout />}>
                <Route index element={<Home />} />
                <Route path="train" element={<Train />} />
                <Route path="train/:id" element={<Train />} />
                <Route path="flight" element={<Flight />} />
                <Route path="flight/:id" element={<Flight />} />
                <Route path="bus" element={<Bus />} />
                <Route path="bus/:id" element={<Bus />} />
                {/* 404 Route for handling invalid URLs */}
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Router>
        </AppProvider>
      </SearchProvider>
    </Provider>
  );
}

export default App;
