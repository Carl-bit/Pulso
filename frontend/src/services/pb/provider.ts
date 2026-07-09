import type { RecordModel } from "pocketbase";
import { pb } from "../../lib/pb";
import { defaultConfig } from "../defaults";
import type {
  DataProvider,
  Presentation,
  Session,
  Slide,
  SlideConfig,
  SlideType,
  User,
} from "../types";

// Fase 2: auth + presentations/slides CRUD against PocketBase.
// Sessions/participants/responses/realtime land in Fase 3 (hooks + SSE).

function notImplemented(method: string): never {
  throw new Error(`PbProvider.${method} llega en Fase 3 (sesiones en vivo)`);
}

const mapUser = (r: RecordModel): User => ({
  id: r.id,
  email: (r["email"] as string) ?? "",
  name: (r["name"] as string) || ((r["email"] as string) ?? "").split("@")[0],
});

const mapPresentation = (r: RecordModel): Presentation => ({
  id: r.id,
  owner: r["owner"] as string,
  title: r["title"] as string,
  description: (r["description"] as string) ?? "",
  created: r["created"] as string,
  updated: r["updated"] as string,
});

const mapSlide = (r: RecordModel): Slide => ({
  id: r.id,
  presentation: r["presentation"] as string,
  order: (r["order"] as number) ?? 0,
  type: r["type"] as SlideType,
  config: r["config"] as SlideConfig,
});

export class PbProvider implements DataProvider {
  // --- Auth (js-sdk authStore persists to localStorage by itself) ---

  async login(email: string, password: string): Promise<User> {
    const auth = await pb.collection("users").authWithPassword(email, password);
    return mapUser(auth.record);
  }

  async register(name: string, email: string, password: string): Promise<User> {
    await pb.collection("users").create({
      name,
      email,
      password,
      passwordConfirm: password,
    });
    return this.login(email, password);
  }

  async logout(): Promise<void> {
    pb.authStore.clear();
  }

  currentUser(): User | null {
    if (!pb.authStore.isValid || !pb.authStore.record) return null;
    return mapUser(pb.authStore.record as RecordModel);
  }

  private requireUserId(): string {
    const id = pb.authStore.record?.id;
    if (!id) throw new Error("No autenticado");
    return id;
  }

  // --- Presentations (API rules already scope everything to the owner) ---

  async listPresentations(): Promise<Presentation[]> {
    const records = await pb.collection("presentations").getFullList({ sort: "-updated" });
    return records.map(mapPresentation);
  }

  async getPresentation(id: string): Promise<Presentation> {
    return mapPresentation(await pb.collection("presentations").getOne(id));
  }

  async createPresentation(data: { title: string; description?: string }): Promise<Presentation> {
    const record = await pb.collection("presentations").create({
      owner: this.requireUserId(),
      title: data.title,
      description: data.description ?? "",
    });
    // Start with a title slide so the editor never opens empty (mock parity).
    await pb.collection("slides").create({
      presentation: record.id,
      order: 0,
      type: "content",
      config: { title: data.title, body: data.description ?? "" },
    });
    return mapPresentation(record);
  }

  async updatePresentation(
    id: string,
    patch: Partial<Pick<Presentation, "title" | "description">>,
  ): Promise<Presentation> {
    return mapPresentation(await pb.collection("presentations").update(id, patch));
  }

  async duplicatePresentation(id: string): Promise<Presentation> {
    const original = await this.getPresentation(id);
    const copy = await pb.collection("presentations").create({
      owner: this.requireUserId(),
      title: `${original.title} (copia)`,
      description: original.description,
    });
    for (const slide of await this.listSlides(id)) {
      await pb.collection("slides").create({
        presentation: copy.id,
        order: slide.order,
        type: slide.type,
        config: slide.config,
      });
    }
    return mapPresentation(copy);
  }

  async deletePresentation(id: string): Promise<void> {
    // slides cascade via the relation's cascadeDelete.
    await pb.collection("presentations").delete(id);
  }

  // --- Slides ---

  async listSlides(presentationId: string): Promise<Slide[]> {
    const records = await pb.collection("slides").getFullList({
      filter: pb.filter("presentation = {:id}", { id: presentationId }),
      sort: "order",
    });
    return records.map(mapSlide);
  }

  async createSlide(presentationId: string, type: SlideType, afterOrder?: number): Promise<Slide> {
    const siblings = await this.listSlides(presentationId);
    const insertAt = afterOrder === undefined ? siblings.length : afterOrder + 1;
    for (const s of siblings.filter((s) => s.order >= insertAt)) {
      await pb.collection("slides").update(s.id, { order: s.order + 1 });
    }
    const record = await pb.collection("slides").create({
      presentation: presentationId,
      order: insertAt,
      type,
      config: defaultConfig(type),
    });
    return mapSlide(record);
  }

  async updateSlide(id: string, patch: { config?: SlideConfig }): Promise<Slide> {
    return mapSlide(await pb.collection("slides").update(id, patch));
  }

  async deleteSlide(id: string): Promise<void> {
    await pb.collection("slides").delete(id);
  }

  async duplicateSlide(id: string): Promise<Slide> {
    const original = mapSlide(await pb.collection("slides").getOne(id));
    const siblings = await this.listSlides(original.presentation);
    for (const s of siblings.filter((s) => s.order > original.order)) {
      await pb.collection("slides").update(s.id, { order: s.order + 1 });
    }
    const record = await pb.collection("slides").create({
      presentation: original.presentation,
      order: original.order + 1,
      type: original.type,
      config: original.config,
    });
    return mapSlide(record);
  }

  async reorderSlides(presentationId: string, orderedIds: string[]): Promise<Slide[]> {
    for (let i = 0; i < orderedIds.length; i += 1) {
      await pb.collection("slides").update(orderedIds[i], { order: i });
    }
    return this.listSlides(presentationId);
  }

  // --- Sessions and realtime: Fase 3 ---

  /** No sessions collection yet: empty keeps dashboard/editor identical to mock. */
  async listSessions(): Promise<Session[]> {
    return [];
  }

  createSession = () => notImplemented("createSession");
  getSession = () => notImplemented("getSession");
  startSession = () => notImplemented("startSession");
  setCurrentSlide = () => notImplemented("setCurrentSlide");
  setAcceptingResponses = () => notImplemented("setAcceptingResponses");
  revealAnswer = () => notImplemented("revealAnswer");
  endSession = () => notImplemented("endSession");
  getSessionByCode = () => notImplemented("getSessionByCode");
  joinSession = () => notImplemented("joinSession");
  getPublicSlide = () => notImplemented("getPublicSlide");
  submitResponse = () => notImplemented("submitResponse");
  listParticipants = () => notImplemented("listParticipants");
  listResponses = () => notImplemented("listResponses");
  subscribeSession = () => notImplemented("subscribeSession");
  subscribeResponses = () => notImplemented("subscribeResponses");
  subscribeParticipants = () => notImplemented("subscribeParticipants");
}
