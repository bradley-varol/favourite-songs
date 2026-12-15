const base = process.env.APP_URL || "http://127.0.0.1:8090";

async function request(method, path, body, token, expected = [200]) {
  const options = {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: token } : {}),
    },
  };
  if (body !== undefined) options.body = JSON.stringify(body);
  const response = await fetch(base + path, options);
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!expected.includes(response.status)) {
    throw new Error(`${method} ${path}: ${response.status} ${text}`);
  }
  return { status: response.status, data };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const suffix = Date.now();
await request(
  "POST",
  "/api/collections/users/records",
  {
    username: `blocked_${suffix}`,
    email: `blocked-${suffix}@example.test`,
    password: "Password123!",
    passwordConfirm: "Password123!",
  },
  undefined,
  [403],
);

const adminEmail = process.env.SMOKE_ADMIN_EMAIL;
const adminPassword = process.env.SMOKE_ADMIN_PASSWORD;
const adminToken =
  adminEmail && adminPassword
    ? (
        await request("POST", "/api/collections/_superusers/auth-with-password", {
          identity: adminEmail,
          password: adminPassword,
        })
      ).data.token
    : null;

if (!adminToken) {
  console.log(
    "PASS public signup disabled (set SMOKE_ADMIN_EMAIL and SMOKE_ADMIN_PASSWORD for full checks)",
  );
  process.exit(0);
}
let owner;
let other;
let ownerToken;
let otherToken;

try {
  owner = (
    await request(
      "POST",
      "/api/collections/users/records",
      {
        username: `owner_${suffix}`,
        email: `owner-${suffix}@example.test`,
        password: "Password123!",
        passwordConfirm: "Password123!",
      },
      adminToken,
    )
  ).data;
  other = (
    await request(
      "POST",
      "/api/collections/users/records",
      {
        username: `other_${suffix}`,
        email: `other-${suffix}@example.test`,
        password: "Password123!",
        passwordConfirm: "Password123!",
      },
      adminToken,
    )
  ).data;
  ownerToken = (
    await request("POST", "/api/collections/users/auth-with-password", {
      identity: `owner-${suffix}@example.test`,
      password: "Password123!",
    })
  ).data.token;
  otherToken = (
    await request("POST", "/api/collections/users/auth-with-password", {
      identity: `other-${suffix}@example.test`,
      password: "Password123!",
    })
  ).data.token;
  assert(/^[0-9a-f]{8}-/.test(owner.profile_uuid), "Profile UUID was not generated");

  const genre = (
    await request("POST", "/api/collections/tabs/records", { name: "Hip Hop" }, ownerToken)
  ).data;
  const secondGenre = (
    await request("POST", "/api/collections/tabs/records", { name: "Rock" }, ownerToken)
  ).data;
  const first = (
    await request("POST", "/api/collections/tracks/records", { name: "Song One" }, ownerToken)
  ).data;
  const second = (
    await request("POST", "/api/collections/tracks/records", { name: "Song Two" }, ownerToken)
  ).data;
  const genreSong = (
    await request(
      "POST",
      "/api/collections/tracks/records",
      { name: "Genre Song", tab_id: genre.id },
      ownerToken,
    )
  ).data;
  const copied = (
    await request(
      "POST",
      `/api/faves/tracks/${first.id}/copy`,
      {
        copy_to: genre.id,
      },
      ownerToken,
    )
  ).data;
  assert(copied.id !== first.id, "Copy did not create a separate song record");
  await request("POST", `/api/faves/tracks/${second.id}/move`, { direction: "up" }, ownerToken);

  const profile = (await request("GET", `/api/faves/profile/${owner.profile_uuid}`)).data;
  assert(profile.profile.username === owner.username, "Public username is wrong");
  assert(
    !Number.isNaN(Date.parse(profile.profile.created)) &&
      !Number.isNaN(Date.parse(profile.profile.updated)),
    "Profile timestamps are missing",
  );
  assert(
    profile.tabs.every((tab) => !Number.isNaN(Date.parse(tab.updated))) &&
      profile.tracks.every((track) => !Number.isNaN(Date.parse(track.updated))),
    `List update times are missing: ${JSON.stringify({ created: profile.profile.created, tab: profile.tabs[0]?.updated, track: profile.tracks[0]?.updated })}`,
  );
  assert(profile.tabs.length === 2 && profile.tracks.length === 4, "Public lists are incomplete");
  assert(
    !JSON.stringify(profile).includes(`owner-${suffix}@example.test`),
    "Email leaked in public profile",
  );
  assert(
    profile.tracks.find((track) => track.id === second.id).position === 1,
    "Move did not swap positions",
  );
  assert(
    profile.tracks.find((track) => track.id === first.id).tab_id === null,
    "All Time tab is not null in the public API",
  );
  assert(
    profile.tracks.find((track) => track.id === first.id).name === "Song One",
    "Copy changed the source song",
  );
  assert(
    profile.tracks.find((track) => track.id === copied.id).tab_id === genre.id,
    "Copy list is wrong",
  );
  const third = (
    await request("POST", "/api/collections/tracks/records", { name: "Song Three" }, ownerToken)
  ).data;
  await request(
    "DELETE",
    `/api/collections/tracks/records/${second.id}`,
    undefined,
    ownerToken,
    [204],
  );
  const appended = (
    await request("POST", "/api/collections/tracks/records", { name: "Song Four" }, ownerToken)
  ).data;
  const afterTrackDelete = (await request("GET", `/api/faves/profile/${owner.profile_uuid}`)).data;
  const reordered = afterTrackDelete.tracks;
  assert(
    Date.parse(afterTrackDelete.profile.updated) > Date.parse(profile.profile.updated),
    "Deleting an All Time song did not update its timestamp",
  );
  assert(
    reordered.find((track) => track.id === third.id).position === 2 &&
      reordered.find((track) => track.id === appended.id).position === 3,
    "Adding a song did not compact the deleted position and append it",
  );
  await request(
    "GET",
    "/api/faves/profile/00000000-0000-4000-8000-000000000000",
    undefined,
    undefined,
    [404],
  );

  await request(
    "PATCH",
    `/api/collections/tabs/records/${genre.id}`,
    { name: "Stolen" },
    otherToken,
    [404],
  );
  await request(
    "POST",
    "/api/collections/tracks/records",
    { name: "Intrusion", tab_id: genre.id },
    otherToken,
    [400],
  );
  const unchanged = (
    await request(
      "PATCH",
      `/api/collections/tracks/records/${first.id}`,
      {
        owner: other.id,
        name: "Still Mine",
      },
      ownerToken,
    )
  ).data;
  assert(unchanged.owner === owner.id, "Song owner could be reassigned");
  await request(
    "POST",
    `/api/faves/tracks/${first.id}/copy`,
    { copy_to: genre.id },
    otherToken,
    [404],
  );
  await request("POST", `/api/faves/tracks/${first.id}/copy`, { copy_to: "" }, ownerToken, [400]);

  for (let index = 0; index < 47; index++) {
    await request(
      "POST",
      "/api/collections/tracks/records",
      { name: `Filler ${index}` },
      ownerToken,
    );
  }
  await request(
    "POST",
    "/api/collections/tracks/records",
    { name: "Fifty first" },
    ownerToken,
    [400],
  );
  const beforeFailedCopy = (await request("GET", `/api/faves/profile/${owner.profile_uuid}`)).data
    .tracks.length;
  await request(
    "POST",
    `/api/faves/tracks/${genreSong.id}/copy`,
    { copy_to: "" },
    ownerToken,
    [400],
  );
  const afterFailedCopy = (await request("GET", `/api/faves/profile/${owner.profile_uuid}`)).data
    .tracks.length;
  assert(
    afterFailedCopy === beforeFailedCopy,
    "A failed copy created a song despite the full list",
  );
  await request(
    "DELETE",
    `/api/collections/tabs/records/${genre.id}`,
    undefined,
    ownerToken,
    [204],
  );
  const afterDelete = (await request("GET", `/api/faves/profile/${owner.profile_uuid}`)).data;
  assert(
    afterDelete.tabs.length === 1 && afterDelete.tabs[0].id === secondGenre.id,
    "Genre was not deleted",
  );
  assert(
    !afterDelete.tracks.some((track) => track.id === genreSong.id),
    "Deleting a genre did not delete its songs",
  );

  console.log(
    "PASS signup disabled, admin-created users, login, UUID profile, private email, All Time, genre, row copy, move, ownership, 50-song cap, cascade delete",
  );
} finally {
  if (other && otherToken) {
    await request(
      "DELETE",
      `/api/collections/users/records/${other.id}`,
      undefined,
      otherToken,
      [204],
    );
  }
  if (owner && ownerToken) {
    await request(
      "DELETE",
      `/api/collections/users/records/${owner.id}`,
      undefined,
      ownerToken,
      [204],
    );
  }
}
