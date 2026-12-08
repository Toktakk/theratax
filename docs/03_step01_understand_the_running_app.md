# Step 1 — Understand the running app

Map: [Build plan](02_project_plans.md) Next: [Step 2 — Open the database](04_step02_open_the_database.md)

**Pass this step, then continue.** You can leave `start:dev` running. [Step 2](04_step02_open_the_database.md) can check the database without a restart.

## Why this step comes first

If you have not yet seen `TheraTax. Calm books. Clear mind.` and you go on to open a database or write a new route, you cannot tell whether the app failed to start or the new route is wrong.

## Not in this step

Do not run Docker. Do not create Prisma files. Do not add `ValidationPipe`. Do not add any route other than `GET /`.

## The idea

Nest splits one request into three pieces that run in a straight line.

1. `main.ts` creates the app from the root module, then makes the process listen on a port.
2. `AppModule` says which controllers exist, and which services can be injected.
3. `AppController` receives `GET /` and calls `AppService`, which returns the string `TheraTax. Calm books. Clear mind.`

Imports are written as `./app.module.js` even though the real file is named `app.module.ts`. TypeScript compiles `.ts` to `.js`, and Node loads `.js`. The compiler does not rewrite the string inside `import`. If you write `.ts`, or drop the extension, the app cannot find the file at runtime.

`await bootstrap()` at the end of the file works because the project is an ES module.

## Files for this step

Create them at the repo root. Use Node.js 24.

`package.json`

```json
{
  "name": "theratax",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "nest build",
    "start": "nest start",
    "start:dev": "nest start --watch"
  },
  "dependencies": {
    "@nestjs/common": "^12.0.1",
    "@nestjs/core": "^12.0.1",
    "@nestjs/platform-express": "^12.0.1",
    "reflect-metadata": "^0.2.2",
    "rxjs": "^7.8.1"
  },
  "devDependencies": {
    "@nestjs/cli": "^12.0.0",
    "@nestjs/schematics": "^12.0.0",
    "@types/node": "^24.0.0",
    "typescript": "^6.0.2"
  }
}
```

`tsconfig.json`

```json
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "resolvePackageJsonExports": true,
    "esModuleInterop": true,
    "isolatedModules": true,
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2023",
    "sourceMap": true,
    "outDir": "./dist",
    "rootDir": ".",
    "incremental": true,
    "skipLibCheck": true,
    "strict": true,
    "strictPropertyInitialization": false,
    "types": ["node"]
  }
}
```

`nest-cli.json`

```json
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true
  }
}
```

`.gitignore`

```text
node_modules
dist
.env
src/generated
```

`src/main.ts`

```ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
```

`src/app.module.ts`

```ts
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

@Module({
  imports: [],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
```

`src/app.controller.ts`

```ts
import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
```

`src/app.service.ts`

```ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'TheraTax. Calm books. Clear mind.';
  }
}
```

`@Controller()` with no path means the root. `@Get()` with no path means `GET /`.

## Commands you run

```bash
npm install
npm run start:dev
```

Open a browser at `http://localhost:3000`, then send the same request from Postman. Create an environment named `local`. The variable `baseUrl` is `http://localhost:3000`.

```text
GET {{baseUrl}}/
```

## What you should see

The browser shows the text `TheraTax. Calm books. Clear mind.`

Postman gets status `200` and a body of `TheraTax. Calm books. Clear mind.` The `start:dev` log has a line that Nest is listening on port 3000.

## If this fails

- Port 3000 is already in use: stop the old process, or set `PORT` and open that port's URL. The lesson's check is port 3000 when `PORT` is not set.
- A blank page or connection refused: `start:dev` has not come up, or it came up and then crashed. Read the last error line before going to step 2.
- You get the JSON `Cannot GET /`: some other process is listening on port 3000. It is not this app.
- An import fails with `ERR_MODULE_NOT_FOUND`: check that imports of project files end in `.js`.

**Pass this step, then continue.** You can leave `start:dev` running. [Step 2](04_step02_open_the_database.md) can check the database without a restart.
