function newUuid() {
  const hex = $security.randomStringWithAlphabet(32, "0123456789abcdef");
  const variant = "89ab"[parseInt(hex[16], 16) % 4];
  return (
    hex.slice(0, 8) +
    "-" +
    hex.slice(8, 12) +
    "-4" +
    hex.slice(13, 16) +
    "-" +
    variant +
    hex.slice(17, 20) +
    "-" +
    hex.slice(20)
  );
}

function requireUser(e) {
  if (!e.auth || e.auth.collection().name !== "users")
    throw new UnauthorizedError("Log in to change your list.");
  return e.auth.id;
}

function checkTab(app, tabId, ownerId) {
  if (!tabId) return;
  let tab;
  try {
    tab = app.findRecordById("tabs", tabId);
  } catch {
    throw new BadRequestError("That genre does not exist.");
  }
  if (tab.getString("owner") !== ownerId) throw new BadRequestError("That genre is not yours.");
}

function nextPosition(app, ownerId, tabId, excludedId) {
  const records = app.findAllRecords("tracks", $dbx.hashExp({ owner: ownerId, tab_id: tabId }));
  const tracks = records
    .filter((record) => record.id !== excludedId)
    .sort((a, b) => a.getInt("position") - b.getInt("position"));
  if (tracks.length >= 50) throw new BadRequestError("This list already has 50 songs.");

  for (let index = 0; index < tracks.length; index++) {
    const position = index + 1;
    if (tracks[index].getInt("position") === position) continue;
    app
      .db()
      .newQuery("UPDATE tracks SET position = {:position} WHERE id = {:id}")
      .bind({ position, id: tracks[index].id })
      .execute();
  }
  return tracks.length + 1;
}

function touchList(app, ownerId, tabId) {
  const record = tabId ? app.findRecordById("tabs", tabId) : app.findRecordById("users", ownerId);
  app.save(record);
}

module.exports = { newUuid, requireUser, checkTab, nextPosition, touchList };
