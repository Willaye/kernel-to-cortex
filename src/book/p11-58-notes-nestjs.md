# Chapter 58: Revision Notes: NestJS

These notes are for quick review before an interview, a code review or a new NestJS project. They follow the order in which a request meets the framework: the CLI and `main.ts`, decorators, modules, controllers, providers and dependency injection, DTOs and pipes, exceptions, guards, interceptors, middleware, custom decorators and the request lifecycle. The second half covers production work: configuration, Prisma, Swagger and logging, passwords and JWTs, roles and ownership checks, uploads and queues, caching and rate limiting, health checks, testing and Docker. The notes do not re-teach from zero. Every section ends with a pointer to the full explanation in Chapter 23 (NestJS Fundamentals) or Chapter 24 (NestJS in Production). Chapter 22 (Node.js and Express) explains the layer underneath, and Chapter 31 (Prisma ORM) explains the database client.

**What you will revise in this chapter**

- The building blocks: modules, controllers, providers, DTOs, pipes, guards, interceptors, middleware and filters
- Dependency injection: tokens, custom providers, scopes and lifecycle hooks
- The request lifecycle and the two ways to register global pieces
- Production features: config, Prisma, JWT auth, roles, IDOR, queues, caching and rate limiting
- Health checks, logging, testing and Docker
- A one-page cheat sheet and 12 interview questions with model answers

> **Analogy:** A NestJS app is a hospital. **Modules** are departments. **Providers** are the staff who do the work, and the **DI container** is the staffing office that assigns them. **Controllers** are reception desks. On the way to a doctor a patient passes the main entrance (**middleware**), security (**guards**), the ward clerk (**interceptors**) and the triage nurse (**pipes**) before seeing the specialist (**handler**). The complaints office (**exception filters**) writes the letter when something goes wrong.

## 58.1 What NestJS adds on top of Express

- NestJS is a TypeScript framework for Node.js servers. It runs on **Express** by default, or on **Fastify**.
- Express gives routing and middleware but no structure. Nest adds modules, dependency injection, decorators and fixed places for validation, auth and errors.
- Pick it for team projects and long-lived APIs. For one webhook or a tiny script, plain Express is enough.

| Concern | Plain Express | NestJS |
|---|---|---|
| Structure | Your own folders | Modules, controllers, services |
| Wiring objects | Manual `new` or imports | DI container |
| Validation | Middleware you choose | `ValidationPipe` + DTO classes |
| Auth | Middleware | Guards |
| Errors | Error middleware | Exception classes and filters |
| API docs | Hand-written | `@nestjs/swagger` from decorators |

> **Remember:** NestJS does not replace Express. Every Nest request is still an Express (or Fastify) request underneath.

Full detail: Chapter 23, section 23.1

## 58.2 The CLI, project files and `main.ts`

- `npx @nestjs/cli@latest new api --strict` creates a project. `nest g resource donors` generates a module, controller, service and DTOs.
- File names follow `name.kind.ts`. `tsconfig.json` must keep `experimentalDecorators` and `emitDecoratorMetadata` on, because DI depends on them.
- `main.ts` calls `NestFactory.create(AppModule)` and sets app-wide options: prefix, versioning, global pipes, CORS and shutdown hooks.

```typescript
// src/main.ts
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' }); // /api/v1/...
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
bootstrap();
```

> **Common mistake:** Applying settings only in `main.ts`. E2E tests build the app without `main.ts`, so they run with no prefix and no validation. Put the settings in a shared `configureApp(app)` function and call it from both places.

Full detail: Chapter 23, sections 23.2 to 23.4

## 58.3 Decorators and metadata

- A **decorator** is a function written with `@` that runs when a class is defined and records **metadata** about it.
- Nest has four kinds: class (`@Module`, `@Injectable`), method (`@Get`, `@UseGuards`), property (`@IsEmail`) and parameter (`@Body`, `@Param`).
- `emitDecoratorMetadata` makes TypeScript store constructor parameter types in `design:paramtypes`. Nest reads them to know what to inject.

```typescript
import { Controller, Get, Param } from '@nestjs/common';
import { DonorsService } from './donors.service';

@Controller('donors')                                     // class decorator
export class DonorsController {
  constructor(private readonly donors: DonorsService) {}  // type read from metadata
  @Get(':id')                                             // method decorator
  findOne(@Param('id') id: string) { return this.donors.findOne(id); } // parameter
}
```

> **Common mistake:** Injecting an `interface` type. Interfaces disappear at runtime, so the metadata says `Object` and Nest reports "can't resolve dependencies". Inject a class, or use a token with `@Inject(TOKEN)`.

> **Looking ahead:** NestJS uses TypeScript's older "experimental" decorators. JavaScript's own standard decorators are supported by TypeScript 5.0 and later, but they do not emit parameter type metadata, which Nest's DI needs. Expect a long transition, possibly with explicit injection tokens. Understand what metadata does now so that any migration is easy to follow.

Full detail: Chapter 23, section 23.5

## 58.4 Modules

- A module groups one feature: its controllers, providers and the modules it needs.
- Providers are **private** to their module. To share one, add it to `exports` and import the module where it is needed.
- `@Global()` suits infrastructure such as `PrismaModule`. Dynamic modules take options: `forRoot()` once per app, `forFeature()` per module, `forRootAsync()` when options come from other providers.

```typescript
import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { DonorsController } from './donors.controller';
import { DonorsService } from './donors.service';

@Module({
  imports: [NotificationsModule],      // use what NotificationsModule exports
  controllers: [DonorsController],
  providers: [DonorsService],
  exports: [DonorsService],            // other modules may inject it
})
export class DonorsModule {}
```

> **Common mistake:** Adding `DonorsService` to a second module's `providers` to silence an error. That creates a second instance with separate state. Export it once and import the owning module.

> **Real-world example:** An online store like Daraz could split its API into `CatalogueModule`, `CartModule`, `OrdersModule` and `PaymentsModule`. `OrdersModule` imports `PaymentsModule`, which exports only `PaymentsService`, so the payment gateway client stays hidden. Each team can change its module's insides without breaking the others.

Full detail: Chapter 23, section 23.6

## 58.5 Controllers

- `@Get`, `@Post`, `@Patch`, `@Put` and `@Delete` map routes to methods. `@Param`, `@Query`, `@Body` and `@Headers` read input.
- The return value is sent as JSON. `POST` defaults to 201, others to 200, and `@HttpCode()` changes it. Async handlers may return Promises.
- `@Res()` switches off Nest's response handling. Use `@Res({ passthrough: true })` to set only a cookie or header.

```typescript
import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CreateDonorDto } from './dto/create-donor.dto';
import { DonorsService } from './donors.service';

@Controller('donors')
export class DonorsController {
  constructor(private readonly donors: DonorsService) {}
  @Get('nearby') nearby() { return this.donors.nearby(); }   // fixed path first
  @Get(':id') findOne(@Param('id', ParseUUIDPipe) id: string) { return this.donors.findOne(id); }
  @Post() create(@Body() dto: CreateDonorDto) { return this.donors.create(dto); } // 201
}
```

> **Common mistake:** Declaring `@Get(':id')` before `@Get('nearby')`. Routes match in order, so `/donors/nearby` reaches `findOne` with `id = "nearby"` and fails with 400. Put fixed paths first.

Full detail: Chapter 23, section 23.7

## 58.6 Providers and dependency injection

- A **provider** is anything the container can create and inject, usually an `@Injectable()` class.
- A class lists what it needs in its constructor. The container builds the whole graph and, by default, shares one instance (a **singleton**).
- Keep controllers thin and put business rules in services, which are easy to test with fakes.

```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DonorsService {
  constructor(private readonly prisma: PrismaService) {}   // injected, never `new`
  async findOne(id: string) {
    const donor = await this.prisma.donor.findUnique({ where: { id } });
    if (!donor) throw new NotFoundException('Donor not found');
    return donor;
  }
}
```

> **Difference:** **Dependency injection vs importing an instance.** With `import { prisma } from './db'`, every file is tied to that one object, and tests must patch modules to replace it. With DI, a class only declares what it needs and the container decides what to pass, so a test hands in a fake through `Test.createTestingModule()`.

> **Remember:** Never call `new` on a provider yourself. The instance you create has no injected dependencies and is not the one the rest of the app shares.

> **In one line:** A provider declares its needs in its constructor, and the container builds and shares one instance of each.

Full detail: Chapter 23, section 23.8

## 58.7 Custom providers, scopes and lifecycle hooks

- `providers: [X]` is short for `{ provide: X, useClass: X }`. The `provide` value is the **token**: a class, string or symbol.
- Scopes: `DEFAULT` (singleton), `REQUEST` (new per request, and it spreads to everything that injects it) and `TRANSIENT` (new per consumer).
- Hooks: `onModuleInit`, `onApplicationBootstrap`, `onModuleDestroy`, `beforeApplicationShutdown`, `onApplicationShutdown`. Shutdown hooks need `app.enableShutdownHooks()`. A cycle can be broken with `forwardRef()`, but usually a third service is missing.

```typescript
import { Inject, Injectable, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const CLOCK = Symbol('CLOCK');
@Injectable()
export class ReminderService {
  constructor(@Inject(CLOCK) private readonly clock: { now(): Date }) {}
}
@Module({ providers: [ReminderService,
  { provide: CLOCK, useValue: { now: () => new Date() } },            // easy to fake
  { provide: 'SMS_URL', inject: [ConfigService], useFactory: (c: ConfigService) => c.getOrThrow('SMS_URL') },
] })
export class RemindersModule {}
```

| Provider form | Use it for |
|---|---|
| `useClass` | Swapping an implementation, e.g. a fake mailer in development |
| `useValue` | Constants, config objects and test doubles |
| `useFactory` + `inject` | Clients built from config, async set-up |
| `useExisting` | Two tokens that must share one instance |

> **Common mistake:** Making a service `Scope.REQUEST` just to read the current user. Every class that injects it becomes per-request too, so much of the app is rebuilt on each request. Pass the user as a method argument instead.

Full detail: Chapter 23, section 23.9

## 58.8 DTOs and `ValidationPipe`

- A **DTO** (data transfer object) is a class that describes input. `class-validator` decorators state the rules.
- `ValidationPipe` turns JSON into a DTO instance and validates it, answering 400 with messages on failure. Use `whitelist` (strip unknown fields), `forbidNonWhitelisted` (reject them) and `transform` (real instances and types).
- Nested objects need `@ValidateNested()` and `@Type(() => Child)`. `PartialType`, `PickType` and `OmitType` derive new DTOs. Query values arrive as strings, so convert them with `@Type(() => Number)`.

```typescript
import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsIn, IsLatitude, IsLongitude, IsString, Length } from 'class-validator';

export class CreateDonorDto {
  @IsString() @Length(2, 80) name!: string;
  @IsIn(['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']) bloodGroup!: string;
  @Type(() => Number) @IsLatitude() lat!: number;
  @Type(() => Number) @IsLongitude() lng!: number;
}
export class UpdateDonorDto extends PartialType(CreateDonorDto) {} // all optional
```

> **Common mistake:** Leaving out `whitelist: true`. A client sends `{ "name": "Ali", "role": "ADMIN" }`, the extra field reaches `prisma.user.update({ data: dto })`, and the user promotes himself. This is **mass assignment**. Whitelist, and never pass a raw body to a database write.

> **Looking ahead:** Many TypeScript teams now validate with Zod, and the Standard Schema interface lets one library accept schemas from Zod, Valibot or ArkType. Expect NestJS projects to mix class-validator DTOs with schema-based pipes, especially when the same schema is shared with a Next.js frontend. Know both styles.

Full detail: Chapter 23, section 23.10

## 58.9 Pipes

- A **pipe** runs just before the handler. It **transforms** an argument or **validates** it, and throws to reject.
- Built-in: `ParseIntPipe`, `ParseUUIDPipe`, `ParseBoolPipe`, `ParseEnumPipe`, `DefaultValuePipe`, `ParseFilePipe` and `ValidationPipe`.
- Bind a pipe to one parameter, a route, a controller or the whole app. A custom pipe implements `PipeTransform`.

```typescript
import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class PkPhonePipe implements PipeTransform<string, string> {
  transform(value: string): string {
    const digits = (value ?? '').replace(/[\s-]/g, '');        // "+92 300-1234567"
    if (!/^\+923\d{9}$/.test(digits)) throw new BadRequestException('Invalid mobile number');
    return digits;                                               // "+923001234567"
  }
}
```

> **Remember:** Pipes run after guards and interceptors. A pipe cannot keep an unauthenticated caller away from a route, and it should not try.

Full detail: Chapter 23, section 23.11

## 58.10 Exceptions and exception filters

- Throw built-in exceptions for expected errors: `BadRequestException` (400), `UnauthorizedException` (401), `ForbiddenException` (403), `NotFoundException` (404), `ConflictException` (409).
- Any other error becomes a generic 500, so internal details stay hidden.
- A filter marked `@Catch()` turns errors into one JSON shape. Map Prisma `P2002` (unique constraint) to 409 and `P2025` (not found) to 404 in one place.

```typescript
import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import type { Response } from 'express';

@Catch()                                             // every error, HTTP or not
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const isHttp = exception instanceof HttpException;
    const status = isHttp ? exception.getStatus() : 500;
    if (!isHttp) console.error(exception);           // log the real cause
    res.status(status).json({ statusCode: status, message: isHttp ? exception.message : 'Internal server error' });
  }
}
```

> **Common mistake:** Returning `{ error: 'not found' }` with status 200. Clients, caches and monitoring all read it as success. Throw the matching exception.

> **Real-world example:** A payments app like JazzCash could define `InsufficientBalanceException` (422) and `DuplicateTransferException` (409). The mobile app reacts to the status and an error `code` field, and the global filter logs every 500 with the request id, so support staff can trace a failed transfer.

Full detail: Chapter 23, section 23.12, and Chapter 24, section 24.18

## 58.11 Guards and `Reflector`

- A **guard** answers "may this request continue?" It returns `true`, returns `false` (403) or throws.
- Guards get an `ExecutionContext`, which names the handler and class that will run and gives access to the request.
- `reflector.getAllAndOverride(key, [handler, class])` reads route metadata such as `@Public()`, with the method's setting winning over the class's.

```typescript
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class DeviceKeyGuard implements CanActivate {               // NOX devices
  constructor(private readonly config: ConfigService) {}
  canActivate(context: ExecutionContext): boolean {
    const key = context.switchToHttp().getRequest().headers['x-device-key'];
    if (key !== this.config.getOrThrow('DEVICE_API_KEY')) throw new UnauthorizedException();
    return true;
  }
}
```

> **Difference:** **Middleware vs guard.** Middleware runs first and sees only the raw request. It does not know which handler will run. A guard runs later, receives an `ExecutionContext` and can read the handler's metadata, so it can say "this route is public" or "this route needs ADMIN". Request ids and headers go in middleware. Access decisions go in guards.

> **From the past:** In September 2022 the Australian telecom **Optus** disclosed a breach that exposed personal data of about 9.8 million current and former customers. Public reports described an internet-facing API endpoint that returned customer records without authentication. One unchecked endpoint was enough. In Nest, make authentication the default with a global guard and mark the few open routes `@Public()`, instead of adding `@UseGuards()` route by route.

> **Remember:** Returning `false` gives 403 Forbidden. For a missing or bad token, throw `UnauthorizedException` yourself to get 401.

Full detail: Chapter 23, section 23.13

## 58.12 Interceptors

- An **interceptor** wraps the handler. It runs code before, receives the result as an RxJS `Observable`, and can change, time or replace it.
- Uses: timing and logging, wrapping responses in `{ data }`, timeouts, response caching and `ClassSerializerInterceptor` for `@Exclude()` fields.
- If it does not call `next.handle()`, the handler never runs. Cache hits work this way.

```typescript
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';

@Injectable()
export class TimingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const { method, url } = context.switchToHttp().getRequest();
    const start = Date.now();                                          // before
    return next.handle().pipe(tap(() => console.log(method, url, `${Date.now() - start}ms`)));
  }
}
```

> **Difference:** **Interceptor vs pipe.** A pipe works on one argument before the handler, to validate or convert it. An interceptor wraps the whole call and sees both the request and the result, so it can measure time, map the response or skip the handler.

> **Remember:** Always return the `Observable` from `next.handle()`, shaped with RxJS operators such as `map`, `tap`, `timeout` and `catchError`.

Full detail: Chapter 23, section 23.14

## 58.13 Middleware

- Nest middleware is Express-style `(req, res, next)` and runs before every other Nest piece.
- A class middleware implements `NestMiddleware`, can use DI, and is applied in a module's `configure(consumer)`. Libraries such as `helmet` go in `app.use()`.
- With Nest 11 on Express 5, a catch-all route is written `'{*splat}'`.

```typescript
import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    res.setHeader('x-request-id', req.header('x-request-id') ?? randomUUID());
    next();
  }
}
// In AppModule: configure(consumer) { consumer.apply(RequestIdMiddleware).forRoutes('{*splat}'); }
```

> **Remember:** Middleware cannot see Nest metadata such as `@Public()`. A decision that depends on the route belongs in a guard or interceptor.

Full detail: Chapter 23, section 23.15

## 58.14 Custom decorators

- `createParamDecorator()` builds parameter decorators such as `@CurrentUser()`.
- `SetMetadata()` or `Reflector.createDecorator<T>()` builds metadata decorators that guards read, such as `@Public()` and `@Roles()`.
- `applyDecorators()` bundles several decorators into one name.

```typescript
import { ExecutionContext, SetMetadata, applyDecorators, createParamDecorator } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiBearerAuth } from '@nestjs/swagger';

export type AuthUser = { id: string; role: 'DONOR' | 'HOSPITAL' | 'ADMIN' };
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user);
export const Public = () => SetMetadata('isPublic', true);
export const Roles = Reflector.createDecorator<AuthUser['role'][]>();
export const AdminOnly = () => applyDecorators(Roles(['ADMIN']), ApiBearerAuth());
```

> **Common mistake:** Using `@CurrentUser()` on a `@Public()` route. The auth guard skipped the token check, so `request.user` is `undefined` and the handler crashes later. Public routes must not depend on a user.

> **In one line:** Parameter decorators read from the request, metadata decorators label routes for guards, and `applyDecorators` gives a repeated set one name.

Full detail: Chapter 23, section 23.16

## 58.15 The request lifecycle and global binding

- Order: middleware, guards, interceptors (before), pipes, handler, interceptors (after). Exception filters catch anything thrown from the guards onwards.
- Within each kind: global, then controller, then route. Filters run the other way, most specific first.
- Global guards registered with `APP_GUARD` run in the order they are listed: throttler, then authentication, then roles.

```text
request
  -> middleware            app.use(), then consumer.apply()
  -> guards                ThrottlerGuard -> JwtAuthGuard -> RolesGuard
  -> interceptors (in)     timing, cache
  -> pipes                 ValidationPipe, ParseUUIDPipe
  -> handler -> service -> Prisma -> PostgreSQL
  -> interceptors (out)    map, serialise
response      (any throw from guards onwards -> exception filters)
```

| Piece | Question it answers | Example |
|---|---|---|
| Middleware | What raw processing does every request need? | request id, helmet |
| Guard | May this request continue? | JWT check, roles |
| Interceptor | What should wrap the call? | timing, caching |
| Pipe | Is this argument valid, and what type is it? | DTO validation |
| Filter | How should this error look to the client? | JSON error shape |

> **Difference:** **`app.useGlobalGuards(new X())` vs `{ provide: APP_GUARD, useClass: X }`.** Both apply to every route. The `useGlobal*` methods take an instance you create outside the container, so it cannot inject `Reflector` or `ConfigService`, and test modules do not include it. `APP_*` providers are built by the container with full DI and come with `AppModule` in tests.

> **Common mistake:** Listing `RolesGuard` before `JwtAuthGuard`. The roles guard runs while `request.user` is still empty, so every protected route returns 403. Authentication comes before authorisation.

> **In one line:** Middleware, guards, interceptors, pipes, handler, interceptors again, with filters catching every throw on the way.

Full detail: Chapter 23, section 23.17, and Chapter 24, section 24.24

## 58.16 Configuration

- `ConfigModule.forRoot({ isGlobal: true })` loads `.env` into `ConfigService`. `config.getOrThrow('KEY')` fails loudly if a value is missing.
- `registerAs('jwt', () => ({ ... }))` groups related values. A `validate` function checks the whole environment at start-up.
- Commit `.env.example` with fake values, never `.env`.

```typescript
import { ConfigModule } from '@nestjs/config';
import { z } from 'zod';

const Env = z.object({
  DATABASE_URL: z.string().url(),
  JWT_ACCESS_SECRET: z.string().min(32),
  PORT: z.coerce.number().default(3000),
});
export const AppConfig = ConfigModule.forRoot({ isGlobal: true, validate: (env) => Env.parse(env) });
```

> **Common mistake:** Reading `process.env.X` all over the code with no validation. A typo in a variable name shows up as `undefined` on the first real request, perhaps days later. Validate once at start-up so a bad deploy fails before it takes traffic.

> **From the past:** In January 2023 the US mobile carrier **T-Mobile** disclosed that an attacker had used one of its APIs, from around late November 2022, to collect data linked to about 37 million customer accounts before the activity was detected in early January. Each request looked normal. Weeks of unusual volume went unnoticed. Rate limits, structured logs and alerts, switched on by configuration in every environment, are part of security.

> **From the past:** In July 2019 **Capital One** disclosed that an attacker had read data about roughly 100 million people in the United States and 6 million in Canada. A misconfigured web application firewall let the attacker make the server fetch the cloud metadata service, which returned temporary credentials. Those credentials had far more permission than the firewall needed, so they could list and download storage buckets. US regulators later fined the bank $80 million. The lesson for Nest config: give each service only the secrets and permissions it needs, and validate configuration at startup.

Full detail: Chapter 23, section 23.18, and Chapter 24, section 24.19

## 58.17 Prisma in NestJS

- `PrismaService` extends `PrismaClient`, connects in `onModuleInit` and disconnects in `onModuleDestroy`.
- A `@Global()` `PrismaModule` exports it, so the whole app shares **one** connection pool.
- `npx prisma migrate dev --name x` in development, `npx prisma migrate deploy` once per production deploy. Use `$transaction` when writes must succeed or fail together.

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TransfersService {
  constructor(private readonly prisma: PrismaService) {}
  transfer(from: string, to: string, amount: number) {
    return this.prisma.$transaction([                         // both or neither
      this.prisma.wallet.update({ where: { id: from }, data: { balance: { decrement: amount } } }),
      this.prisma.wallet.update({ where: { id: to }, data: { balance: { increment: amount } } }),
    ]);
  }
}
```

> **Common mistake:** Calling `new PrismaClient()` in each service. Every instance opens its own pool, and PostgreSQL soon answers "too many clients already". Inject the single `PrismaService`.

Full detail: Chapter 23, section 23.19, and Chapter 31 (Prisma ORM)

## 58.18 Versioning, Swagger and logging

- `setGlobalPrefix('api')` with URI versioning gives `/api/v1/donors`. Old mobile apps keep `v1` while you build `v2`.
- `@nestjs/swagger` builds an OpenAPI document from controllers and DTOs, with `@ApiProperty()` (or the CLI plugin) and `addBearerAuth()`.
- Use the built-in `Logger` locally. In production use JSON logs with `nestjs-pino`, a request id per line and `redact` for secrets.

```typescript
import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder().setTitle('BloodBridge API').addBearerAuth().build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config)); // /docs
}
```

> **Difference:** **Built-in `Logger` vs pino.** The built-in `Logger` prints coloured text, which is easy to read in a terminal. Pino writes one JSON object per line with fields such as `reqId`, `statusCode` and `responseTime`, which log platforms can search, and it is fast. Use text locally and JSON in production.

> **Remember:** Never log passwords, tokens or full card numbers. Configure `redact` for `req.headers.authorization` and cookie headers.

> **Looking ahead:** OpenAPI files are now read by tools as much as by people. Expect more teams to generate typed Next.js and Flutter clients from them in CI, and to give the same file to AI agents as a tool description. Keep DTO decorators accurate, because a wrong schema breaks generated code, not just the docs page.

Full detail: Chapter 23, sections 23.20 to 23.22, and Chapter 24, section 24.17

## 58.19 Passwords, JWTs and refresh tokens

- Hash passwords with **argon2id** (or bcrypt): one-way, salted and slow on purpose. Never encrypt them.
- A **JWT** is header, payload and signature. It is signed, not encrypted, so never put secrets in it.
- Short **access token** (about 15 minutes) in `Authorization: Bearer`. Long, random **refresh token** stored hashed, sent in an `httpOnly` cookie on web and kept in secure storage on mobile.
- **Rotation:** every refresh issues a new token and revokes the old one. Reuse of a revoked token revokes the whole family.

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}
  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !(await argon2.verify(user.passwordHash, password))) {
      throw new UnauthorizedException('Invalid email or password');  // same message for both
    }
    return { accessToken: await this.jwt.signAsync({ sub: user.id, role: user.role }) };
  }
}
```

> **Difference:** **Access token vs refresh token.** The access token is a JWT checked on every request without a database lookup, so it must expire quickly. The refresh token is an opaque random string used only at `/auth/refresh`. It lives hashed in the database, so it can be revoked at logout or when theft is detected.

> **Common mistake:** Signing JWTs with a short secret such as `"secret"` copied from a tutorial. Anyone who guesses it can forge an admin token. Use a random value of at least 32 bytes from the environment, and check the issuer and expiry when verifying.

> **Looking ahead:** Apple, Google and Microsoft have backed **passkeys**, login with a device-bound key instead of a password. Expect more apps to offer passkey login next to email and password, with the server checking WebAuthn responses and then issuing the same JWTs. Learn the WebAuthn flow now, because your token and guard code will stay the same.

Full detail: Chapter 24, sections 24.2 to 24.6

## 58.20 Roles, `@CurrentUser()` and ownership checks

- A global `JwtAuthGuard` sets `request.user`. A global `RolesGuard` compares `user.role` with `@Roles([...])`.
- Scope every query by the owner: `where: { id, donorId: user.id }`. Return 404 so attackers cannot tell which ids exist.
- This prevents **IDOR** (insecure direct object reference): changing an id in the URL to reach someone else's record.

```typescript
import { Controller, Get, NotFoundException, Param, ParseUUIDPipe } from '@nestjs/common';
import { AuthUser, CurrentUser, Roles } from '../common/decorators';
import { PrismaService } from '../prisma/prisma.service';

@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly prisma: PrismaService) {}
  @Get(':id') @Roles(['DONOR'])
  async findMine(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    const appt = await this.prisma.appointment.findFirst({ where: { id, donorId: user.id } });
    if (!appt) throw new NotFoundException();        // missing or not yours: same answer
    return appt;
  }
}
```

> **From the past:** In November 2018 the journalist **Brian Krebs** reported that an API behind the **US Postal Service** website let any logged-in user look up account details of other users, affecting about 60 million accounts. The callers were authenticated. The API did not check whether the data belonged to them. Authentication tells you who is calling. Only an ownership check tells you whether they may see this record.

> **Real-world example:** A hospital system could let patients, doctors and lab staff use one API. `RolesGuard` keeps patients away from `/lab/results/upload`. The ownership check does the finer work: a patient reads `GET /results/:id` only where `patientId = user.id`, and a doctor only when an appointment links them to that patient. Every refused read is logged for the audit trail.

> **Remember:** Updates and deletes need the same owner-scoped `where`. Use `updateMany` or `deleteMany` with `{ id, ownerId }` and check the returned `count`.

Full detail: Chapter 24, sections 24.7 and 24.8

## 58.21 Uploads, email, scheduled tasks and queues

- Uploads: `FileInterceptor('photo')` with `ParseFilePipe` validators for size and type. Store files in S3-style storage, not on the API disk.
- Email goes through a queue, with Nodemailer over SMTP or a provider's API. Mailpit catches emails locally.
- `@Cron('0 3 * * *')` from `@nestjs/schedule` runs in **every** instance. BullMQ jobs live in Redis and are taken by one worker, with retries.
- Make jobs **idempotent** and give them a `jobId`, because a retry may repeat work.

```typescript
import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Job, Queue } from 'bullmq';

@Injectable()
export class AlertsProducer {
  constructor(@InjectQueue('alerts') private readonly queue: Queue) {}
  notify(requestId: string) {
    return this.queue.add('match', { requestId }, { jobId: `match-${requestId}`, attempts: 5,
      backoff: { type: 'exponential', delay: 2000 } });
  }
}
@Processor('alerts')
export class AlertsConsumer extends WorkerHost {
  async process(job: Job<{ requestId: string }>) { console.log('match donors', job.data.requestId); }
}
```

> **Difference:** **`@Cron` vs a BullMQ job.** `@Cron` is a timer inside each process, with no retries and no history, and it runs once per instance. A BullMQ job is stored in Redis, survives restarts, retries with back-off and is processed by exactly one worker. Use `@Cron` for light single-instance tasks and queues for work that must happen once and reliably.

> **Common mistake:** Saving uploads to the container's disk. The files vanish at the next deploy and other instances cannot see them. Use object storage and keep only the key in PostgreSQL.

> **Real-world example:** A food delivery app like foodpanda could answer "order placed" in about 100 ms and queue the slow work: one job tells the restaurant, one finds a rider and one emails the receipt. If the email provider is down, only the email job retries, and the rider search is not delayed.

Full detail: Chapter 24, sections 24.9 to 24.12

## 58.22 Caching, rate limiting, security headers and health checks

- **Cache-aside** with `@nestjs/cache-manager` and Redis: read the cache, on a miss read the database and `set` with a TTL. Delete the key when the data changes.
- `@nestjs/throttler`: global `ThrottlerGuard`, `@Throttle()` for login and OTP routes, `@SkipThrottle()` for health checks, Redis storage for several instances and `trust proxy` behind a load balancer.
- `helmet()` for headers, `enableCors({ origin: [...] })` for known sites only, and a body size limit.
- `@nestjs/terminus`: `/health/live` checks only the process, `/health/ready` checks PostgreSQL and Redis.

```typescript
import { Module } from '@nestjs/common';
import { ThrottlerModule, minutes, seconds } from '@nestjs/throttler';

@Module({
  imports: [ThrottlerModule.forRoot([
    { name: 'short', ttl: seconds(1), limit: 5 },     // bursts
    { name: 'long', ttl: minutes(1), limit: 100 },    // steady use
  ])],
})
export class AppModule {}   // login route: @Throttle({ long: { limit: 5, ttl: minutes(15) } })
```

> **Difference:** **Liveness vs readiness.** Liveness asks "is the process stuck and in need of a restart?" and checks nothing external. Readiness asks "should this instance get traffic now?" and checks the database and Redis. If PostgreSQL is down, readiness fails and traffic stops, but liveness passes, because restarting the API would not fix the database.

> **Remember:** Current `cache-manager` versions take TTLs in **milliseconds**. `60_000` is one minute, and `60` is 60 ms.

> **Real-world example:** A university LMS gets a spike when results are published. It could cache each student's `GET /results/:semester` summary for a few minutes, throttle the login route against password guessing, and rely on readiness checks so the load balancer skips any instance that has lost its database.

Full detail: Chapter 24, sections 24.13 to 24.16

## 58.23 Testing: unit and end-to-end

- **Unit tests** build a module with `Test.createTestingModule()`, the real class and fakes for its dependencies.
- Guards are tested with a fake `ExecutionContext` and a mocked `Reflector`.
- **E2E tests** boot the real app with `configureApp()` and call it with supertest against a separate, reset test database.

```typescript
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { DonorsService } from './donors.service';

it('throws 404 for a missing donor', async () => {
  const prisma = { donor: { findUnique: jest.fn().mockResolvedValue(null) } };
  const moduleRef = await Test.createTestingModule({
    providers: [DonorsService, { provide: PrismaService, useValue: prisma }],
  }).compile();
  await expect(moduleRef.get(DonorsService).findOne('x')).rejects.toBeInstanceOf(NotFoundException);
});
```

> **Difference:** **Unit test vs e2e test.** A unit test checks one class with fakes, runs in milliseconds and points at the broken line. An e2e test sends real HTTP requests through guards, pipes, filters and a real database, so it is slower but proves the pieces fit. Write many unit tests for business rules and e2e tests for auth, validation and the main journeys.

> **From the past:** In early 2021 the security firm **Pen Test Partners** reported that **Peloton**'s API returned some profile data, such as age, gender and city, to requests with no authentication, even for users with private profiles. The full fix came months after the first report. An e2e test that calls every route without a token and expects 401, except on public routes, catches this class of bug before release.

> **Common mistake:** Pointing e2e tests at the development database. The reset step wipes your data, and leftover rows make tests pass or fail at random. Use a separate database, set by `.env.test`.

Full detail: Chapter 24, sections 24.20 and 24.21

## 58.24 Docker and performance

- A **multi-stage** Dockerfile builds in one stage and copies only `dist`, production `node_modules` and Prisma files into a small final image that runs as a non-root user.
- Run `npx prisma migrate deploy` as a separate step per deploy. One image can run both the API and a BullMQ worker.
- Measure with `npx autocannon` before optimising. Indexes, fewer queries (no N+1), caching and compression usually help most.

```dockerfile
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build && npm prune --omit=dev

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
USER node
CMD ["node", "dist/main.js"]
```

> **Difference:** **Express adapter vs Fastify adapter.** Express is the default, with the most middleware and examples. Fastify has a faster router and JSON serialiser and usually serves more requests per second, but it needs its own plugins (`@fastify/helmet`, `@fastify/compress`) and a different request object. Switch only when a load test shows the framework is the bottleneck. Usually the database is.

> **Remember:** Build the image once per commit and promote the same tag from staging to production. Only environment variables change between environments.

> **Looking ahead:** Node.js can now strip TypeScript types and run `.ts` files directly, but type stripping does not emit decorator metadata, so Nest apps still need a real compiler. Expect faster compilers such as SWC, already available through `nest start --builder swc`, to become the normal choice. Know what `emitDecoratorMetadata` does, so you can judge which tools are safe for Nest.

Full detail: Chapter 24, sections 24.22 and 24.23

## NestJS revision cheat sheet

| Goal | Code or command |
|---|---|
| New project / feature | `npx @nestjs/cli@latest new api --strict` · `nest g resource donors` |
| Share a provider | `exports: [X]` in its module, `imports: [ThatModule]` where used |
| Inject by token | `{ provide: TOKEN, useValue: v }` + `@Inject(TOKEN)` |
| Provider from config | `{ provide: X, inject: [ConfigService], useFactory: (c) => ... }` |
| Validate input | `new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` |
| Optional-field DTO | `class UpdateDto extends PartialType(CreateDto) {}` |
| Check an id | `@Param('id', ParseUUIDPipe) id: string` |
| Expected error | `throw new NotFoundException('Donor not found')` |
| Global piece with DI | `{ provide: APP_GUARD, useClass: X }` (also `APP_INTERCEPTOR`, `APP_FILTER`, `APP_PIPE`) |
| Read route metadata | `reflector.getAllAndOverride(KEY, [ctx.getHandler(), ctx.getClass()])` |
| Logged-in user | `@CurrentUser() user: AuthUser` |
| Prevent IDOR | `findFirst({ where: { id, ownerId: user.id } })`, 404 if null |
| Middleware everywhere | `consumer.apply(Mw).forRoutes('{*splat}')` |
| Config value | `config.getOrThrow<string>('DATABASE_URL')` |
| Hash / check password | `argon2.hash(pw, { type: argon2.argon2id })` · `argon2.verify(hash, pw)` |
| Queue a job | `queue.add('name', data, { jobId, attempts: 5 })` |
| Cache a value | `cache.set(key, value, 60_000)` (milliseconds) |
| Tighter rate limit | `@Throttle({ long: { limit: 5, ttl: minutes(15) } })` |
| Unit test | `Test.createTestingModule({ providers: [X, { provide: Y, useValue: fake }] })` |

```text
Lifecycle:  middleware -> guards -> interceptors(in) -> pipes -> handler
            -> interceptors(out) -> response;  throws -> exception filters
Guards:     Throttler -> JwtAuth -> Roles   (APP_GUARD order matters)
Status:     400 bad input  401 no/bad token  403 wrong role
            404 missing or not yours  409 duplicate  422 rule broken
            429 too many requests  500 bug  503 dependency down
```

## Chapter summary

- NestJS adds modules, dependency injection, decorators and fixed extension points on top of Express or Fastify.
- Providers are private to their module until exported, are singletons by default, and can be swapped by token with custom providers.
- DTOs with `class-validator` and a global `ValidationPipe` using `whitelist` reject bad input and stop mass assignment.
- The lifecycle is fixed: middleware, guards, interceptors, pipes, handler, interceptors, with filters for errors. Global pieces that need DI use `APP_*` tokens.
- Production auth uses argon2id, short JWT access tokens, rotated hashed refresh tokens, a default-deny global guard, roles and owner-scoped queries.
- Slow or unreliable work goes to idempotent BullMQ jobs. Caching, throttling, helmet, CORS, health checks and JSON logs make the API safe to run. Unit tests swap providers for fakes, e2e tests run the real app on a test database, and a multi-stage image with separate migrations ships it.

## Key terms

| Term | Simple meaning |
|---|---|
| Module | A class that groups a feature's controllers and providers |
| Provider | Anything the DI container can create and inject |
| Token | The key used to find a provider: a class, string or symbol |
| Dynamic module | A module configured with options, such as `forRoot()` |
| DTO | A class describing the shape and rules of input |
| Pipe | Validates or converts one handler argument |
| Guard | Decides whether a request may reach the handler |
| Interceptor | Wraps the handler call, before and after |
| Exception filter | Turns a thrown error into an HTTP response |
| `Reflector` | Helper that reads metadata set by decorators |
| Mass assignment | A client setting fields it should not, through extra body fields |
| IDOR | Reaching another user's record by changing an id |
| Refresh token rotation | A new refresh token at every refresh, with the old one revoked |
| Idempotent job | A job that gives the same result if it runs twice |
| Liveness / readiness | "Is the process alive?" / "Can it serve traffic now?" |

## Exercises

1. Without looking, draw the request lifecycle and place a request id middleware, a JWT guard, a timing interceptor, `ValidationPipe` and a Prisma error filter on it. Check against section 58.15.
2. Create a `PharmaciesModule` for Pillpoint with `nest g resource`, inject its service into a new `SearchModule`, then remove the export and read the error Nest prints.
3. Write a `CreateMedicineDto` with a name, a price and a nested array of `{ pharmacyId, stock }`. Show with three `curl` requests that unknown fields, wrong types and bad nested items are rejected.
4. Add a global `JwtAuthGuard` with `@Public()`, then write an e2e test that calls every route without a token and expects 401 except on public routes.
5. Build `RolesGuard` with `Reflector.createDecorator<Role[]>()` and unit-test three cases: no roles required, the right role and the wrong role.
6. Add an ownership check to `GET /appointments/:id` and an e2e test where user B asks for user A's appointment and gets 404.
7. Move "send donor alerts" into a BullMQ queue with a `jobId`, five attempts and exponential back-off. Stop the worker mid-job and show the job is retried after a restart.
8. Add cache-aside with Redis to "pharmacies near me", delete the key when stock changes, and compare `autocannon` results before and after.
9. Build the multi-stage image, run the API and a worker from it with `docker compose`, and make the readiness check fail by stopping PostgreSQL.

## Interview questions

> **Interview:** What does NestJS give you that Express does not?

Express gives routing and middleware but leaves structure to you. NestJS adds modules to group features, a dependency injection container that builds and shares services, decorators for routes and metadata, and fixed extension points: pipes for validation, guards for access, interceptors for wrapping calls and filters for errors. It still runs on Express or Fastify underneath. Every Nest project therefore looks alike, which helps teams, and services are easy to test because their dependencies can be swapped.

> **Interview:** How does dependency injection work in NestJS?

Each `@Injectable()` class is registered in a module under a token, usually the class itself. With `emitDecoratorMetadata`, TypeScript records the constructor's parameter types, and Nest reads them to know what each class needs. At start-up the container builds the graph in dependency order and creates one instance of each provider by default. For interfaces, constants or factories you use custom providers and `@Inject(TOKEN)`. Because the container decides what is passed in, tests can provide fakes without changing the class.

> **Interview:** Explain the NestJS request lifecycle.

A request passes middleware, then guards, then interceptors before the handler, then pipes on the arguments, then the handler, then the interceptors again on the way out. Within each kind, global pieces run before controller pieces, which run before route pieces. If anything throws from the guards onwards, exception filters turn it into a response, the most specific filter first. This order explains common bugs, such as a pipe being unable to block an anonymous caller, or a roles guard failing because it was registered before the authentication guard.

> **Interview:** What is the difference between a guard, an interceptor and a pipe?

A guard answers "may this request continue?" and returns true or throws, so it is used for authentication and roles. A pipe works on one argument and validates or converts it, like `ParseUUIDPipe` or `ValidationPipe`. An interceptor wraps the whole handler call with RxJS, so it can run code before and after, change the result, add a timeout or return a cached value without calling the handler. Choosing between them comes down to which question the code answers.

> **Interview:** What is the difference between `app.useGlobalGuards()` and an `APP_GUARD` provider?

`app.useGlobalGuards(new X())` takes an instance created by hand in `main.ts`, outside the container, so the guard cannot receive injected dependencies such as `Reflector` or `ConfigService`, and test modules do not include it. An `APP_GUARD` provider is created by the container, so it can inject anything, and it comes with `AppModule` in tests. I use `APP_*` providers for anything with dependencies and keep `useGlobalPipes(new ValidationPipe())` in a shared setup function that tests also call.

> **Interview:** How do you validate input in NestJS, and why does `whitelist` matter?

I define DTO classes with `class-validator` decorators and register `ValidationPipe` globally with `whitelist`, `forbidNonWhitelisted` and `transform`. The pipe turns JSON into a DTO instance, validates it and answers 400 with messages, so the handler sees only valid data. `whitelist` strips properties the DTO does not declare and `forbidNonWhitelisted` rejects them. Without it a client could add a field such as `role` and have it written to the database, which is mass assignment. Nested objects also need `@ValidateNested()` and `@Type()`.

> **Interview:** How would you design authentication for a NestJS API used by a web app and a Flutter app?

I would hash passwords with argon2id and issue a JWT access token of about 15 minutes with the user id and role. The refresh token would be a random opaque string stored hashed in the database, sent as an `httpOnly`, `Secure`, `SameSite` cookie to the web app and kept in secure storage on Flutter. Each refresh rotates the token, and reuse of a revoked token revokes the whole family. A global `JwtAuthGuard` protects every route by default, `@Public()` opens the few that must be open, and login and refresh routes get strict rate limits.

> **Interview:** What is IDOR and how do you prevent it in NestJS?

IDOR, insecure direct object reference, happens when a logged-in user changes an id in a request and reaches another user's data, because the API checked who they are but not whether the record is theirs. I scope every query by the owner, for example `findFirst({ where: { id, patientId: user.id } })`, and return 404 when nothing comes back, so attackers cannot learn which ids exist. Updates and deletes use the same scoped `where`. I also use UUIDs rather than sequential ids, and write e2e tests where user B asks for user A's record.

> **Interview:** When would you use a BullMQ queue instead of doing the work in the request or using `@Cron`?

I use a queue when work is slow, calls an unreliable outside service or must be retried, such as push notifications to hundreds of donors. The request only adds a job and returns quickly, and a worker processes it with retries and back-off, even after a restart, because the job is stored in Redis. `@Cron` runs inside every instance with no retries, so with three instances a nightly task runs three times. I keep jobs idempotent and set a `jobId` so duplicates and retries do not repeat side effects.

> **Interview:** How do you handle errors consistently in a NestJS API?

Services throw built-in HTTP exceptions or custom subclasses for expected cases, such as `NotFoundException` or a `ConflictException` for duplicates. A global `@Catch()` filter registered with `APP_FILTER` turns every error into one JSON shape with a status, a message, an error code and the request id. It maps Prisma errors such as P2002 to 409 and P2025 to 404, and logs every 500 with full detail while the client sees only a generic message. Internal details stay hidden and errors are easy to find in the logs.

> **Interview:** How do you test a NestJS service and a NestJS API?

For a service I build a testing module with `Test.createTestingModule()`, provide the real service and replace dependencies such as `PrismaService` with `useValue` fakes made from `jest.fn()`, then check results and thrown exceptions. Guards are tested with a fake `ExecutionContext` and a mocked `Reflector`. For the API I write supertest e2e tests that boot the real `AppModule` with the same `configureApp()` as `main.ts`, against a separate test database reset before the run. E2E tests cover auth, validation, ownership and the main journeys, and unit tests cover business rules.

> **Interview:** What are request-scoped providers, and why are they usually avoided?

A request-scoped provider, `Scope.REQUEST`, is created again for every request, so it can hold request data such as the current user or tenant. The scope spreads upwards: every controller and service that injects it also becomes request-scoped, so large parts of the object graph are rebuilt per request, which costs memory and time. Usually it is simpler and faster to keep singletons and pass the user or tenant id as a method argument from the controller. I use request scope only when a library truly needs per-request state.
