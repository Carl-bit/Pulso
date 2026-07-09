import type {
  Participant,
  Presentation,
  ResponseRecord,
  Session,
  Slide,
} from "../types";
import { FIXTURE_PRESENTATIONS, FIXTURE_SLIDES } from "./fixtures";

// localStorage-backed store shared across tabs via BroadcastChannel, so the
// end-to-end demo works with presenter and audience in different tabs.

export interface MockData {
  presentations: Presentation[];
  slides: Slide[];
  sessions: Session[];
  participants: Participant[];
  responses: ResponseRecord[];
}

export type Collection = keyof MockData;

export interface ChangeEvent {
  collection: Collection;
  action: "create" | "update" | "delete";
  record: unknown;
}

const STORAGE_KEY = "pulso_mock_db_v1";
const CHANNEL = "pulso_mock";

function seed(): MockData {
  return {
    presentations: structuredClone(FIXTURE_PRESENTATIONS),
    slides: structuredClone(FIXTURE_SLIDES),
    sessions: [],
    participants: [],
    responses: [],
  };
}

let uid = 0;
export function newId(prefix: string): string {
  uid += 1;
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}${uid}`;
}

class MockDb {
  private data: MockData;
  private listeners = new Set<(e: ChangeEvent) => void>();
  private channel: BroadcastChannel | null = null;

  constructor() {
    this.data = this.load();
    if (typeof BroadcastChannel !== "undefined") {
      this.channel = new BroadcastChannel(CHANNEL);
      this.channel.onmessage = (msg: MessageEvent<ChangeEvent>) => {
        // Another tab mutated: reload from storage, then notify locally.
        this.data = this.load();
        this.emitLocal(msg.data);
      };
    }
  }

  private load(): MockData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as MockData;
    } catch {
      // corrupted storage: reseed
    }
    const fresh = seed();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    return fresh;
  }

  private persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
  }

  private emitLocal(e: ChangeEvent) {
    for (const l of this.listeners) l(e);
  }

  private emit(e: ChangeEvent) {
    this.emitLocal(e);
    this.channel?.postMessage(e);
  }

  get<C extends Collection>(collection: C): MockData[C] {
    return this.data[collection];
  }

  find<C extends Collection>(collection: C, id: string): MockData[C][number] | undefined {
    return (this.data[collection] as { id: string }[]).find((r) => r.id === id) as
      | MockData[C][number]
      | undefined;
  }

  insert<C extends Collection>(collection: C, record: MockData[C][number]): MockData[C][number] {
    (this.data[collection] as unknown[]).push(record);
    this.persist();
    this.emit({ collection, action: "create", record });
    return record;
  }

  update<C extends Collection>(
    collection: C,
    id: string,
    patch: Partial<MockData[C][number]>,
  ): MockData[C][number] {
    const list = this.data[collection] as { id: string }[];
    const idx = list.findIndex((r) => r.id === id);
    if (idx < 0) throw new Error(`Record not found: ${collection}/${id}`);
    const next = { ...list[idx], ...patch };
    list[idx] = next;
    this.persist();
    this.emit({ collection, action: "update", record: next });
    return next as MockData[C][number];
  }

  remove(collection: Collection, id: string): void {
    const list = this.data[collection] as { id: string }[];
    const record = list.find((r) => r.id === id);
    if (!record) return;
    this.data[collection] = list.filter((r) => r.id !== id) as never;
    this.persist();
    this.emit({ collection, action: "delete", record });
  }

  /** Bulk write without per-record events (e.g. slide reorder). */
  replaceAll<C extends Collection>(collection: C, records: MockData[C]): void {
    this.data[collection] = records;
    this.persist();
    for (const record of records) this.emit({ collection, action: "update", record });
  }

  onChange(listener: (e: ChangeEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export const mockDb = new MockDb();
