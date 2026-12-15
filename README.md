# favourite songs

A small, dark web app for sharing your favourite songs. Each account has an All Time list and optional genre lists, with up to 50 songs in each. Genre links use `/p/<profile UUID>?tab=<tab ID>`, so renaming a genre does not break its link.

## Stack

- React and Vite, in JavaScript
- PocketBase for email/password accounts, SQLite storage, and the API
- One Docker image containing the built frontend, PocketBase migrations, and hooks
- Docker Compose for local development
- GitHub Actions publishes a versioned image to `ghcr.io/bradley-varol/favourite-songs`

## Run locally

```sh
docker compose up --build -d
```

Open <http://localhost:8090>. Data lives in the `pb_data` Docker volume. To see logs, run `docker compose logs -f app`.

PocketBase's admin page is at <http://localhost:8090/_/>. On first start, create a superuser using the setup link printed in the logs, or use `docker compose exec app ./pocketbase superuser upsert EMAIL PASSWORD`. Public signup is currently disabled, so create accounts as a superuser in PocketBase.

Run `npm run smoke` after starting Compose to confirm that public signup is blocked. CI also runs the full ownership and list checks with a temporary superuser, creating and removing disposable accounts.

## Develop with live reload

Run Vite and PocketBase together:

```sh
docker compose -f compose.yaml -f compose.dev.yaml up -d
```

Open <http://localhost:5173>. Vite updates the page as you edit files in `src/`, and its `/api` proxy uses the same PocketBase data volume as the app at <http://localhost:8090>. The frontend also runs directly on the host with `npm ci && npm run dev` while PocketBase is running in Compose.

PocketBase hooks and migrations are copied into its image. After changing them, rebuild and restart the app service with `docker compose -f compose.yaml -f compose.dev.yaml up --build -d app`.

Run `npm run lint` and `npm run format:check` before committing. Run `npm run format` to apply the shared Oxfmt style. CI checks lint and formatting before building the image.

## Data and access

The `users` auth collection stores username, email, password, and a generated immutable profile UUID. Public signup is temporarily disabled; superusers can still create accounts in PocketBase. Email and account records are not publicly readable. A public route returns only the username, genre names, and songs for a UUID. PocketBase rules and hooks enforce ownership, genre ownership, song positions, and the 50-song limit. The optional `tab_id` relation is stored as PocketBase's empty string for All Time; the public API returns `null` for it.

Deleting a genre also deletes its songs. The All Time list is always present and cannot be deleted. Song names and media links are kept as entered; no music catalog integration is used.

## Releases

Pushing a `vX.Y.Z` tag publishes the image to `ghcr.io/bradley-varol/favourite-songs` for amd64 and arm64, tagged `vX.Y.Z`, `vX.Y`, `vX` and `latest` (`.github/workflows/release.yml`). The workflow then pulls the tag it published and checks that it serves the app and the API. Pushes to `main` and pull requests run lint, the format check and the PocketBase smoke test (`.github/workflows/ci.yml`).

To run a release, mount a directory at `/pb/pb_data` and publish port 8090:

```yaml
services:
  app:
    image: ghcr.io/bradley-varol/favourite-songs:v1.0.0
    ports:
      - "8090:8090"
    volumes:
      - ./pb_data:/pb/pb_data
    restart: unless-stopped
```

All of the app's data is `pb_data/data.db`. Copy it while the container is stopped, or use PocketBase's own backups (admin page, Settings, Backups). PocketBase applies committed migrations when a new version starts, so take a backup before updating to a version with schema changes.
