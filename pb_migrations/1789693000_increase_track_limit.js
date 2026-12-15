migrate(
  (app) => {
    const tracks = app.findCollectionByNameOrId("tracks");
    tracks.fields.getByName("position").max = 50;
    app.save(tracks);
  },
  (app) => {
    const tracks = app.findCollectionByNameOrId("tracks");
    tracks.fields.getByName("position").max = 25;
    app.save(tracks);
  },
);
