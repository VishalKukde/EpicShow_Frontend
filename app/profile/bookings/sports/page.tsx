import BookingSection from "../[type]/components/BookingSection";

export default function SportsBookingsPage() {
  return (
    <div className="select-none">
      <BookingSection apiEndpoint="/bookings/sports" title="Sports Bookings" type="sports" />
    </div>
  );
}
