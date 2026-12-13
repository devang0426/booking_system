// Shapes the API sends, matching backend/src/db/schema.ts. Dates arrive as ISO strings.

export const ROLES = ['user', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type Category = (typeof CATEGORIES)[number];

export type BookingStatus = 'confirmed' | 'cancelled';

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export type Event = {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  /** Whole paise. */
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
};

export type Booking = {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  /** Whole paise, fixed at booking time. */
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
};

/** What `GET /api/bookings/me` tells about each booking's event. */
export type EventSummary = Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'startsAt'>;

export type MyBooking = Booking & { event: EventSummary; canCancel: boolean };

/** What register and login return. */
export type Session = { user: User; token: string };

export type ErrorDetail = { field: string; message: string };
