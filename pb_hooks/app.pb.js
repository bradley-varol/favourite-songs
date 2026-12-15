onRecordCreateRequest((e) => {
  e.record.set("profile_uuid", require(`${__hooks}/utils.js`).newUuid());
  e.record.setEmailVisibility(false);
  e.next();
}, "users");

onRecordUpdateRequest((e) => {
  e.record.set("profile_uuid", e.record.original().getString("profile_uuid"));
  e.record.setEmailVisibility(false);
  e.next();
}, "users");

onRecordCreateRequest((e) => {
  e.record.set("owner", require(`${__hooks}/utils.js`).requireUser(e));
  e.next();
}, "tabs");

onRecordUpdateRequest((e) => {
  require(`${__hooks}/utils.js`).requireUser(e);
  e.record.set("owner", e.record.original().getString("owner"));
  e.next();
}, "tabs");

onRecordCreateRequest((e) => {
  const ownerId = require(`${__hooks}/utils.js`).requireUser(e);
  const tabId = e.record.getString("tab_id");
  require(`${__hooks}/utils.js`).checkTab(e.app, tabId, ownerId);
  e.record.set("owner", ownerId);
  e.record.set("position", require(`${__hooks}/utils.js`).nextPosition(e.app, ownerId, tabId, ""));
  e.next();
}, "tracks");

onRecordUpdateRequest((e) => {
  const ownerId = require(`${__hooks}/utils.js`).requireUser(e);
  const previous = e.record.original();
  const tabId = e.record.getString("tab_id");
  require(`${__hooks}/utils.js`).checkTab(e.app, tabId, ownerId);
  e.record.set("owner", previous.getString("owner"));
  e.record.set(
    "position",
    tabId === previous.getString("tab_id")
      ? previous.getInt("position")
      : require(`${__hooks}/utils.js`).nextPosition(e.app, ownerId, tabId, e.record.id),
  );
  e.next();
  if (tabId !== previous.getString("tab_id"))
    require(`${__hooks}/utils.js`).touchList(e.app, ownerId, previous.getString("tab_id"));
}, "tracks");

onRecordDeleteRequest((e) => {
  const ownerId = require(`${__hooks}/utils.js`).requireUser(e);
  const tabId = e.record.getString("tab_id");
  e.next();
  require(`${__hooks}/utils.js`).touchList(e.app, ownerId, tabId);
}, "tracks");

routerAdd("GET", "/api/faves/profile/{uuid}", (e) => {
  const uuid = e.request.pathValue("uuid");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(uuid))
    throw new NotFoundError("List not found.");
  let user;
  try {
    user = e.app.findFirstRecordByData("users", "profile_uuid", uuid);
  } catch {
    throw new NotFoundError("List not found.");
  }

  const tabRecords = e.app.findAllRecords("tabs", $dbx.hashExp({ owner: user.id }));
  const trackRecords = e.app.findAllRecords("tracks", $dbx.hashExp({ owner: user.id }));
  const tabs = [];
  const tracks = [];
  for (const tab of tabRecords)
    tabs.push({ id: tab.id, name: tab.getString("name"), updated: tab.getString("updated") });
  for (const track of trackRecords)
    tracks.push({
      id: track.id,
      tab_id: track.getString("tab_id") || null,
      name: track.getString("name"),
      position: track.getInt("position"),
      media_url: track.getString("media_url"),
      updated: track.getString("updated"),
    });
  tracks.sort((a, b) => a.position - b.position);
  return e.json(200, {
    profile: {
      username: user.getString("username"),
      uuid,
      created: user.getString("created"),
      updated: user.getString("updated"),
    },
    tabs,
    tracks,
  });
});

routerAdd("POST", "/api/faves/tracks/{id}/move", (e) => {
  const ownerId = require(`${__hooks}/utils.js`).requireUser(e);
  const body = new DynamicModel({ direction: "" });
  e.bindBody(body);
  if (body.direction !== "up" && body.direction !== "down")
    throw new BadRequestError("Choose up or down.");

  let track;
  try {
    track = e.app.findRecordById("tracks", e.request.pathValue("id"));
  } catch {
    throw new NotFoundError("Song not found.");
  }
  if (track.getString("owner") !== ownerId) throw new NotFoundError("Song not found.");
  const siblings = e.app.findRecordsByFilter(
    "tracks",
    "owner = {:owner} && tab_id = {:tab}",
    "position",
    50,
    0,
    { owner: ownerId, tab: track.getString("tab_id") },
  );
  const index = siblings.findIndex((item) => item.id === track.id);
  const other = siblings[index + (body.direction === "up" ? -1 : 1)];
  if (!other) return e.json(200, { moved: false });

  const from = track.getInt("position");
  const to = other.getInt("position");
  e.app.runInTransaction((tx) => {
    tx.db()
      .newQuery("UPDATE tracks SET position = 0 WHERE id = {:id}")
      .bind({ id: track.id })
      .execute();
    tx.db()
      .newQuery(
        "UPDATE tracks SET position = {:position}, updated = strftime('%Y-%m-%d %H:%M:%fZ', 'now') WHERE id = {:id}",
      )
      .bind({ position: from, id: other.id })
      .execute();
    tx.db()
      .newQuery(
        "UPDATE tracks SET position = {:position}, updated = strftime('%Y-%m-%d %H:%M:%fZ', 'now') WHERE id = {:id}",
      )
      .bind({ position: to, id: track.id })
      .execute();
  });
  return e.json(200, { moved: true });
});

routerAdd("POST", "/api/faves/tracks/{id}/copy", (e) => {
  const ownerId = require(`${__hooks}/utils.js`).requireUser(e);
  const body = new DynamicModel({ copy_to: "" });
  e.bindBody(body);

  let copyId = "";
  e.app.runInTransaction((tx) => {
    let source;
    try {
      source = tx.findRecordById("tracks", e.request.pathValue("id"));
    } catch {
      throw new NotFoundError("Song not found.");
    }
    if (source.getString("owner") !== ownerId) throw new NotFoundError("Song not found.");
    if (source.getString("tab_id") === body.copy_to)
      throw new BadRequestError("Choose a different list to copy to.");

    const helpers = require(`${__hooks}/utils.js`);
    helpers.checkTab(tx, body.copy_to, ownerId);
    const copy = new Record(tx.findCollectionByNameOrId("tracks"));
    copy.set("owner", ownerId);
    copy.set("name", source.getString("name"));
    copy.set("media_url", source.getString("media_url"));
    copy.set("tab_id", body.copy_to);
    copy.set("position", helpers.nextPosition(tx, ownerId, body.copy_to, ""));
    tx.save(copy);
    copyId = copy.id;
  });
  return e.json(200, { id: copyId });
});
