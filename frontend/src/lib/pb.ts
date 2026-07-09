import PocketBase from "pocketbase";

// Singleton PocketBase client. ONLY services/pb is allowed to import this
// module; components and stores go through the DataProvider interface.
export const pb = new PocketBase(import.meta.env.VITE_PB_URL ?? "http://127.0.0.1:8090");

// Parallel lists from the dashboard (per-presentation metadata) would trip the
// SDK's auto-cancellation, as does React StrictMode's double effect run.
pb.autoCancellation(false);
