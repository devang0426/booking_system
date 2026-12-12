import type { Event } from '../../db/schema.js';
import { EventCodeTakenError } from '../../shared/errors.js';
import type { CreateEventBody } from './events.schemas.js';
import type { EventsRepository } from './events.repository.js';

export class EventsService {
  constructor(private readonly events: EventsRepository) {}

  /** Creates an event. Its code must not be used by any other event. */
  async createEvent(input: CreateEventBody): Promise<Event> {
    if (await this.events.findByCode(input.code)) {
      throw new EventCodeTakenError();
    }

    return this.events.create(input);
  }
}
