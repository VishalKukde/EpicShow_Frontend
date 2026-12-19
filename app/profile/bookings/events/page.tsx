import BookingSection from "../[type]/components/BookingSection";

export default function EventsBookingsPage() {
  return (
    <div className="select-none">
      <BookingSection apiEndpoint="/bookings/events" title="Event Bookings" type="events" />
    </div>
  );
}
