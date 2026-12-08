# Step 3 — Add Prisma

Map: [Build plan](02_project_plans.md) Previous: [Step 2](04_step02_open_the_database.md) Next: [Step 4 — Enable ValidationPipe](06_step04_enable_validation_pipe.md)

**Pass this step, then continue.** [Step 4](06_step04_enable_validation_pipe.md) proves that an unknown field is rejected, then deletes the probe route.

## Why this step comes first

Later steps write tables one group at a time. If the app cannot reach the database, every route that follows has nowhere to write. Having a Prisma module is not the same as having a business table. This step ends when the app boots, and `GET /` is still `TheraTax. Calm books. Clear mind.`

## Not in this step

Do not add a `User` model or any other table. Do not add a domain controller. Do not add `ValidationPipe`.

## The idea

This project uses Prisma 7. The Prisma 6 shape that puts `url = env("DATABASE_URL")` in `schema.prisma` does not work here. Three things have to be in place together.

1. In the schema, the `datasource` block has only `provider = "postgresql"`. The URL is not in this file.
2. `prisma.config.ts` at the root tells the URL and the migrations folder. The CLI loads this name itself.
3. At runtime, `PrismaClient` must get a `PrismaPg` adapter from `@prisma/adapter-pg`. The generator is `prisma-client`, and you must set `output` yourself. The lesson uses `../src/generated/prisma`.

`new PrismaClient` happens in one place only: the constructor of `PrismaService`. Everywhere else injects this service. `PrismaModule` is `@Global()` so later domains can inject it without importing the module again in every place.

This step still has no models, so you do not run `migrate` yet. The check is that the service asks `SELECT 1` at boot.

## Files for this step

Install them yourself.

```bash
npm install @prisma/client@^7.10.1 @prisma/adapter-pg@^7.10.1 pg@^8.23.1 dotenv@^18.0.9
npm install --save-dev prisma@^7.10.1 @types/pg@^8.23.1
```

`prisma.config.ts`

```ts
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env['DATABASE_URL'],
  },
});
```

`prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}
```

`src/prisma/prisma.service.ts`

```ts
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (url === undefined || url.length === 0) {
    throw new Error('DATABASE_URL is not set');
  }
  return url;
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    const adapter = new PrismaPg({ connectionString: databaseUrl() });
    super({ adapter });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    await this.$queryRaw`SELECT 1`;
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
```

`src/prisma/prisma.module.ts`

```ts
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

In `AppModule`, put `PrismaModule` in `imports`.

```ts
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
```

The first line of `src/main.ts` must be `import 'dotenv/config';` before the app is created, because the `PrismaService` constructor reads `DATABASE_URL` when the module is constructed.

## Commands you run

Postgres from step 2 must already be accepting connections.

```bash
npx prisma validate
npx prisma generate
```

Restart `npm run start:dev`. The app must be able to listen on the port. If `DATABASE_URL` is wrong, `onModuleInit` fails before the app says it is ready.

```text
GET {{baseUrl}}/
```

## What you should see

`prisma validate` passes. `prisma generate` creates the folder `src/generated/prisma/` and there is a `client.ts` to import. This folder is already in `.gitignore`. Do not edit the files in it.

Postman gets `TheraTax. Calm books. Clear mind.` The Nest log has no error about failing to connect to the database. `\dt` still shows no business tables.

## If this fails

- The CLI cannot find `DATABASE_URL`: check that the file is named `prisma.config.ts` at the root and that it has `import 'dotenv/config'`.
- `P1001` or connection refused: go back to the `pg_isready` command in step 2. The URL in `.env` must point at `localhost:5432`.
- After generate, the import `../generated/prisma/client.js` cannot be found: `output` must be `../src/generated/prisma`, then run generate again.
- The app cannot boot because the constructor throws `DATABASE_URL is not set`: `main.ts` still does not load dotenv before creating `AppModule`.
- `SELECT 1` fails: read the Prisma message before adding models. This step has not reached tables yet.

**Pass this step, then continue.** [Step 4](06_step04_enable_validation_pipe.md) proves that an unknown field is rejected, then deletes the probe route.
