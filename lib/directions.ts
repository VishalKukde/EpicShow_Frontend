/** Opens the venue in Google Maps (the Maps app on phones). */
export const directionsUrl = (venue: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`;
