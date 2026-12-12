import { sql } from 'drizzle-orm';
import { check, index, integer, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role', ['user', 'admin']);
export const categoryEnum = pgEnum('category', ['concert', 'conference', 'sports', 'theatre']);
export const bookingStatusEnum = pgEnum('booking_status', ['confirmed', 'cancelled']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  // Stored lowercase by the code that inserts it, so the unique check ignores case.
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: roleEnum('role').notNull().default('user'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // Stored uppercase by the code that inserts it, so "abc-1" and "ABC-1" clash.
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    venue: text('venue').notNull(),
    category: categoryEnum('category').notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    // Whole paise, never floats.
    ticketPrice: integer('ticket_price').notNull(),
    seatsAvailable: integer('seats_available').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('events_ticket_price_check', sql`${table.ticketPrice} >= 0`),
    check('events_seats_available_check', sql`${table.seatsAvailable} >= 0`),
    index('events_starts_at_idx').on(table.startsAt),
  ],
);

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    // RESTRICT: an event can't vanish while bookings still point at it.
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'restrict' }),
    tickets: integer('tickets').notNull(),
    // Copied at booking time (paise) and never recalculated.
    totalPrice: integer('total_price').notNull(),
    status: bookingStatusEnum('status').notNull().default('confirmed'),
    bookedAt: timestamp('booked_at', { withTimezone: true }).notNull().defaultNow(),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  },
  (table) => [
    check('bookings_tickets_check', sql`${table.tickets} >= 1`),
    index('bookings_user_id_idx').on(table.userId),
    index('bookings_event_id_idx').on(table.eventId),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;
