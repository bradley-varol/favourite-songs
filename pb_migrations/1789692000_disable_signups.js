migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    // Public registration can be restored by changing this back to "".
    users.createRule = null;
    app.save(users);
  },
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    users.createRule = "";
    app.save(users);
  },
);
