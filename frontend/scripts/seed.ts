// Seed a PocketBase instance with the official mock fixtures (Fase 2).
//
// Usage (PowerShell):
//   $env:PB_SUPERUSER_EMAIL="seed@pulso.local"; $env:PB_SUPERUSER_PASS="..."; pnpm seed
// Optional:
//   $env:PB_URL="https://api-dev.DOMINIO"   (default http://127.0.0.1:8090)
//   $env:SEED_USER_PASS="..."               (default pulso1234)
//
// Idempotent: skips if the fixture user already owns presentations.

import PocketBase from "pocketbase";
import {
  FIXTURE_PRESENTATIONS,
  FIXTURE_SLIDES,
  FIXTURE_USER,
} from "../src/services/mock/fixtures";

const PB_URL = process.env.PB_URL ?? "http://127.0.0.1:8090";
const SUPERUSER_EMAIL = process.env.PB_SUPERUSER_EMAIL;
const SUPERUSER_PASS = process.env.PB_SUPERUSER_PASS;
const SEED_USER_PASS = process.env.SEED_USER_PASS ?? "pulso1234";

async function main() {
  if (!SUPERUSER_EMAIL || !SUPERUSER_PASS) {
    throw new Error("Define PB_SUPERUSER_EMAIL y PB_SUPERUSER_PASS");
  }

  const pb = new PocketBase(PB_URL);
  pb.autoCancellation(false);
  await pb.collection("_superusers").authWithPassword(SUPERUSER_EMAIL, SUPERUSER_PASS);
  console.log(`Conectado a ${PB_URL} como superuser`);

  // Fixture presenter account.
  let user;
  try {
    user = await pb
      .collection("users")
      .getFirstListItem(pb.filter("email = {:email}", { email: FIXTURE_USER.email }));
    console.log(`Usuario ya existe: ${FIXTURE_USER.email}`);
  } catch {
    user = await pb.collection("users").create({
      email: FIXTURE_USER.email,
      name: FIXTURE_USER.name,
      password: SEED_USER_PASS,
      passwordConfirm: SEED_USER_PASS,
      verified: true,
    });
    console.log(`Usuario creado: ${FIXTURE_USER.email} / ${SEED_USER_PASS}`);
  }

  const existing = await pb.collection("presentations").getList(1, 1, {
    filter: pb.filter("owner = {:id}", { id: user.id }),
  });
  if (existing.totalItems > 0) {
    console.log("El usuario ya tiene presentaciones: no se re-siembra.");
    return;
  }

  for (const fixture of FIXTURE_PRESENTATIONS) {
    const presentation = await pb.collection("presentations").create({
      owner: user.id,
      title: fixture.title,
      description: fixture.description,
    });
    const slides = FIXTURE_SLIDES.filter((s) => s.presentation === fixture.id).sort(
      (a, b) => a.order - b.order,
    );
    for (const slide of slides) {
      await pb.collection("slides").create({
        presentation: presentation.id,
        order: slide.order,
        type: slide.type,
        config: slide.config,
      });
    }
    console.log(`Sembrado: "${fixture.title}" (${slides.length} slides)`);
  }
  console.log("Listo.");
}

main().catch((e) => {
  console.error("Seed fallo:", e instanceof Error ? e.message : e);
  process.exit(1);
});
