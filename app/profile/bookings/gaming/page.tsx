import BookingSection from "../[type]/components/BookingSection";

export default function GamingBookingsPage() {
  return (
    <div className="select-none">
      <BookingSection apiEndpoint="/bookings/gaming" title="Gaming Bookings" type="gaming" />
    </div>
  );
}
