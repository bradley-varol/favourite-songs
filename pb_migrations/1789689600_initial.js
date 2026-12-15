migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    users.listRule = "id = @request.auth.id";
    users.viewRule = "id = @request.auth.id";
    users.createRule = "";
    users.updateRule = "id = @request.auth.id";
    users.deleteRule = "id = @request.auth.id";
    users.authRule = "";
    users.passwordAuth = { enabled: true, identityFields: ["email"] };
    users.fields.add(
      new TextField({
        name: "username",
        required: true,
        min: 3,
        max: 30,
        pattern: "^[A-Za-z0-9_]+$",
        presentable: true,
      }),
    );
    users.fields.add(
      new TextField({
        name: "profile_uuid",
        required: true,
        pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$",
      }),
    );
    users.addIndex("idx_users_username", true, "username", "");
    users.addIndex("idx_users_profile_uuid", true, "profile_uuid", "");
    app.save(users);

    const tabs = new Collection({
      type: "base",
      name: "tabs",
      listRule: "owner = @request.auth.id && @request.auth.id != ''",
      viewRule: "owner = @request.auth.id && @request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "owner = @request.auth.id && @request.auth.id != ''",
      deleteRule: "owner = @request.auth.id && @request.auth.id != ''",
      fields: [
        {
          name: "owner",
          type: "relation",
          required: true,
          maxSelect: 1,
          collectionId: users.id,
          cascadeDelete: true,
        },
        { name: "name", type: "text", required: true, max: 60 },
      ],
      indexes: ["CREATE INDEX idx_tabs_owner ON tabs (owner)"],
    });
    app.save(tabs);

    const tracks = new Collection({
      type: "base",
      name: "tracks",
      listRule: "owner = @request.auth.id && @request.auth.id != ''",
      viewRule: "owner = @request.auth.id && @request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "owner = @request.auth.id && @request.auth.id != ''",
      deleteRule: "owner = @request.auth.id && @request.auth.id != ''",
      fields: [
        {
          name: "owner",
          type: "relation",
          required: true,
          maxSelect: 1,
          collectionId: users.id,
          cascadeDelete: true,
        },
        {
          name: "tab_id",
          type: "relation",
          maxSelect: 1,
          collectionId: tabs.id,
          cascadeDelete: true,
        },
        { name: "name", type: "text", required: true, max: 200 },
        { name: "position", type: "number", required: true, onlyInt: true, min: 1, max: 25 },
        { name: "media_url", type: "url" },
      ],
      indexes: ["CREATE UNIQUE INDEX idx_tracks_list_position ON tracks (owner, tab_id, position)"],
    });
    app.save(tracks);
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId("tracks"));
    app.delete(app.findCollectionByNameOrId("tabs"));
    const users = app.findCollectionByNameOrId("users");
    users.removeIndex("idx_users_username");
    users.removeIndex("idx_users_profile_uuid");
    users.fields.removeByName("username");
    users.fields.removeByName("profile_uuid");
    app.save(users);
  },
);
