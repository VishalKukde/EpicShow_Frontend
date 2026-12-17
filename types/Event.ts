export type EventTicketType = {
  key: string;
  name: string;
  description?: string;
  price: number;
  totalSeats: number;
  availableSeats: number;
};

export type EventFaq = { question: string; answer: string };

export interface Event {
  _id: string;
  title: string;
  description: string;
  category: string;
  status: "draft" | "pending" | "approved" | "rejected";
  city: string;
  venue: string;
  address: string;
  startDateTime: string;
  endDateTime: string;
  bannerImage?: string;
  galleryImages?: string[];
  ticketTypes: EventTicketType[];
  highlights?: string[];
  rules?: string[];
  lineup?: string[];
  faqs?: EventFaq[];
  organizerName?: string;
  language?: string;
  ageLimit?: string;
  isFeatured?: boolean;
  bookingOpen?: boolean;

  // Derived by the API.
  name?: string;
  imageUrl?: string;
  venueLabel: string;
  date: string;
  slot: string;
  price: number;
  totalSeats: number;
  availableSeats: number;
  bookable: boolean;
}

export type EventTicketLine = {
  key: string;
  name: string;
  price: number;
  quantity: number;
};
