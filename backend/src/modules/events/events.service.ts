import { isForeignKeyViolation, isUniqueViolation } from '../../db/errors.js';
import type { Event } from '../../db/schema.js';
import type { Clock } from '../../shared/clock.js';
import {
  EventCodeTakenError,
  EventHasBookingsError,
  NotFoundError,
  ValidationError,
} from '../../shared/errors.js';
import type { CreateEventBody, SearchQuery, UpdateEventBody } from './events.schemas.js';
import type { EventsRepository } from './events.repository.js';

const CODE_CONSTRAINT = 'events_code_unique';
const BOOKING_EVENT_CONSTRAINT = 'bookings_event_id_events_id_fk';

// The findByCode check gives the clear error. This covers two requests racing past it.
async function withCodeTakenError<T>(write: Promise<T>): Promise<T> {
  try {
    return await write;
  } catch (error) {
    if (isUniqueViolation(error, CODE_CONSTRAINT)) {
      throw new EventCodeTakenError();
    }
    throw error;
  }
}

// The hasConfirmedBookings check gives the clear error. This covers a booking made just
// after it: the foreign key stops the delete, and the transaction rolls back.
async function withHasBookingsError<T>(write: Promise<T>): Promise<T> {
  try {
    return await write;
  } catch (error) {
    if (isForeignKeyViolation(error, BOOKING_EVENT_CONSTRAINT)) {
      throw new EventHasBookingsError();
    }
    throw error;
  }
}

// Uses the injected clock, so this check lives here and not in zod.
function assertStartsInFuture(startsAt: Date, now: Date): void {
  if (startsAt <= now) {
    throw new ValidationError([
      { field: 'startsAt', message: 'The event must start in the future.' },
    ]);
  }
}

export class EventsService {
  constructor(
    private readonly events: EventsRepository,
    private readonly clock: Clock,
  ) {}

  /** Lists only events that haven't started yet. */
  listUpcoming(): Promise<Event[]> {
    return this.events.findUpcoming(this.clock());
  }

  /** Finds upcoming events that match every given filter. Past events never match. */
  search(filters: SearchQuery): Promise<Event[]> {
    return this.events.findUpcoming(this.clock(), filters);
  }

  /** Creates an event that starts in the future, with a code no other event uses. */
  async createEvent(input: CreateEventBody): Promise<Event> {
    assertStartsInFuture(input.startsAt, this.clock());
    await this.assertCodeFree(input.code);

    return withCodeTakenError(this.events.create(input));
  }

  /**
   * Replaces an event's details. It must still start in the future, and its code may stay
   * but not match another event's. Seats never change here.
   */
  async updateEvent(id: string, input: UpdateEventBody): Promise<Event> {
    assertStartsInFuture(input.startsAt, this.clock());
    await this.assertCodeFree(input.code, id);

    const event = await withCodeTakenError(
      this.events.update(id, { ...input, updatedAt: this.clock() }),
    );
    if (!event) {
      throw new NotFoundError();
    }

    return event;
  }

  /** Adds seats to an event. This is the only way an admin changes seats. */
  async addSeats(id: string, seats: number): Promise<Event> {
    const event = await this.events.addSeats(id, seats);
    if (!event) {
      throw new NotFoundError();
    }

    return event;
  }

  /** Deletes an event, but never one with confirmed bookings, so no live booking is lost. */
  async deleteEvent(id: string): Promise<void> {
    if (await this.events.hasConfirmedBookings(id)) {
      throw new EventHasBookingsError();
    }
    if (!(await withHasBookingsError(this.events.delete(id)))) {
      throw new NotFoundError();
    }
  }

  // An event may keep its own code, so the event being updated is skipped.
  private async assertCodeFree(code: string, eventId?: string): Promise<void> {
    const holder = await this.events.findByCode(code);
    if (holder && holder.id !== eventId) {
      throw new EventCodeTakenError();
    }
  }
}
