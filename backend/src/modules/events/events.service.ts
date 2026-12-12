import { isUniqueViolation } from '../../db/errors.js';
import type { Event } from '../../db/schema.js';
import { EventCodeTakenError } from '../../shared/errors.js';
import type { CreateEventBody } from './events.schemas.js';
import type { EventsRepository } from './events.repository.js';

const CODE_CONSTRAINT = 'events_code_unique';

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

export class EventsService {
  constructor(private readonly events: EventsRepository) {}

  /** Creates an event. Its code must not be used by any other event. */
  async createEvent(input: CreateEventBody): Promise<Event> {
    if (await this.events.findByCode(input.code)) {
      throw new EventCodeTakenError();
    }

    return withCodeTakenError(this.events.create(input));
  }
}
