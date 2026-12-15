migrate(
  (app) => {
    for (const name of ["tabs", "tracks"]) {
      const collection = app.findCollectionByNameOrId(name);
      collection.fields.add(new AutodateField({ name: "updated", onCreate: true, onUpdate: true }));
      app.save(collection);
      app
        .db()
        .newQuery(
          `UPDATE ${name} SET updated = strftime('%Y-%m-%d %H:%M:%fZ', 'now') WHERE updated = ''`,
        )
        .execute();
    }
  },
  (app) => {
    for (const name of ["tracks", "tabs"]) {
      const collection = app.findCollectionByNameOrId(name);
      collection.fields.removeByName("updated");
      app.save(collection);
    }
  },
);
