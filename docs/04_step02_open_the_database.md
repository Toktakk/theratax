# Step 2 — Open the database

Map: [Build plan](02_project_plans.md) Previous: [Step 1](03_step01_understand_the_running_app.md) Next: [Step 3 — Add Prisma](05_step03_add_prisma.md)

**Pass this step, then continue.** [Step 3](05_step03_add_prisma.md) adds Prisma so the app can reach Postgres. There is still no business table.

## Why this step comes first

Tables are not created in this step, but the Postgres process must accept a connection before Prisma has somewhere to talk. MinIO starts at the same time, so you do not come back to set up file storage in the receipts step. This step does not upload a file yet.

## Not in this step

Do not install Prisma. Do not create `schema.prisma`. Do not add routes.

## The idea

`docker-compose.yml` starts two services on this machine. The passwords match this file, and they are for this machine only. Do not commit `.env`.

Postgres listens on port 5432. The user, password, and database are `theratax` / `theratax` / `theratax_dev`. MinIO listens on port 9000 for the API and 9001 for the console. The user is `theratax`, the password is `theratax-secret`. The bucket named `receipts` is not created until the app creates it in the receipts step.

## Files for this step

`docker-compose.yml` at the root.

```yaml
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_USER: theratax
      POSTGRES_PASSWORD: theratax
      POSTGRES_DB: theratax_dev
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
  minio:
    image: pgsty/silo:RELEASE.2026-09-16T00-00-00Z
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: theratax
      MINIO_ROOT_PASSWORD: theratax-secret
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - miniodata:/data
volumes:
  pgdata:
  miniodata:
```

`.env` at the root. This file is already in `.gitignore` from step 1.

```text
DATABASE_URL=postgresql://theratax:theratax@localhost:5432/theratax_dev
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=theratax
S3_SECRET_KEY=theratax-secret
S3_BUCKET=receipts
```

## Commands you run

```bash
docker compose up -d
docker compose exec postgres pg_isready -U theratax -d theratax_dev
```

The MinIO console is http://localhost:9001. User `theratax`, password `theratax-secret`. If it opens, the process is listening. You do not need to create a bucket yet.

From Postman, send again:

```text
GET {{baseUrl}}/
```

## What you should see

`pg_isready` reports that it accepts connections. The MinIO console browser opens a sign-in page. Postman still gets `TheraTax. Calm books. Clear mind.` The database still has no business tables. Prove it with:

```bash
docker compose exec postgres psql -U theratax -d theratax_dev -c '\dt'
```

The result is that the app owns no tables (`Did not find any relations` is enough).

## If this fails

- `pg_isready` refuses: look at `docker compose ps` and see whether the postgres service is Up yet. Port 5432 may be taken by another Postgres on the machine.
- Console 9001 does not open: look at `docker compose logs minio`. The image `pgsty/silo` is MinIO at this tag.
- `GET /` does not answer: go back to `start:dev` from step 1. This step does not change Nest code.

**Pass this step, then continue.** [Step 3](05_step03_add_prisma.md) adds Prisma so the app can reach Postgres. There is still no business table.
