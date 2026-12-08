# Step 4 — Enable ValidationPipe

Map: [Build plan](02_project_plans.md) Previous: [Step 3](05_step03_add_prisma.md) Next: [Step 5 — Day pay and tax](07_step05_day_pay_and_tax.md)

**Pass this step, then continue.** [Step 5](07_step05_day_pay_and_tax.md) locks day pay and tax with tests. There is still no HTTP route.

## Why this step comes first

Every body after this relies on the same pipe. If you have not yet seen it reject an unknown field, that failure gets mixed up with domain errors in step 6.

## Not in this step

Do not create `POST /auth/register`. The probe route in this step must be deleted before you pass. Do not write the tax formula.

## The idea

`ValidationPipe` reads the decorators on a DTO class. The class must be imported as a value. If you use `import type`, the class disappears at runtime and the pipe has nothing to check.

Three options the lesson locks in:

- `whitelist: true` strips fields that have no decorator
- `forbidNonWhitelisted: true` makes an unknown field turn the whole request into `400`, instead of being dropped quietly
- `transform: true` converts types according to `@Type` when a later step needs it

When the pipe rejects, `message` is an array of strings.

## Files for this step

```bash
npm install class-validator@^0.15.1 class-transformer@^0.5.1
```

In `src/main.ts`, after `NestFactory.create` and before `listen`:

```ts
import { ValidationPipe } from '@nestjs/common';

app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

Then create a temporary probe route. The file `src/probe.dto.ts`:

```ts
import { IsString } from 'class-validator';

export class ProbeDto {
  @IsString()
  note!: string;
}
```

`strictPropertyInitialization` has been off since step 1, so you do not have to use `!`. If that strict flag is left on, give a default `note = ''` instead of the `!` mark. This lesson forbids `!`. Write:

```ts
export class ProbeDto {
  @IsString()
  note = '';
}
```

Add a temporary method on `AppController`. Import `Post`, `Body`, and `ProbeDto` as values.

```ts
@Post('probe')
probe(@Body() body: ProbeDto): ProbeDto {
  return body;
}
```

## Commands you run

Restart `start:dev`, then send from Postman:

```text
POST {{baseUrl}}/probe
```

Body:

```json
{ "note": "ok", "amountPence": 100 }
```

Then delete `src/probe.dto.ts` and the `probe` method from the controller. The pipe in `main.ts` stays.

## What you should see

The request that includes `amountPence` gets `400`, and `message` is an array that mentions a field that must not be present.

After the probe route is deleted, `POST /probe` is not product behaviour. `GET /` is still `TheraTax. Calm books. Clear mind.`

## If this fails

- You get `201` or `200` even with an unknown field: `forbidNonWhitelisted` was not passed into the pipe constructor, or the DTO was imported with `import type`.
- `message` is the string `Cannot POST /probe`: the app that is listening is not the one you just saved, or it has not been restarted.
- After the route is deleted, `GET /` breaks: the pipe still needs the `class-validator` package. Check that it is installed, and that `main.ts` still compiles.

**Pass this step, then continue.** [Step 5](07_step05_day_pay_and_tax.md) locks day pay and tax with tests. There is still no HTTP route.
