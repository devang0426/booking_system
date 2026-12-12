import type { Event } from '../../db/schema.js';
import type { CreateEventBody } from './events.schemas.js';
import type { EventsRepository } from './events.repository.js';

export class EventsService {
  constructor(private readonly events: EventsRepository) {}

  async createEvent(input: CreateEventBody): Promise<Event> {
    return this.events.create(input);
  }
}
