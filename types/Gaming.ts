export interface Gaming {
  _id: string;
  title: string;
  description: string;
  showType?: string;
  city: string;
  venue: string;
  venueId?: string | null;
  startDateTime: string;
  endDateTime?: string | null;
  price: number;
  totalSeats: number;
  availableSeats: number;
  /** availableSeats minus passes already sold. */
  seatsLeft?: number;
  organizer: string;
  imageUrl?: string;
  name?: string;
}
