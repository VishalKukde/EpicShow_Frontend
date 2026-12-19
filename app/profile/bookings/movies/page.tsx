import BookingSection from "../[type]/components/BookingSection";

export default function MoviesBookingsPage() {
  return (
    <div className="select-none">
      <BookingSection apiEndpoint="/bookings/movies" title="Movie Bookings" type="movies" />
    </div>
  );
}
