import BookingSection from "../[type]/components/BookingSection";

export default function ConcertBookingsPage() {
  return (
    <div className="select-none">
      <BookingSection apiEndpoint="/bookings/concerts" title="Concert Bookings" type="concerts" />
    </div>
  );
}
