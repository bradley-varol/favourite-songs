# favourite songs

A small, dark web app for sharing your favourite songs. Each account has an All Time list and optional genre lists, with up to 50 songs in each. Genre links use `/p/<profile UUID>?tab=<tab ID>`, so renaming a genre does not break its link.

## Run it

The app is one Docker image: the built frontend, PocketBase, and the app's migrations and hooks. Save this as `compose.yaml` in an empty directory:

```yaml
services:
  app:
    image: ghcr.io/bradley-varol/favourite-songs:v1.0.1
    ports:
      - "8090:8090"
    volumes:
      - ./pb_data:/pb/pb_data
    restart: unless-stopped
```

Then start it and open <http://localhost:8090>:

```sh
docker compose up -d
```

Images are published for amd64 and arm64. Pin a version, as above, rather than `latest`.

## First steps

1. Create a superuser for PocketBase's admin page at <http://localhost:8090/_/>, using the setup link printed in `docker compose logs app`, or with `docker compose exec app ./pocketbase superuser upsert EMAIL PASSWORD`.
2. Public signup is disabled, so create each account on the admin page, in the `users` collection.

The admin page has full access to the database and is served on the same port as the app. Before putting the app on the internet, put a reverse proxy with TLS in front of it and limit the admin page to the addresses you use it from:

```sh
docker compose exec app ./pocketbase superuser ips 127.0.0.1 203.0.113.7
```

Run it with no addresses to clear the limit.

## Back up and update

All of the app's data is `pb_data/data.db`. Copy it while the container is stopped, or use PocketBase's own backups (admin page, Settings, Backups).

To update, change the version in `compose.yaml` and run `docker compose up -d`. PocketBase applies the new version's migrations when it starts, so take a backup first.

## How it works

The `users` auth collection stores username, email, password, and a generated immutable profile UUID. Public signup is temporarily disabled; superusers can still create accounts in PocketBase. Email and account records are not publicly readable. A public route returns only the username, genre names, and songs for a UUID. PocketBase rules and hooks enforce ownership, genre ownership, song positions, and the 50-song limit. The optional `tab_id` relation is stored as PocketBase's empty string for All Time; the public API returns `null` for it.

Deleting a genre also deletes its songs. The All Time list is always present and cannot be deleted. Song names and media links are kept as entered; no music catalog integration is used.

## Development

- React and Vite, in JavaScript
- PocketBase for email/password accounts, SQLite storage, and the API
- Docker Compose for local development

### Run from source

```sh
docker compose up --build -d
```

Open <http://localhost:8090>. Data lives in the `pb_data` Docker volume. To see logs, run `docker compose logs -f app`. Create a superuser and accounts as in [First steps](#first-steps).

Run `npm run smoke` after starting Compose to confirm that public signup is blocked. CI also runs the full ownership and list checks with a temporary superuser, creating and removing disposable accounts.

### Live reload

Run Vite and PocketBase together:

```sh
docker compose -f compose.yaml -f compose.dev.yaml up -d
```

Open <http://localhost:5173>. Vite updates the page as you edit files in `src/`, and its `/api` proxy uses the same PocketBase data volume as the app at <http://localhost:8090>. The frontend also runs directly on the host with `npm ci && npm run dev` while PocketBase is running in Compose.

PocketBase hooks and migrations are copied into its image. After changing them, rebuild and restart the app service with `docker compose -f compose.yaml -f compose.dev.yaml up --build -d app`.

Run `npm run lint` and `npm run format:check` before committing. Run `npm run format` to apply the shared Oxfmt style.

### Releases

Pushes to `main` and pull requests run lint, the format check and the PocketBase smoke test (`.github/workflows/ci.yml`). Pushing a `vX.Y.Z` tag publishes the image to `ghcr.io/bradley-varol/favourite-songs`, tagged `vX.Y.Z`, `vX.Y`, `vX` and `latest`, then pulls the tag it published and checks that it serves the app and the API (`.github/workflows/release.yml`).

## License

MIT. See [LICENSE](LICENSE).
