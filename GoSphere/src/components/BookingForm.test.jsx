import { useContext } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookingForm from './BookingForm.jsx';
import { AppProvider, AppContext } from '../context/AppContext.jsx';

afterEach(() => {
  cleanup();
});

const sampleTrip = {
  name: 'Vande Bharat Express',
  mode: 'Train',
  from: 'Delhi',
  to: 'Chandigarh',
  depTime: '06:00 AM',
  arrTime: '09:20 AM',
  travelDate: '25-12-2030',
  price: 1000,
  classes: ['AC Chair Car', 'Executive Chair Car'],
};

function BookingObserver() {
  const { booking } = useContext(AppContext);
  if (!booking) return null;
  return (
    <div data-testid="context-booking">
      {booking.fullName} - {booking.travelClass} - {booking.travelDate} - {booking.totalFare}
    </div>
  );
}

function renderBookingForm(props = {}) {
  const onClose = props.onClose ?? vi.fn();
  const trip = 'trip' in props ? props.trip : sampleTrip;
  const isOpen = 'isOpen' in props ? props.isOpen : true;

  const view = render(
    <AppProvider>
      <BookingForm trip={trip} isOpen={isOpen} onClose={onClose} />
      <BookingObserver />
    </AppProvider>
  );

  return { ...view, onClose };
}

describe('BookingForm component', () => {
  it('renders nothing when isOpen is false', () => {
    renderBookingForm({ isOpen: false });
    expect(screen.queryByText('Vande Bharat Express')).not.toBeInTheDocument();
  });

  it('renders trip details, required fields, fare summary, and enabled submit button', () => {
    renderBookingForm();

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: 'Vande Bharat Express' })).toBeInTheDocument();
    expect(screen.getByText(/Delhi → Chandigarh/)).toBeInTheDocument();
    expect(screen.getByText(/25-12-2030/)).toBeInTheDocument();

    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Phone Number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();

    expect(screen.getByText('Base Fare (1 × ₹1200)')).toBeInTheDocument();
    expect(screen.getByText('Total Amount')).toBeInTheDocument();

    const submitButton = screen.getByRole('button', { name: /Confirm Booking/i });
    expect(submitButton).toBeEnabled();
  });

  it('updates controlled input values when the user types', async () => {
    const user = userEvent.setup();
    renderBookingForm();

    const nameInput = screen.getByLabelText(/Full Name/i);
    const phoneInput = screen.getByLabelText(/Phone Number/i);
    const emailInput = screen.getByLabelText(/Email Address/i);

    await user.type(nameInput, 'Rahul Sharma');
    await user.type(phoneInput, '9876543210');
    await user.type(emailInput, 'rahul@email.com');

    expect(nameInput).toHaveValue('Rahul Sharma');
    expect(phoneInput).toHaveValue('9876543210');
    expect(emailInput).toHaveValue('rahul@email.com');
    expect(screen.getByRole('button', { name: /Confirm Booking/i })).toBeEnabled();
  });

  it('updates passenger count, travel class, add-ons, and live fare calculation', async () => {
    const user = userEvent.setup();
    renderBookingForm();

    const decreaseBtn = screen.getByRole('button', { name: 'Decrease passenger count' });
    const increaseBtn = screen.getByRole('button', { name: 'Increase passenger count' });

    expect(decreaseBtn).toBeDisabled();

    // Select Executive Chair Car (1.5x of 1000 = ₹1500) and increase to 2 passengers
    await user.click(screen.getByRole('button', { name: /Executive Chair Car/i }));
    await user.click(increaseBtn);

    expect(decreaseBtn).toBeEnabled();
    expect(screen.getByText('Base Fare (2 × ₹1500)')).toBeInTheDocument();

    // Add Meals (150 * 2 = 300) and Travel Insurance (99 flat)
    await user.click(screen.getByLabelText(/Meals on Board/i));
    await user.click(screen.getByLabelText(/Travel Insurance/i));

    expect(screen.getByText('Meals (2 × ₹150)')).toBeInTheDocument();
    expect(screen.getByText('Travel Insurance (Flat)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Confirm Booking → ₹3,399/i })).toBeInTheDocument();
  });

  it('shows validation errors for empty name, invalid phone number, and invalid email address', async () => {
    const user = userEvent.setup();
    renderBookingForm();

    const nameInput = screen.getByLabelText(/Full Name/i);
    const phoneInput = screen.getByLabelText(/Phone Number/i);
    const emailInput = screen.getByLabelText(/Email Address/i);
    const submitButton = screen.getByRole('button', { name: /Confirm Booking/i });

    // Submitting empty form validates Full Name first
    await user.click(submitButton);
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter your full name.');

    await user.type(nameInput, 'Rahul Sharma');
    await user.type(phoneInput, '12345');
    await user.type(emailInput, 'rahul@email.com');
    await user.click(submitButton);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter a valid 10-digit phone number.'
    );

    await user.clear(phoneInput);
    await user.type(phoneInput, '9876543210');
    await user.clear(emailInput);
    await user.type(emailInput, 'invalid-email');
    await user.click(submitButton);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter a valid email address.'
    );
  });

  it('saves confirmed booking with travelDate to AppContext, shows confirmation view, and closes on Done or Escape', async () => {
    const user = userEvent.setup();
    const { onClose } = renderBookingForm();

    await user.type(screen.getByLabelText(/Full Name/i), 'Rahul Sharma');
    await user.type(screen.getByLabelText(/Phone Number/i), '9876543210');
    await user.type(screen.getByLabelText(/Email Address/i), 'rahul@email.com');
    await user.click(screen.getByRole('button', { name: /Confirm Booking/i }));

    expect(screen.getByRole('heading', { name: /Booking Confirmed!/i })).toBeInTheDocument();
    expect(screen.getByText('Delhi → Chandigarh')).toBeInTheDocument();
    expect(screen.getByText('25-12-2030')).toBeInTheDocument();
    expect(screen.getByText('Rahul Sharma')).toBeInTheDocument();
    expect(screen.getByText('₹1,200')).toBeInTheDocument();
    expect(screen.getByText('rahul@email.com')).toBeInTheDocument();
    expect(screen.getByTestId('context-booking')).toHaveTextContent(
      'Rahul Sharma - AC Chair Car - 25-12-2030 - 1200'
    );

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
