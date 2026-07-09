/// <reference path="../pb_data_local/types.d.ts" />

// Fase 2: core collections. users is PocketBase's built-in auth collection
// (presenters only; the audience never has an account).
// API rules: presentations/slides are owner-only CRUD. Audience access to the
// current slide arrives in Fase 3 via a sanitized custom endpoint.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");

    const presentations = new Collection({
      type: "base",
      name: "presentations",
      listRule: "owner = @request.auth.id",
      viewRule: "owner = @request.auth.id",
      createRule: "@request.auth.id != '' && owner = @request.auth.id",
      updateRule: "owner = @request.auth.id",
      deleteRule: "owner = @request.auth.id",
      fields: [
        {
          name: "owner",
          type: "relation",
          required: true,
          collectionId: users.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: "title", type: "text", required: true, max: 200 },
        { name: "description", type: "text", max: 500 },
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
    });
    app.save(presentations);

    const slides = new Collection({
      type: "base",
      name: "slides",
      listRule: "presentation.owner = @request.auth.id",
      viewRule: "presentation.owner = @request.auth.id",
      createRule: "@request.auth.id != '' && presentation.owner = @request.auth.id",
      updateRule: "presentation.owner = @request.auth.id",
      deleteRule: "presentation.owner = @request.auth.id",
      indexes: ["CREATE INDEX idx_slides_presentation ON slides (presentation)"],
      fields: [
        {
          name: "presentation",
          type: "relation",
          required: true,
          collectionId: presentations.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: "order", type: "number", onlyInt: true },
        {
          name: "type",
          type: "select",
          required: true,
          maxSelect: 1,
          values: ["content", "poll", "quiz", "wordcloud", "rating"],
        },
        { name: "config", type: "json", maxSize: 2000000 },
        // Ready for image upload (editor UI pending; toolbar is still skeleton).
        {
          name: "image",
          type: "file",
          maxSelect: 1,
          maxSize: 5242880,
          mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
        },
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
    });
    app.save(slides);
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId("slides"));
    app.delete(app.findCollectionByNameOrId("presentations"));
  },
);
