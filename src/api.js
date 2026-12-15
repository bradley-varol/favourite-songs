import PocketBase from "pocketbase";

export const pb = new PocketBase(window.location.origin);

export async function fetchProfile(uuid) {
  return pb.send(`/api/faves/profile/${encodeURIComponent(uuid)}`, { method: "GET" });
}

export function errorMessage(error) {
  const details = error?.response?.data;
  if (details && typeof details === "object") {
    const first = Object.values(details).find((value) => value?.message);
    if (first) return first.message;
  }
  return error?.response?.message || error?.message || "Something went wrong. Please try again.";
}

export function safeMediaUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}
