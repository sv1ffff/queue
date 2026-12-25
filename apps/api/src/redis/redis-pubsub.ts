import { PubSub } from 'graphql-subscriptions';
import Redis from 'ioredis';

type Handler = { trigger: string; onMessage: (payload: unknown) => void };

/**
 * PubSubEngine backed by Redis pub/sub so every API instance shares the same
 * event stream. A GraphQL subscription opened on instance A still receives
 * events published by instance B.
 */
export class RedisPubSub extends PubSub {
  private readonly publisher: Redis;
  private readonly subscriber: Redis;
  private readonly handlers = new Map<number, Handler>();
  private readonly subscribed = new Set<string>();
  private nextId = 0;

  constructor(url: string) {
    super();
    this.publisher = new Redis(url, { maxRetriesPerRequest: null });
    this.subscriber = new Redis(url, { maxRetriesPerRequest: null });
    this.subscriber.on('message', (channel: string, raw: string) => {
      for (const handler of this.handlers.values()) {
        if (handler.trigger !== channel) continue;
        try {
          handler.onMessage(JSON.parse(raw));
        } catch {
          handler.onMessage(raw);
        }
      }
    });
  }

  async publish(trigger: string, payload: unknown): Promise<void> {
    await this.publisher.publish(trigger, JSON.stringify(payload));
  }

  async subscribe(trigger: string, onMessage: (payload: unknown) => void): Promise<number> {
    const id = ++this.nextId;
    this.handlers.set(id, { trigger, onMessage });
    if (!this.subscribed.has(trigger)) {
      await this.subscriber.subscribe(trigger);
      this.subscribed.add(trigger);
    }
    return id;
  }

  async unsubscribe(id: number): Promise<void> {
    const handler = this.handlers.get(id);
    if (!handler) return;
    this.handlers.delete(id);
    const stillUsed = [...this.handlers.values()].some((h) => h.trigger === handler.trigger);
    if (!stillUsed && this.subscribed.has(handler.trigger)) {
      await this.subscriber.unsubscribe(handler.trigger);
      this.subscribed.delete(handler.trigger);
    }
  }

  async close(): Promise<void> {
    await Promise.allSettled([this.publisher.quit(), this.subscriber.quit()]);
  }
}
