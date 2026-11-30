# Chapter 24: NestJS in Production: Authentication, Security, Files and Testing

In Chapter 23 you built a NestJS API that works: modules, controllers, services, DTOs, validation, Prisma and Swagger. "Works on my laptop" is the first half of backend engineering. The second half is everything that happens when real people, real attackers and real traffic arrive. Users must log in, and their passwords must survive a database leak. A donor must not be able to read another donor's medical history by changing a number in a URL. Profile photos must be uploaded without filling the server's disk. Emails must still be sent when the email provider is slow. A bot must not be able to try ten thousand passwords a minute. And when something breaks at 2 a.m., the logs must tell you what happened.

This chapter takes the BloodBridge API from Chapter 23 and makes it production-ready, one layer at a time. Every section adds one real feature with complete, runnable code, explains which file it lives in and how it connects to the rest, and points out the mistakes that cause real security incidents. You finish with a Dockerised API, a test suite that runs against a real PostgreSQL database, and a checklist you can apply to NOX, Pillpoint or any client project.

The code targets the current NestJS major version (NestJS 12 at the time of writing). Almost everything also works unchanged on NestJS 11; where a version matters, a **Note** box says so. The examples use a CommonJS project with Jest, which is what `nest new` still generates when you choose CommonJS.

**What you will learn in this chapter**

- How to store passwords safely with argon2 or bcrypt, and why hashing is not encryption
- What a JSON Web Token (JWT) contains, how it is signed and how it is verified
- Authentication with `@nestjs/jwt`, with a custom guard and with Passport (local and JWT strategies)
- Access and refresh tokens, refresh token rotation and reuse detection
- Guards for authentication and roles (RBAC), `@Public()` and `@Roles()` decorators, and a `@CurrentUser()` decorator
- Ownership checks that prevent IDOR (insecure direct object reference) attacks
- File uploads with Multer: validation of type and size, memory vs disk storage, uploading to S3 or Cloudinary, presigned URLs
- Sending emails, scheduled tasks with `@nestjs/schedule` and background jobs with BullMQ and Redis
- Caching with `@nestjs/cache-manager` and Redis
- Rate limiting with `@nestjs/throttler`, security headers with helmet, and CORS
- Health checks with `@nestjs/terminus` and graceful shutdown
- Structured logging with pino and a clear error-handling strategy
- Unit tests with mocked providers and end-to-end tests with supertest and a test database
- Dockerising a NestJS app, environment-specific configuration, and performance with the Fastify adapter and compression

> **Analogy:** Think of your API as an office building. **Authentication** is the reception desk checking your ID card. **Authorisation** is the colour of your access badge: staff may enter the server room, visitors may not. **Ownership checks** are locker keys: even staff can open only their own locker. **Rate limiting** is the guard who stops someone pushing through the revolving door a hundred times a minute. **Queues** are the mailroom: you drop a parcel off and leave, and the mailroom delivers it later. **Health checks** are the fire alarm panel showing which floors are fine. **Logs** are the CCTV recordings. We will return to this building throughout the chapter.

## 24.1 From "it works" to "production-ready"

A production-ready API is one you can safely expose to the internet and leave running. That means it is secure, observable, testable and deployable.

| Quality | What it means | Sections |
|---|---|---|
| **Secure** | Only the right people can do the right things; attackers are slowed down and secrets never leak | 24.2–24.8, 24.14, 24.15 |
| **Reliable** | Slow work happens in the background, failures are retried, the app shuts down cleanly | 24.10–24.12, 24.16 |
| **Fast** | Repeated reads come from a cache; the HTTP layer is efficient | 24.13, 24.23 |
| **Observable** | You can see what is happening and why it failed | 24.16–24.18 |
| **Tested** | Changes do not silently break old behaviour | 24.20, 24.21 |
| **Deployable** | The same image runs on your laptop, in CI and in production | 24.19, 24.22 |

### The project after this chapter

This is the BloodBridge API from Chapter 23 with the new folders this chapter adds. Do not create everything now; each section creates its own files.

```text
bloodbridge-api/
├── prisma/
│   ├── schema.prisma          # models: User, Donor, BloodRequest, RefreshToken...
│   └── migrations/
├── src/
│   ├── main.ts                # bootstrap: helmet, CORS, pipes, shutdown hooks
│   ├── app.module.ts          # root module: imports every feature module
│   ├── config/
│   │   └── env.schema.ts      # Zod schema that validates environment variables
│   ├── prisma/                # PrismaService (Chapter 23)
│   ├── common/
│   │   ├── decorators/        # @Public(), @Roles(), @CurrentUser()
│   │   ├── guards/            # JwtAuthGuard, RolesGuard
│   │   └── filters/           # AllExceptionsFilter
│   ├── auth/                  # register, login, refresh, logout
│   ├── users/
│   ├── donors/                # CRUD from Chapter 23 + ownership checks
│   ├── uploads/               # Multer + S3
│   ├── mail/                  # MailService + email queue processor
│   ├── jobs/                  # scheduled tasks (cron)
│   └── health/                # /health endpoints (Terminus)
├── test/
│   ├── auth.e2e-spec.ts       # end-to-end tests against a test database
│   └── jest-e2e.json
├── Dockerfile
├── docker-compose.yml         # api + worker + postgres + redis
├── .env.example
└── package.json
```

### Installing everything at once

You can install packages section by section, but here is the full list so you can see the whole picture.

```bash
# Authentication
npm install @nestjs/jwt argon2 cookie-parser
npm install @nestjs/passport passport passport-local passport-jwt   # only for section 24.5
npm install -D @types/cookie-parser @types/passport-local @types/passport-jwt

# Files and email
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner nodemailer
npm install -D @types/multer @types/nodemailer

# Background work
npm install @nestjs/schedule @nestjs/bullmq bullmq

# Caching and rate limiting
npm install @nestjs/cache-manager cache-manager @keyv/redis keyv cacheable
npm install @nestjs/throttler

# Security headers, health, logging, performance
npm install helmet compression @nestjs/terminus nestjs-pino pino-http
npm install -D pino-pretty

# Testing (Jest is already installed by nest new)
npm install -D supertest @types/supertest
```

> **Note:** `@nestjs/platform-express` already contains Multer, so file uploads need no extra package apart from the `@types/multer` type definitions.

> **In one line:** Production-ready means secure, reliable, observable, tested and deployable, and each of those is a concrete set of code and configuration you can add one piece at a time.

> **From the past:** In March 2017 the Apache Struts project fixed a serious flaw in its Java web framework and published a patch. The credit bureau **Equifax** ran its online dispute portal on Struts and did not apply the patch for months. Attackers used the known flaw to get in and stole personal data, including US Social Security numbers, for about 147 million people. The company's chief executive left soon after the breach became public. The attack needed no new trick, only a known bug that nobody had patched. For a NestJS app the same habit applies: run `npm audit`, turn on Dependabot (Chapter 34) and update dependencies on a schedule, not only when something breaks.

## 24.2 Storing passwords: hashing with argon2 and bcrypt

Before anyone can log in, you must store something that lets you check their password later. The only safe answer is a **password hash**.

> **The problem it solved:** Early web apps stored passwords as plain text. When the database leaked, every password leaked, and because people reuse passwords, attackers could log in to their email and bank accounts too. Developers then switched to fast hashes such as MD5 and SHA-1. These turned out to be almost as bad: a modern GPU computes billions of MD5 hashes per second, so attackers simply hash every common password and compare. **bcrypt** (Niels Provos and David Mazières, 1999) solved this with a hash that is deliberately slow and has an adjustable cost. **Argon2** won the Password Hashing Competition in 2015 and adds memory-hardness: each guess needs a lot of RAM, which makes GPU and custom-hardware attacks expensive. Today OWASP recommends Argon2id first, with bcrypt as an acceptable alternative.

### Hashing, encryption and encoding

These three words are often confused, and confusing them causes security bugs.

| Operation | Reversible? | Needs a key? | Example | Use it for |
|---|---|---|---|---|
| **Encoding** | Yes, by anyone | No | Base64, URL encoding | Making data safe to transport, never for secrecy |
| **Encryption** | Yes, with the key | Yes | AES-256-GCM | Data you must read back later (API keys of clients, medical notes) |
| **Hashing** | No | No (a salt is not a key) | SHA-256, bcrypt, Argon2 | Checking a value without storing it (passwords, tokens) |

> **Difference:** **Encryption vs hashing.** Encryption is a locked box: whoever has the key can open it and read the original. Hashing is a fingerprint: you can check whether a finger matches it, but you can never rebuild the finger from the print. You never need to read a user's password back, only to check it, so passwords are hashed, not encrypted.

### Salt and cost

A **salt** is a random value generated for every password and stored next to the hash. Two users with the password `Lahore123` get completely different hashes, so an attacker cannot crack all of them at once with a pre-computed table (a "rainbow table"). Both argon2 and bcrypt create the salt for you and put it inside the output string.

The **cost** (work factor) controls how slow one hash is. You want about 50–300 milliseconds per hash on your server: unnoticeable at login, very expensive for an attacker who must try billions of guesses.

```text
An argon2id hash string (one line in the database):

$argon2id$v=19$m=65536,t=3,p=4$c2FsdHNhbHQ$5Xh3...Qk
 │         │    │       │   │   │            │
 algorithm │    memory  │   │   salt         hash
           │    (KiB)   │   parallelism
        version       iterations (time cost)
```

### Argon2 in a NestJS service

```typescript
// src/auth/password.service.ts
import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

@Injectable()
export class PasswordService {
  // argon2.hash generates a random salt and returns one self-describing string
  hash(plain: string): Promise<string> {
    return argon2.hash(plain, {
      type: argon2.argon2id, // the recommended variant
      memoryCost: 19456,     // 19 MiB, the OWASP minimum for argon2id
      timeCost: 2,           // iterations
      parallelism: 1,
    });
  }

  // verify reads the salt and parameters from the stored hash itself
  verify(hash: string, plain: string): Promise<boolean> {
    return argon2.verify(hash, plain);
  }

  // true when the stored hash used weaker settings than today's
  needsRehash(hash: string): boolean {
    return argon2.needsRehash(hash, { memoryCost: 19456, timeCost: 2 });
  }
}
```

### bcrypt as an alternative

```typescript
// src/auth/password.bcrypt.ts (alternative to PasswordService above)
import * as bcrypt from 'bcrypt'; // npm install bcrypt && npm install -D @types/bcrypt

const COST = 12; // each +1 doubles the time; 12 is a common choice today

export const hashPassword = (plain: string) => bcrypt.hash(plain, COST);
export const checkPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);
```

> **Difference:** **argon2 vs bcrypt.** Both are slow, salted password hashes and both are acceptable. Argon2id is newer and memory-hard, so it resists GPU attacks better, and it is the first recommendation of OWASP. bcrypt is older, available everywhere, and has one limit: it only uses the first 72 bytes of the password. Choose argon2id for new projects; keep bcrypt in an existing project rather than migrating for no reason.

> **Common mistake:** Hashing passwords with `crypto.createHash('sha256')`. SHA-256 is a good hash for files and tokens but a terrible password hash because it is designed to be fast. Always use argon2 or bcrypt for passwords.

> **Common mistake:** Returning the `passwordHash` field from the API. A `findUnique` that returns the whole user object and sends it straight to the client leaks the hash. Use Prisma `select` or `omit` to leave it out (Chapter 31), or map the user to a response DTO.

> **Tip:** When a user logs in successfully and `needsRehash` returns `true`, hash the password again with the new settings and save it. This upgrades old hashes gradually without forcing anyone to reset their password.

> **In one line:** Store passwords only as slow, salted hashes (argon2id or bcrypt), so a stolen database does not reveal anyone's password.

> **From the past:** In 2012 about 6.5 million password hashes from **LinkedIn** were posted on a hacker forum. LinkedIn had stored them with SHA-1 and no salt, so identical passwords had identical hashes, and attackers cracked a large share of them very quickly. In 2016 it emerged that the 2012 breach was much larger, with more than 100 million accounts, and the cracked passwords were used to break into accounts on other sites where people had reused them. LinkedIn moved to salted, slow hashing afterwards. The lesson is the one this section teaches: a fast, unsalted hash barely slows an attacker down, while argon2id or bcrypt with a unique salt makes every single guess expensive.

## 24.3 JSON Web Tokens: what is inside a token

After login, the server must remember who the user is on every later request. HTTP is stateless (Chapter 2), so the client must send some proof with every request.

> **The problem it solved:** The classic approach is a **session**: the server stores "session 8f3a belongs to user 42" in memory or a database and gives the browser a cookie with `8f3a`. This works well for one server and one website, but it is awkward when you have several API servers (they all need the session store), mobile apps (which do not handle cookies as naturally as browsers), and several services that each need to know who the user is. **JSON Web Tokens** (standardised as RFC 7519 in 2015) put the user's identity inside a signed token. Any server that knows the key can verify the token without looking anything up.

### The three parts

A JWT is three Base64URL-encoded pieces joined by dots: `header.payload.signature`.

```text
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1XzQyIiwicm9sZSI6IkRPTk9SIn0.Xb3...
└────────────── header ─────────────┘ └──────────── payload ─────────────┘ └ sig ┘

header    {"alg":"HS256","typ":"JWT"}            how it was signed
payload   {"sub":"u_42","role":"DONOR",          the claims: who and what
           "iat":1767000000,"exp":1767000900}
signature HMAC-SHA256(header + "." + payload, secret)
```

| Claim | Meaning | Example |
|---|---|---|
| `sub` (subject) | Who the token is about, normally the user id | `"u_42"` |
| `iat` (issued at) | When it was created, in seconds since 1970 | `1767000000` |
| `exp` (expires) | When it stops being valid | `1767000900` (15 minutes later) |
| `iss` (issuer) | Who created it | `"bloodbridge-api"` |
| `aud` (audience) | Who it is meant for | `"bloodbridge-app"` |
| `jti` (JWT id) | A unique id for this token | lets you block one specific token on a deny list |
| Custom claims | Anything small you need on every request | `"role": "DONOR"` |

### Signed, not encrypted

The payload is only Base64URL-encoded. Anyone can decode it. Paste a token into any JWT debugger, or run this:

```bash
# Decode the payload of a JWT (the middle part) in the terminal
echo 'eyJzdWIiOiJ1XzQyIiwicm9sZSI6IkRPTk9SIn0' | base64 -d
# {"sub":"u_42","role":"DONOR"}
```

The **signature** is what makes the token trustworthy. If an attacker changes `"role":"DONOR"` to `"role":"ADMIN"`, the signature no longer matches and the server rejects the token. Only someone with the secret key can produce a valid signature.

> **Warning:** Never put secrets or sensitive personal data in a JWT payload: no passwords, no CNIC numbers, no blood test results. The payload is readable by anyone who holds the token, including browser extensions and log files.

> **Difference:** **HS256 vs RS256.** HS256 uses one shared secret to both sign and verify, so every service that verifies tokens can also create them. RS256 (and ES256) use a key pair: the auth service signs with the private key and every other service verifies with the public key, so a compromised verifier cannot mint tokens. Use HS256 for a single API like BloodBridge; use RS256 or ES256 when several services verify tokens issued by one auth service.

> **Difference:** **Session cookie vs JWT.** A session id is a meaningless random string; the server looks it up on every request, so it can be revoked instantly by deleting the row. A JWT carries its own data and is verified with maths alone, so it is fast and needs no lookup, but it stays valid until it expires. That is why access tokens are kept short-lived and paired with revocable refresh tokens (section 24.6).

> **In one line:** A JWT is a signed, readable note that says "this is user 42, a donor, valid until 10:15", and only the server's key can produce a valid signature.

## 24.4 Authentication with `@nestjs/jwt`

Now we build real login for BloodBridge: register, log in, receive a token, and send the token on every protected request. We start with the approach the NestJS documentation now shows first: `@nestjs/jwt` plus a small guard you write yourself. Section 24.5 shows the same thing with Passport.

> **Difference:** **Authentication vs authorisation.** Authentication answers "who are you?" (reception checks your ID card). Authorisation answers "what are you allowed to do?" (your badge colour, your locker key). A request can be authenticated and still not authorised: a logged-in donor who calls an admin endpoint gets `403 Forbidden`, not `401 Unauthorized`.

| Status | Name | Meaning | Example |
|---|---|---|---|
| `401` | Unauthorized | "I don't know who you are": missing, invalid or expired token | No `Authorization` header |
| `403` | Forbidden | "I know who you are, and the answer is no" | A donor calls `DELETE /admin/users/7` |
| `404` | Not Found | Also used on purpose to hide that a resource exists | A donor asks for another donor's private record (24.8) |

### The data model

Add a `User` model with a role, and a `RefreshToken` model that section 24.6 uses. The Prisma schema is explained fully in Chapter 31.

```text
// prisma/schema.prisma (the parts this chapter adds)

enum Role {
  DONOR
  HOSPITAL
  ADMIN
}

model User {
  id            String         @id @default(uuid())
  email         String         @unique
  passwordHash  String
  role          Role           @default(DONOR)
  createdAt     DateTime       @default(now())
  donor         Donor?
  refreshTokens RefreshToken[]
}

model RefreshToken {
  id         String    @id @default(uuid())
  userId     String
  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  familyId   String                           // all tokens from one login share it
  tokenHash  String    @unique                // SHA-256 of the token, never the token
  expiresAt  DateTime
  revokedAt  DateTime?
  createdAt  DateTime  @default(now())

  @@index([userId])
  @@index([familyId])
}
```

```bash
npx prisma migrate dev --name auth   # creates the tables and regenerates the client
```

> **Note:** With Prisma 7 and the `prisma-client` generator, the client is generated into your source tree (for example `src/generated/prisma`) and you import `PrismaClient`, `Prisma` and enums such as `Role` from that folder. This chapter uses `src/generated/prisma/client`. If your project uses the older `prisma-client-js` generator, import from `@prisma/client` instead. Chapter 31 explains both.

### Environment variables

```ini
# .env (never commit this file; commit .env.example with fake values)
JWT_ACCESS_SECRET=change-me-to-64-random-characters
JWT_ACCESS_TTL_SECONDS=900            # 15 minutes
REFRESH_TOKEN_TTL_SECONDS=2592000     # 30 days (refresh tokens: section 24.6)
```

```bash
# Generate a strong random secret (64 hex characters = 256 bits)
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

> **Warning:** The secret must be long and random. A secret like `secret` or `jwt123` can be brute-forced offline from a single captured token, after which an attacker can sign tokens for any user, including admins.

### Types shared by the auth code

```typescript
// src/auth/auth.types.ts
import type { Request } from 'express';
import type { Role } from '../generated/prisma/client';

// What we put inside the access token
export interface AccessTokenPayload {
  sub: string;  // user id
  role: Role;
}

// What guards attach to the request after verifying the token
export interface AuthUser {
  id: string;
  role: Role;
}

// An Express request that has passed the JwtAuthGuard
export type AuthenticatedRequest = Request & { user: AuthUser };
```

### DTOs

```typescript
// src/auth/dto/register.dto.ts
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class RegisterDto {
  @IsEmail()
  @Transform(({ value }) => String(value).trim().toLowerCase()) // one account per email
  email!: string;

  @IsString()
  @MinLength(10)   // length matters more than symbols
  @MaxLength(128)  // stops someone sending a 10 MB "password" to burn CPU
  password!: string;
}
```

```typescript
// src/auth/dto/login.dto.ts
import { PickType } from '@nestjs/swagger';
import { RegisterDto } from './register.dto';

// Same fields, same validation; Swagger docs stay in sync
export class LoginDto extends PickType(RegisterDto, ['email', 'password'] as const) {}
```

### The auth service

```typescript
// src/auth/auth.service.ts
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { PasswordService } from './password.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AccessTokenPayload } from './auth.types';

@Injectable()
export class AuthService {
  // A real argon2 hash of a random string, used to keep timing equal (see below)
  private readonly dummyHash: Promise<string>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly passwords: PasswordService,
  ) {
    this.dummyHash = this.passwords.hash('dummy-password-for-timing');
  }

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email is already registered');

    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash: await this.passwords.hash(dto.password) },
      select: { id: true, email: true, role: true }, // never return passwordHash
    });
    return { user, accessToken: await this.signAccessToken(user.id, user.role) };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    // Always run one verify, even for unknown emails, so response time does not
    // reveal which emails are registered (user enumeration).
    const ok = await this.passwords.verify(
      user?.passwordHash ?? (await this.dummyHash),
      dto.password,
    );
    if (!user || !ok) throw new UnauthorizedException('Invalid email or password');

    return {
      user: { id: user.id, email: user.email, role: user.role },
      accessToken: await this.signAccessToken(user.id, user.role),
    };
  }

  private signAccessToken(userId: string, role: AccessTokenPayload['role']) {
    const payload: AccessTokenPayload = { sub: userId, role };
    // secret, expiresIn and issuer come from JwtModule.registerAsync in AuthModule
    return this.jwt.signAsync(payload);
  }
}
```

> **Common mistake:** Returning different messages for "email not found" and "wrong password". It looks helpful, but it lets an attacker discover which emails have accounts (useful for phishing and for targeted guessing). Always return one message: "Invalid email or password".

### The guard that checks the token

A **guard** (Chapter 23) runs before the route handler and returns `true` to allow the request or throws to reject it. Our guard reads the `Authorization: Bearer <token>` header, verifies the signature and expiry, and attaches the user to the request.

```typescript
// src/common/decorators/public.decorator.ts
import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
// Marks a route (or a whole controller) as reachable without a token
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
```

```typescript
// src/common/guards/jwt-auth.guard.ts
import {
  CanActivate, ExecutionContext, Injectable, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { AccessTokenPayload, AuthUser } from '../../auth/auth.types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 1. Skip routes marked @Public() on the method or on the controller class
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    // 2. Read the bearer token
    const req = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const [type, token] = req.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) throw new UnauthorizedException();

    // 3. Verify signature, expiry and issuer; attach the user
    try {
      const payload = await this.jwt.verifyAsync<AccessTokenPayload>(token, {
        issuer: 'bloodbridge-api',
      });
      req.user = { id: payload.sub, role: payload.role };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
```

### Wiring it together

```typescript
// src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordService } from './password.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      global: true, // JwtService can be injected anywhere (the global guard needs it)
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          // A number means seconds. Validated as a number in section 24.19.
          expiresIn: config.getOrThrow<number>('JWT_ACCESS_TTL_SECONDS'),
          issuer: 'bloodbridge-api',
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, PasswordService],
  exports: [PasswordService],
})
export class AuthModule {}
```

```typescript
// src/app.module.ts (only the parts related to auth)
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';

@Module({
  imports: [AuthModule /* ConfigModule, PrismaModule, DonorsModule ... */],
  providers: [
    // Registered with APP_GUARD so it can inject JwtService and Reflector.
    // Every route is now protected unless marked @Public(): secure by default.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}
```

```typescript
// src/auth/auth.controller.ts
import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Public } from '../common/decorators/public.decorator';
import type { AuthenticatedRequest } from './auth.types';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK) // login creates nothing, so 200 rather than 201
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('me') // protected by the global guard
  me(@Req() req: AuthenticatedRequest) {
    return req.user; // section 24.7 replaces this with @CurrentUser()
  }
}
```

> **Difference:** **Global guard with `APP_GUARD` vs `@UseGuards()` on each controller.** `@UseGuards(JwtAuthGuard)` protects only the controllers where you remember to add it; forget one and it is public. A global guard protects everything, and you opt routes out with `@Public()`. Forgetting `@Public()` gives a harmless 401 that you notice immediately; forgetting `@UseGuards()` gives a silent security hole. Prefer the global guard.

> **Try it:** Start the API and run the flow with `curl`. Register, copy the `accessToken`, then call `/auth/me` with and without it.

```bash
curl -s -X POST localhost:3000/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"ayesha@example.com","password":"a-long-passphrase"}'

TOKEN='paste-the-accessToken-here'
curl -s localhost:3000/api/v1/auth/me -H "Authorization: Bearer $TOKEN"   # 200 + user
curl -s -i localhost:3000/api/v1/auth/me | head -n 1                      # HTTP/1.1 401
```

> **Common mistake:** Reading the JWT secret with `process.env.JWT_SECRET` at the top of a file, outside any function. In CommonJS that line can run before `ConfigModule` has loaded `.env`, so the secret is `undefined` and you see "secretOrPrivateKey must have a value". Use `registerAsync` with `ConfigService`, as above.

> **Common mistake:** Passing a string from configuration to `expiresIn` and getting the TypeScript error "Type 'string' is not assignable to type 'number | StringValue'". The `jsonwebtoken` types accept a number of seconds or a literal such as `'15m'`. Store the lifetime as a number of seconds and validate it as a number (section 24.19), or validate the string and cast it.

> **In one line:** Log in once with a password, receive a short-lived signed token, and let one global guard verify that token on every request unless a route is explicitly `@Public()`.

> **From the past:** In 2015 the security researcher Tim McLean reported serious flaws in several popular JWT libraries. The JWT header names its own algorithm, and some libraries trusted it. An attacker could set `"alg": "none"`, remove the signature, and the library accepted the forged token as valid. A second trick switched the algorithm from RS256 to HS256, so the server's public key, which anyone may know, was used as the HMAC secret. The libraries were fixed, but the lesson stays: the server decides which algorithm is allowed, never the token. Keep `jsonwebtoken` up to date and pass an explicit `algorithms` list when you verify tokens.

## 24.5 Passport strategies: local and JWT

**Passport** is the most widely used authentication library for Node.js, with hundreds of "strategies" (local username and password, JWT, Google, GitHub, Apple, SAML...). `@nestjs/passport` wraps it in Nest guards. You will meet it in many existing NestJS codebases and tutorials, so you must be able to read and write it.

> **The problem it solved:** Every login method has its own protocol: OAuth redirects for Google, signature checks for JWT, form fields for passwords. Jared Hanson created Passport in 2011 so that Express apps could plug in each method as a separate "strategy" behind one common interface (`passport.authenticate('google')`), instead of hand-writing every protocol.

### How a strategy works

```text
Request ──► AuthGuard('jwt') ──► JwtStrategy
                                   │ 1. extracts the token (from the header)
                                   │ 2. verifies signature + expiry (passport-jwt)
                                   │ 3. calls YOUR validate(payload)
                                   ▼
                    whatever validate() returns becomes req.user
                    (throwing, or returning null, means 401)
```

### The local strategy (email and password)

```typescript
// src/auth/strategies/local.strategy.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthService } from '../auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy, 'local') {
  constructor(private readonly auth: AuthService) {
    // passport-local expects "username" by default; we log in with email
    super({ usernameField: 'email' });
  }

  // Called with the email and password from the request body
  async validate(email: string, password: string) {
    const user = await this.auth.validateCredentials(email, password);
    if (!user) throw new UnauthorizedException('Invalid email or password');
    return user; // becomes req.user
  }
}
```

`validateCredentials` is the login logic from 24.4 split into its own method: it returns `{ id, email, role }` when the password matches and `null` otherwise.

### The JWT strategy

```typescript
// src/auth/strategies/jwt.strategy.ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AccessTokenPayload, AuthUser } from '../auth.types';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,          // expired tokens are rejected (the default)
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      issuer: 'bloodbridge-api',
    });
  }

  // Runs only after the signature and expiry have been verified
  validate(payload: AccessTokenPayload): AuthUser {
    return { id: payload.sub, role: payload.role };
  }
}
```

### Using the strategies

```typescript
// src/auth/auth.controller.ts (Passport version of login)
import { Controller, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Public } from '../common/decorators/public.decorator';
import { AuthService } from './auth.service';
import type { AuthenticatedRequest } from './auth.types';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()                      // skip the global JWT guard...
  @UseGuards(AuthGuard('local')) // ...but run the local strategy instead
  @HttpCode(200)
  @Post('login')
  login(@Req() req: AuthenticatedRequest) {
    return this.auth.issueTokens(req.user); // req.user was set by LocalStrategy
  }
}
```

```typescript
// src/common/guards/jwt-auth.guard.ts (Passport version)
import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    return super.canActivate(context); // runs JwtStrategy
  }
}
```

Register both strategies as providers and import `PassportModule`:

```typescript
// src/auth/auth.module.ts (Passport additions)
import { PassportModule } from '@nestjs/passport';
// ...
@Module({
  imports: [PassportModule, JwtModule.registerAsync({ /* as in 24.4 */ })],
  providers: [AuthService, PasswordService, LocalStrategy, JwtStrategy],
})
export class AuthModule {}
```

> **Difference:** **Custom guard with `JwtService` vs Passport strategies.** Both verify the same JWT and both set `req.user`. The custom guard is about 30 lines you fully understand, with one less dependency. Passport adds a layer of indirection but gives you a common pattern for many login methods, especially social login (Google, Apple, GitHub) through OAuth strategies. Use the custom guard for JWT-only APIs; use Passport when you need social or enterprise login, or when the codebase already uses it.

> **Common mistake:** Forgetting to register `JwtStrategy` in the module's `providers`. The app starts fine, then every protected request fails with "Unknown authentication strategy 'jwt'". A strategy only exists after Nest instantiates it.

> **Real-world example:** In **BloodBridge**, donors log in with email and password, but hospitals asked for "Sign in with Google" for their staff accounts. Adding `passport-google-oauth20` as a third strategy beside `local` and `jwt` let the team support both without touching the donor login. After Google confirms the user, the API issues the same BloodBridge access and refresh tokens, so the rest of the system does not care how the user logged in.

> **In one line:** Passport packages each login method as a strategy whose `validate()` result becomes `req.user`; for plain JWT a small custom guard does the same job.

> **Looking ahead:** In 2022 Apple, Google and Microsoft committed to support **passkeys**, a FIDO Alliance standard built on WebAuthn. A passkey is a key pair: the private key stays on the user's phone or laptop, unlocked with a fingerprint or face, and the server stores only the public key. There is no password to phish, reuse or leak from your database. Expect more web and mobile apps to offer passkeys as the main login, with passwords kept as a fallback for years. In NestJS this is likely to arrive as one more strategy or WebAuthn library beside `local` and `jwt`. What to learn now: public-key signatures and the challenge-and-response idea, and keep hashing passwords properly, because most systems will support both for a long time.

## 24.6 Access and refresh tokens with rotation

A single long-lived token is dangerous: if it is stolen, the thief is "logged in" for weeks and you cannot stop them, because a JWT stays valid until it expires. A single short-lived token is annoying: users must type their password every 15 minutes. The standard solution uses two tokens.

| | Access token | Refresh token |
|---|---|---|
| Purpose | Prove identity on every API call | Get a new access token when the old one expires |
| Lifetime | Short: 5–15 minutes | Long: 7–90 days |
| Format | Signed JWT, verified without the database | Opaque random string, checked against the database |
| Sent to | Every protected endpoint | Only `POST /auth/refresh` and `POST /auth/logout` |
| Revocable? | Not before it expires | Yes, instantly, by marking the row revoked |
| Stored on web | In memory (a JavaScript variable) | `httpOnly`, `Secure` cookie |
| Stored on mobile | In memory | `flutter_secure_storage` (Keychain / Keystore) |

> **Analogy:** The access token is a day visitor badge: cheap to check at every door, useless tomorrow. The refresh token is your employee card kept in your wallet: you show it only at reception to get today's badge, and reception can cancel it the moment you report it lost.

### Rotation and reuse detection

**Rotation** means every refresh returns a *new* refresh token and immediately revokes the old one. **Reuse detection** is the payoff: a revoked refresh token should never be presented again. If it is, either an attacker or the real user is holding a copy that should not exist, so the server revokes the whole **family** (every token descended from that login) and both parties must log in again.

```text
Login ─────────► RT1 (family F)
Refresh RT1 ───► RT1 revoked, RT2 issued (family F)
Refresh RT2 ───► RT2 revoked, RT3 issued (family F)

Attacker stole RT2 earlier and now uses it:
Refresh RT2 ───► RT2 is already revoked  ──►  REUSE DETECTED
                 revoke every token in family F (RT3 too)
                 401 for the attacker, and the real user must log in again
```

### Why refresh tokens are opaque and hashed

The refresh token is 32 random bytes, not a JWT. The server never needs to read data from it; it only needs to look it up. The database stores the **SHA-256 hash** of the token, so a leaked database backup does not contain usable tokens.

> **Difference:** **SHA-256 for refresh tokens vs argon2 for passwords.** Passwords are short and guessable, so they need a slow hash. A refresh token is 256 bits of randomness that nobody can guess, so a fast hash is perfectly safe, and speed matters because you must look the token up by its hash on every refresh. A slow salted hash would also make lookup by hash impossible.

### The token service

```typescript
// src/auth/token.service.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AccessTokenPayload, AuthUser } from './auth.types';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

@Injectable()
export class TokenService {
  private readonly refreshTtlMs: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.refreshTtlMs = config.getOrThrow<number>('REFRESH_TOKEN_TTL_SECONDS') * 1000;
  }

  // Called after login (new family) and after a successful refresh (same family)
  async issue(user: AuthUser, familyId: string = randomUUID()): Promise<TokenPair> {
    const payload: AccessTokenPayload = { sub: user.id, role: user.role };
    const accessToken = await this.jwt.signAsync(payload);

    const refreshToken = randomBytes(32).toString('base64url'); // 256 random bits
    const refreshExpiresAt = new Date(Date.now() + this.refreshTtlMs);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        familyId,
        tokenHash: sha256(refreshToken), // store the hash, never the token
        expiresAt: refreshExpiresAt,
      },
    });
    return { accessToken, refreshToken, refreshExpiresAt };
  }

  async rotate(rawToken: string): Promise<TokenPair> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(rawToken) },
      include: { user: { select: { id: true, role: true } } },
    });
    if (!stored) throw new UnauthorizedException('Invalid refresh token');

    if (stored.revokedAt) {
      // A token we already rotated came back: assume theft
      await this.revokeFamily(stored.familyId);
      throw new UnauthorizedException('Refresh token reuse detected');
    }
    if (stored.expiresAt <= new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    // Revoke only if nobody else revoked it a millisecond ago. If two requests
    // race with the same token, exactly one wins; the other is treated as reuse.
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (count === 0) {
      await this.revokeFamily(stored.familyId);
      throw new UnauthorizedException('Refresh token reuse detected');
    }

    return this.issue(stored.user, stored.familyId);
  }

  // Logout on this device: revoke the token's family
  async revoke(rawToken: string): Promise<void> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(rawToken) },
    });
    if (stored) await this.revokeFamily(stored.familyId);
  }

  // "Log out of all devices", or after a password change
  async revokeAllForUser(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
```

`AuthService.login` and `register` now finish with `return this.tokens.issue({ id: user.id, role: user.role })` instead of signing only an access token, and the Passport `issueTokens(req.user)` from section 24.5 is simply `this.tokens.issue(req.user)`.

### Delivering the refresh token: cookie for web, body for mobile

A browser app (Pillpoint's Next.js frontend) should never let JavaScript touch the refresh token, so it goes in an `httpOnly` cookie. A Flutter app has no cookie jar by default and stores tokens in secure storage, so it receives the token in the JSON body. One controller can support both.

```typescript
// src/main.ts (addition)
import cookieParser from 'cookie-parser';
// ...
app.use(cookieParser()); // fills req.cookies
```

```typescript
// src/auth/auth.controller.ts (refresh and logout)
import { Body, Controller, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { TokenService, TokenPair } from './token.service';

const COOKIE = 'bb_refresh';
const cookieOptions: CookieOptions = {
  httpOnly: true,                 // JavaScript cannot read it (XSS cannot steal it)
  secure: true,                   // only over HTTPS
  sameSite: 'strict',             // not sent on cross-site requests (CSRF protection)
  path: '/api/v1/auth',           // sent only to the auth endpoints
};

@Controller('auth')
export class AuthController {
  constructor(private readonly tokens: TokenService) {}

  @Public()
  @HttpCode(200)
  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Body('refreshToken') bodyToken: string | undefined, // mobile clients
    @Res({ passthrough: true }) res: Response,           // passthrough: we still return JSON
  ) {
    const raw = req.cookies?.[COOKIE] ?? bodyToken;
    if (!raw) throw new UnauthorizedException('Missing refresh token');

    const pair = await this.tokens.rotate(raw);
    return this.send(pair, res, Boolean(req.cookies?.[COOKIE]));
  }

  @Public()
  @HttpCode(204)
  @Post('logout')
  async logout(
    @Req() req: Request,
    @Body('refreshToken') bodyToken: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const raw = req.cookies?.[COOKIE] ?? bodyToken;
    if (raw) await this.tokens.revoke(raw);
    res.clearCookie(COOKIE, cookieOptions);
  }

  @HttpCode(204)
  @Post('logout-all')
  logoutAll(@CurrentUser('id') userId: string) {
    return this.tokens.revokeAllForUser(userId);
  }

  // Web clients get a cookie; mobile clients get the token in the body
  private send(pair: TokenPair, res: Response, viaCookie: boolean) {
    if (viaCookie) {
      res.cookie(COOKIE, pair.refreshToken, { ...cookieOptions, expires: pair.refreshExpiresAt });
      return { accessToken: pair.accessToken };
    }
    return { accessToken: pair.accessToken, refreshToken: pair.refreshToken };
  }
}
```

> **Note:** In a real project the login endpoint needs to know which kind of client is calling, so it can choose cookie or body. A simple rule is a request header such as `X-Client: mobile` sent by the Flutter app; everything else gets a cookie. Keep that decision in one helper like `send()` above.

### The Flutter side

The Flutter app keeps the access token in memory and the refresh token in secure storage. A Dio interceptor (Chapter 20) catches a `401`, refreshes once, and retries the original request.

```dart
// lib/core/network/auth_interceptor.dart
import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class AuthInterceptor extends QueuedInterceptor {
  AuthInterceptor(this._dio, this._storage);

  final Dio _dio;
  final FlutterSecureStorage _storage;
  String? accessToken; // kept in memory only

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    if (accessToken != null) {
      options.headers['Authorization'] = 'Bearer $accessToken';
    }
    handler.next(options);
  }

  @override
  Future<void> onError(DioException err, ErrorInterceptorHandler handler) async {
    final isAuthCall = err.requestOptions.path.contains('/auth/');
    if (err.response?.statusCode != 401 || isAuthCall) return handler.next(err);

    final refresh = await _storage.read(key: 'refresh_token');
    if (refresh == null) return handler.next(err);

    try {
      // A separate Dio without this interceptor, so refresh cannot loop
      final res = await Dio(BaseOptions(baseUrl: _dio.options.baseUrl)).post(
        '/auth/refresh',
        data: {'refreshToken': refresh},
      );
      accessToken = res.data['accessToken'] as String;
      await _storage.write(key: 'refresh_token', value: res.data['refreshToken'] as String);

      final retry = err.requestOptions..headers['Authorization'] = 'Bearer $accessToken';
      return handler.resolve(await _dio.fetch(retry));
    } on DioException {
      await _storage.delete(key: 'refresh_token'); // force the login screen
      return handler.next(err);
    }
  }
}
```

> **Common mistake:** Refreshing from several places at once. If five requests fail with `401` at the same moment and each one calls `/auth/refresh` with the same token, the first rotation succeeds and the other four look like reuse, so the whole family is revoked and the user is logged out. `QueuedInterceptor` in Dio (or a single shared "refresh in progress" promise in a web client) makes the refreshes happen one at a time.

> **Common mistake:** Storing tokens in `localStorage` in a web app. Any XSS bug, or any compromised npm package running on the page, can read `localStorage` and send the tokens to an attacker. Keep the refresh token in an `httpOnly` cookie and the access token in memory.

> **Warning:** When a user changes or resets their password, call `revokeAllForUser`. Otherwise a thief who already holds a refresh token stays logged in even after the victim "secured" the account.

> **Real-world example:** In **NOX**, a field supervisor's phone was stolen. Because the app used short access tokens and rotating refresh tokens, the admin pressed "Sign out all devices" for that account (which calls `revokeAllForUser`), and within 15 minutes the stolen phone lost access to live GPS data and remote lock controls, without affecting any other user.

> **In one line:** Short access tokens limit the damage of theft; rotating, hashed, revocable refresh tokens keep users logged in and let you detect and shut down stolen sessions.

## 24.7 Guards for roles and the `@CurrentUser()` decorator

Authentication tells you *who* the user is. Now you decide *what* they may do. The simplest model is **role-based access control (RBAC)**: each user has a role, and each endpoint lists the roles allowed to call it.

> **The problem it solved:** Before RBAC was formalised (David Ferraiolo and Richard Kuhn at NIST, 1992), systems usually assigned permissions to each individual user. With hundreds of users, nobody knew who could do what, and people kept old permissions when they changed jobs. Grouping permissions into roles ("nurse", "doctor", "admin") made access understandable and auditable.

### A `@Roles()` decorator

```typescript
// src/common/decorators/roles.decorator.ts
import { Reflector } from '@nestjs/core';
import type { Role } from '../../generated/prisma/client';

// Reflector.createDecorator creates a typed metadata decorator
// Usage: @Roles(['ADMIN']) or @Roles(['HOSPITAL', 'ADMIN'])
export const Roles = Reflector.createDecorator<Role[]>();
```

### The roles guard

```typescript
// src/common/guards/roles.guard.ts
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Roles } from '../decorators/roles.decorator';
import type { AuthUser } from '../../auth/auth.types';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Method-level @Roles overrides class-level @Roles
    const required = this.reflector.getAllAndOverride(Roles, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true; // no roles listed: any logged-in user

    const user = context.switchToHttp().getRequest<{ user?: AuthUser }>().user;
    if (user && required.includes(user.role)) return true;

    throw new ForbiddenException('You do not have permission to do this');
  }
}
```

```typescript
// src/app.module.ts (providers)
providers: [
  { provide: APP_GUARD, useClass: JwtAuthGuard }, // 1st: who are you? (sets req.user)
  { provide: APP_GUARD, useClass: RolesGuard },   // 2nd: are you allowed?
],
```

> **Common mistake:** Registering `RolesGuard` before `JwtAuthGuard`. Global guards run in the order they are listed, so `RolesGuard` would run while `req.user` is still empty and reject everyone. Authentication must always run first.

### A `@CurrentUser()` parameter decorator

Writing `@Req() req` and then `req.user` in every handler is noisy and ties your controllers to Express. A custom parameter decorator extracts exactly what you need.

```typescript
// src/common/decorators/current-user.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthUser } from '../../auth/auth.types';

// @CurrentUser() user: AuthUser      -> the whole user
// @CurrentUser('id') userId: string  -> one field
export const CurrentUser = createParamDecorator(
  (field: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const user = ctx.switchToHttp().getRequest<{ user: AuthUser }>().user;
    return field ? user?.[field] : user;
  },
);
```

### Using them together

```typescript
// src/blood-requests/blood-requests.controller.ts
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import type { AuthUser } from '../auth/auth.types';
import { BloodRequestsService } from './blood-requests.service';
import { CreateBloodRequestDto } from './dto/create-blood-request.dto';

@Controller('blood-requests')
export class BloodRequestsController {
  constructor(private readonly service: BloodRequestsService) {}

  @Public()                               // anyone may see open requests
  @Get('open')
  listOpen() {
    return this.service.listOpen();
  }

  @Roles(['HOSPITAL', 'ADMIN'])           // only hospitals create requests
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateBloodRequestDto) {
    return this.service.create(user.id, dto);
  }

  @Roles(['DONOR'])                       // only donors respond to requests
  @Post(':id/respond')
  respond(@CurrentUser('id') donorUserId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.respond(id, donorUserId);
  }

  @Roles(['ADMIN'])
  @Patch(':id/close')
  close(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.close(id);
  }
}
```

### Roles in the token: the staleness trade-off

The role is inside the access token, so the guard needs no database query. The cost: if an admin demotes a user, the old role stays valid until the access token expires (at most 15 minutes). For most apps that is acceptable. For sensitive actions, load the user from the database inside the guard, or revoke the user's refresh tokens so the next refresh picks up the new role.

> **Difference:** **RBAC vs permission-based (ABAC) authorisation.** RBAC asks "does this user have role X?". Attribute-based or policy-based access control asks "may this user do action Y on this specific resource, given its attributes?" (for example "a hospital may close a request only if it created it and it is still open"). Start with RBAC; add policies, either hand-written or with a library such as CASL, when rules start depending on the resource itself. Section 24.8 is the first step in that direction.

> **Difference:** **Guard vs middleware for auth.** Middleware runs before Nest knows which handler will run, so it cannot read `@Public()` or `@Roles()` metadata. A guard receives the `ExecutionContext`, which knows the target class and method. That is why authentication and authorisation belong in guards.

> **In one line:** `JwtAuthGuard` decides who you are, `RolesGuard` checks your badge against `@Roles()`, and `@CurrentUser()` hands the result to your controller cleanly.

## 24.8 Ownership checks and IDOR prevention

RBAC says "donors may view donor profiles". It does not say *which* profiles. Without one more check, any logged-in donor can read every other donor's data.

> **The problem it solved:** **IDOR** (insecure direct object reference) is the name for "the API uses an id from the request to fetch an object and never checks that the caller may access it". It is part of **Broken Access Control**, which sits at number one in the OWASP Top 10 (2021). It is common because the code looks correct: the user is logged in, the role is right, the query works. It has caused real breaches in which attackers simply counted through ids (`/orders/1001`, `/orders/1002`...) and downloaded other people's records.

### The vulnerable version

```typescript
// DON'T: any logged-in donor can read any donor's medical details
@Roles(['DONOR'])
@Get(':id/medical')
getMedical(@Param('id', ParseUUIDPipe) id: string) {
  return this.prisma.donorMedical.findUnique({ where: { donorId: id } });
}
```

The attacker logs in as themselves, sees their own id in a response, and then tries other ids taken from public lists, shared links or old responses.

### The fixed version: scope every query by the owner

```typescript
// src/donors/donors.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/auth.types';

@Injectable()
export class DonorsService {
  constructor(private readonly prisma: PrismaService) {}

  async getMedical(donorId: string, user: AuthUser) {
    // Admins may see any record; donors only their own.
    // The ownership condition is PART OF THE QUERY, not a check afterwards.
    const where =
      user.role === 'ADMIN'
        ? { donorId }
        : { donorId, donor: { userId: user.id } };

    const record = await this.prisma.donorMedical.findFirst({ where });

    // 404, not 403: do not confirm that someone else's record exists
    if (!record) throw new NotFoundException('Donor not found');
    return record;
  }
}
```

```typescript
// src/donors/donors.controller.ts
@Roles(['DONOR', 'ADMIN'])
@Get(':id/medical')
getMedical(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
  return this.donors.getMedical(id, user);
}

// Even simpler for the common case: the id comes from the token, not the URL
@Roles(['DONOR'])
@Get('me/medical')
getMyMedical(@CurrentUser('id') userId: string) {
  return this.donors.getMedicalByUserId(userId);
}
```

### Updates and deletes need the same check

```typescript
// Update only if the row belongs to this user, in ONE query (no race window)
async updateMyProfile(userId: string, dto: UpdateDonorDto) {
  const { count } = await this.prisma.donor.updateMany({
    where: { userId },            // ownership in the WHERE clause
    data: dto,
  });
  if (count === 0) throw new NotFoundException('Donor profile not found');
  return this.prisma.donor.findUnique({ where: { userId } });
}
```

> **Common mistake:** "Our ids are UUIDs, so nobody can guess them." UUIDs make guessing hard, but ids leak constantly: in shared links, notification payloads, logs, screenshots and other API responses. A UUID is a name, not a password. Always check ownership.

> **Common mistake:** Accepting `userId` or `ownerId` in the request body: `POST /blood-requests { "hospitalId": "...", ... }`. An attacker sets someone else's id and creates records in their name. Take the owner from the verified token (`@CurrentUser('id')`) and never from client input. With `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })` from Chapter 23, unexpected fields such as `userId` are rejected outright.

> **Tip:** Write an e2e test for every IDOR-sensitive endpoint: create two users, let user A create a resource, and assert that user B gets `404` when reading, updating or deleting it. Section 24.21 shows how.

> **Real-world example:** **Pillpoint** lets pharmacies update their own stock. The first version had `PATCH /stock/:id`, which checked that the caller was a pharmacy but not *which* pharmacy. A tester changed the id and set a competitor's paracetamol stock to zero. The fix added `pharmacyId: user.pharmacyId` to the Prisma `where` clause of every stock query and an e2e test with two pharmacies.

> **In one line:** Never trust an id from the request on its own: put "and it belongs to the current user" into the database query itself, and answer `404` when it does not.

> **From the past:** In 2019 the journalist Brian Krebs reported that **First American Financial**, a large US title insurance company, was exposing hundreds of millions of documents from property deals on its website. Each document had a link with a number in it, and anyone who changed the number could open other customers' records, including bank account details and Social Security numbers. No login or ownership check stood in the way. The company later faced penalties from US regulators. This is IDOR in its simplest form, and it is why the ownership check must live in the query itself, as this section shows.

## 24.9 File uploads with Multer

BloodBridge donors upload a profile photo, hospitals upload a scanned authorisation letter, and NOX field agents upload incident photos. Files arrive differently from JSON, are much larger, and are a favourite attack route, so they need their own handling.

> **The problem it solved:** HTML forms originally sent only text fields. In 1995, RFC 1867 introduced `multipart/form-data`, a request body made of several parts separated by a boundary string, where each part can be a text field or a file. Parsing that format by hand is error-prone, so the Express community created **Multer** (built on the Busboy parser), which streams each part and gives you `req.file`. NestJS wraps Multer in interceptors.

### What a multipart request looks like

```text
POST /api/v1/uploads/avatar HTTP/1.1
Content-Type: multipart/form-data; boundary=----X42

------X42
Content-Disposition: form-data; name="caption"

My new photo
------X42
Content-Disposition: form-data; name="photo"; filename="me.jpg"
Content-Type: image/jpeg

<binary JPEG bytes...>
------X42--
```

### The simplest upload endpoint

```typescript
// src/uploads/uploads.controller.ts
import {
  Controller, HttpStatus, ParseFilePipeBuilder, Post, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UploadsService } from './uploads.service';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Post('avatar')
  @UseInterceptors(
    // 'photo' is the form field name; limits stop huge files DURING the upload
    FileInterceptor('photo', { limits: { fileSize: MAX_AVATAR_BYTES, files: 1 } }),
  )
  uploadAvatar(
    @CurrentUser('id') userId: string,
    @UploadedFile(
      new ParseFilePipeBuilder()
        // Checks the real content type from the file's first bytes (magic number),
        // not only the name or the Content-Type header the client sent
        .addFileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ })
        .addMaxSizeValidator({ maxSize: MAX_AVATAR_BYTES })
        .build({ errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY }),
    )
    file: Express.Multer.File,
  ) {
    return this.uploads.saveAvatar(userId, file);
  }
}
```

`Express.Multer.File` is a global type from `@types/multer`. Its useful fields are `originalname`, `mimetype`, `size`, and either `buffer` (memory storage) or `path` (disk storage).

> **Difference:** **`limits.fileSize` vs `MaxFileSizeValidator`.** `limits.fileSize` is enforced by Multer while the bytes are arriving, so a 2 GB upload is cut off at 2 MB and never fills memory. `MaxFileSizeValidator` runs only after the whole file has been received, and gives a clean validation error message. Use both: the limit protects the server, the validator gives a friendly response.

> **Common mistake:** Trusting the file extension or the `Content-Type` sent by the client. Renaming `virus.exe` to `photo.jpg` changes nothing about its content. The current `FileTypeValidator` checks the file's magic number by default; for anything you will show to other users, also re-encode images (below), which destroys any hidden payload.

> **Note:** In NestJS 12.1 and later, the same interceptors, pipes and validators also work with the Fastify adapter (section 24.23), backed by `@fastify/multipart`. You import the interceptors from `@nestjs/platform-fastify/multipart` instead of `@nestjs/platform-express`.

### Memory storage vs disk storage

By default, Nest's Multer keeps the file in memory as a `Buffer`. You can store it on disk instead.

```typescript
// Disk storage: Multer writes the file to ./uploads before your handler runs
import { diskStorage } from 'multer';
import { extname } from 'node:path';
import { randomUUID } from 'node:crypto';

FileInterceptor('letter', {
  storage: diskStorage({
    destination: './uploads/letters',
    // Never use the client's file name: it can contain ../ or overwrite files
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname)}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
});
```

> **Difference:** **Memory storage vs disk storage.** Memory storage gives you `file.buffer`, which is ideal for small files you immediately process or send to S3, but ten parallel 50 MB uploads use 500 MB of RAM. Disk storage streams to a temporary file, so memory stays low, but you must delete the file afterwards, and the file disappears when a container restarts. For production, use memory storage with a strict size limit for small files and send them straight to object storage; for large files, let the client upload directly to S3 with a presigned URL.

> **Warning:** Do not keep user uploads on the API server's own disk in production. Containers and platforms such as Railway or Render have **ephemeral** file systems that are wiped on every deploy, and with two API instances a file saved on one is missing on the other. Use object storage (S3, Cloudflare R2, Cloudinary).

### Re-encoding images: size and privacy

Phone photos are often 4–8 MB and contain **EXIF metadata**, including the GPS coordinates where the photo was taken. For a blood donor, that can reveal their home address. Re-encoding with `sharp` (`npm install sharp`) resizes the image and drops the metadata.

```typescript
// src/uploads/image.util.ts
import sharp from 'sharp';

export async function toAvatarWebp(input: Buffer): Promise<Buffer> {
  return sharp(input)
    .rotate()                                   // apply the EXIF orientation first
    .resize(512, 512, { fit: 'cover' })         // a square avatar
    .webp({ quality: 80 })                      // small, modern format
    .toBuffer();                                // metadata is NOT copied by default
}
```

### Uploading to S3 (or any S3-compatible store)

Amazon S3 is the standard object storage API. Cloudflare R2, DigitalOcean Spaces, Backblaze B2 and MinIO all speak the same protocol, so the same code works with a different `endpoint`.

```typescript
// src/uploads/storage.service.ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class StorageService {
  private readonly s3: S3Client;
  private readonly bucket: string;

  constructor(config: ConfigService) {
    this.bucket = config.getOrThrow<string>('S3_BUCKET');
    this.s3 = new S3Client({
      region: config.getOrThrow<string>('S3_REGION'),        // 'auto' for Cloudflare R2
      endpoint: config.get<string>('S3_ENDPOINT'),           // empty for AWS itself
      credentials: {
        accessKeyId: config.getOrThrow<string>('S3_ACCESS_KEY_ID'),
        secretAccessKey: config.getOrThrow<string>('S3_SECRET_ACCESS_KEY'),
      },
    });
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.s3.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType }),
    );
  }

  // A temporary link to a PRIVATE object, valid for a few minutes
  signedGetUrl(key: string, expiresInSeconds = 300): Promise<string> {
    return getSignedUrl(this.s3, new GetObjectCommand({ Bucket: this.bucket, Key: key }), {
      expiresIn: expiresInSeconds,
    });
  }

  // Lets the CLIENT upload directly to S3 (large files never pass through the API)
  signedPutUrl(key: string, contentType: string, expiresInSeconds = 300): Promise<string> {
    return getSignedUrl(
      this.s3,
      new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: contentType }),
      { expiresIn: expiresInSeconds },
    );
  }

  async delete(key: string): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}
```

```typescript
// src/uploads/uploads.service.ts
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from './storage.service';
import { toAvatarWebp } from './image.util';

@Injectable()
export class UploadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async saveAvatar(userId: string, file: Express.Multer.File) {
    const webp = await toAvatarWebp(file.buffer);
    const key = `avatars/${userId}/${randomUUID()}.webp`; // unguessable, never user-chosen

    await this.storage.put(key, webp, 'image/webp');

    // Store the KEY, not a URL: URLs change (CDN, signed links), keys do not
    const old = await this.prisma.donor.findUnique({ where: { userId }, select: { avatarKey: true } });
    await this.prisma.donor.update({ where: { userId }, data: { avatarKey: key } });
    if (old?.avatarKey) await this.storage.delete(old.avatarKey); // tidy up

    return { avatarUrl: await this.storage.signedGetUrl(key) };
  }
}
```

### Direct uploads with presigned URLs

For large files (NOX incident videos), the API should not carry the bytes at all.

```text
Flutter app                 NestJS API                       S3 / R2
    │ 1. POST /uploads/presign  │                                │
    │    {type:"video/mp4"}     │                                │
    │──────────────────────────►│ checks auth, type, quota       │
    │◄──────────────────────────│ 2. {url, key} (valid 5 min)    │
    │ 3. PUT url  (raw bytes)   │                                │
    │───────────────────────────┼───────────────────────────────►│
    │ 4. POST /incidents {key}  │                                │
    │──────────────────────────►│ verifies the object exists,    │
    │                           │ saves key in PostgreSQL        │
```

> **Difference:** **Uploading through the API vs presigned URLs.** Uploading through the API lets you inspect and transform every byte (resize, scan) but costs your server bandwidth, memory and time. A presigned URL is a short-lived permission slip that lets the client upload straight to storage; the API only signs and records. Use the API path for small images you re-encode; use presigned URLs for large files.

### Cloudinary as an alternative

Cloudinary is a hosted media service that stores images and videos and transforms them through the URL (resize, crop, format). It is popular for apps that need many image sizes.

```typescript
// src/uploads/cloudinary.service.ts  (npm install cloudinary)
import { Injectable } from '@nestjs/common';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';

@Injectable()
export class CloudinaryService {
  constructor() {
    // Reads CLOUDINARY_URL=cloudinary://key:secret@cloud-name from the environment
    cloudinary.config({ secure: true });
  }

  upload(buffer: Buffer, folder: string): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder }, (error, result) =>
        error || !result ? reject(error) : resolve(result),
      );
      stream.end(buffer); // send the bytes into the upload stream
    });
  }
}
```

> **Real-world example:** In **NOX**, field agents photograph a vehicle at the moment of a remote lock. The Flutter app asks the API for a presigned PUT URL, uploads the photo straight to Cloudflare R2, then sends the object key along with the lock event over the API. The API checks that the key starts with `incidents/<agentId>/`, so an agent cannot attach someone else's file to their report.

> **In one line:** Limit size while streaming, validate the real file type, re-encode images, store files in object storage under random keys, and save only the key in PostgreSQL.

## 24.10 Sending emails

BloodBridge sends welcome emails, password-reset links, and "a hospital near you needs O-negative" alerts. Emails look simple but have three traps: delivery is slow and unreliable, spam filters are strict, and links in emails are security tokens.

### SMTP vs an email API

| Option | How it works | Examples | Good for |
|---|---|---|---|
| **SMTP** | Your app talks the mail protocol to a mail server | Gmail SMTP (testing only), Amazon SES SMTP, any provider's SMTP | Portability: switch providers by changing four settings |
| **HTTP email API** | Your app calls the provider's REST API | Resend, Postmark, SendGrid, Mailgun, Amazon SES API | Better errors, templates, delivery webhooks |

Whichever you choose, set up **SPF**, **DKIM** and **DMARC** DNS records for your domain (your provider gives you the exact values). Without them, Gmail and Outlook send your emails straight to spam.

### A mail service with Nodemailer

```typescript
// src/mail/mail.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(config: ConfigService) {
    this.from = config.getOrThrow<string>('MAIL_FROM'); // "BloodBridge <no-reply@bloodbridge.pk>"
    this.transporter = createTransport({
      host: config.getOrThrow<string>('SMTP_HOST'),
      port: config.getOrThrow<number>('SMTP_PORT'),
      secure: config.getOrThrow<number>('SMTP_PORT') === 465, // TLS from the start on 465
      auth: config.get<string>('SMTP_USER')
        ? { user: config.get<string>('SMTP_USER'), pass: config.get<string>('SMTP_PASS') }
        : undefined, // local Mailpit needs no login
    });
  }

  async send(to: string, subject: string, html: string, text: string): Promise<void> {
    const info = await this.transporter.sendMail({ from: this.from, to, subject, html, text });
    this.logger.log(`Mail sent: ${subject} (${info.messageId})`); // never log the body
  }

  welcome(to: string) {
    return this.send(
      to,
      'Welcome to BloodBridge',
      '<p>Thank you for registering as a donor. You can save lives.</p>',
      'Thank you for registering as a donor. You can save lives.',
    );
  }

  passwordReset(to: string, resetUrl: string) {
    return this.send(
      to,
      'Reset your BloodBridge password',
      `<p>Reset your password: <a href="${resetUrl}">${resetUrl}</a>. Valid for 30 minutes.</p>`,
      `Reset your password: ${resetUrl} (valid for 30 minutes)`,
    );
  }
}
```

### Catching emails locally with Mailpit

In development you never want to email real people. **Mailpit** is a fake SMTP server with a web inbox.

```bash
docker run -d --name mailpit -p 1025:1025 -p 8025:8025 axllent/mailpit
# .env: SMTP_HOST=localhost  SMTP_PORT=1025
# Open http://localhost:8025 to read every email the API "sent"
```

> **Warning:** A password-reset link contains a secret token. Make it random (32 bytes), store only its SHA-256 hash with an expiry (30 minutes) and a `usedAt` column, make it single-use, and revoke all refresh tokens after the reset. The "forgot password" endpoint must always answer "If that email exists, we have sent a link", so it does not reveal which emails are registered.

> **Common mistake:** Calling `await mail.welcome(email)` inside the register request. If the SMTP server takes 8 seconds or is down, registration becomes slow or fails even though the user was created. Put the email on a queue (section 24.12) and return immediately.

> **In one line:** Send email through a provider with SPF, DKIM and DMARC configured, use Mailpit locally, and always send from a background job rather than inside the request.

## 24.11 Scheduled tasks with `@nestjs/schedule`

Some work is triggered by time, not by a request: "every night, delete expired refresh tokens", "every hour, close blood requests older than 72 hours", "every morning at 9, remind donors whose 90-day cooldown has ended".

> **The problem it solved:** Unix has had **cron** since the 1970s for running commands on a schedule (Chapter 3). Running a separate script, however, means it cannot reuse your Nest services, configuration and Prisma client. `@nestjs/schedule` lets you mark a method of any provider with `@Cron()` and runs it inside your app.

```bash
npm install @nestjs/schedule
```

```typescript
// src/app.module.ts (addition)
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [ScheduleModule.forRoot() /* , ... */],
})
export class AppModule {}
```

```typescript
// src/jobs/maintenance.jobs.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression, Interval } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MaintenanceJobs {
  private readonly logger = new Logger(MaintenanceJobs.name);

  constructor(private readonly prisma: PrismaService) {}

  // Every day at 03:00 Pakistan time
  @Cron('0 3 * * *', { name: 'purge-refresh-tokens', timeZone: 'Asia/Karachi' })
  async purgeRefreshTokens() {
    const { count } = await this.prisma.refreshToken.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    this.logger.log(`Purged ${count} expired refresh tokens`);
  }

  // Built-in constants for common schedules
  @Cron(CronExpression.EVERY_HOUR)
  async expireOldRequests() {
    const cutoff = new Date(Date.now() - 72 * 60 * 60 * 1000);
    await this.prisma.bloodRequest.updateMany({
      where: { status: 'OPEN', createdAt: { lt: cutoff } },
      data: { status: 'EXPIRED' },
    });
  }

  // Every 30 seconds, measured from app start (not tied to the clock)
  @Interval(30_000)
  heartbeat() {
    this.logger.debug('scheduler alive');
  }
}
```

Register `MaintenanceJobs` as a provider in a `JobsModule` and import that module in `AppModule`.

### Cron syntax

`@nestjs/schedule` accepts five fields, or six with an optional seconds field at the start.

```text
┌──────────── second (optional, 0-59)
│ ┌────────── minute (0-59)
│ │ ┌──────── hour (0-23)
│ │ │ ┌────── day of month (1-31)
│ │ │ │ ┌──── month (1-12)
│ │ │ │ │ ┌── day of week (0-7, 0 and 7 = Sunday)
│ │ │ │ │ │
* * * * * *

0 9 * * *        every day at 09:00
*/15 * * * *     every 15 minutes
0 0 * * 1        every Monday at midnight
0 */6 * * *      every 6 hours
```

> **Difference:** **`@Cron` vs `@Interval` vs `@Timeout`.** `@Cron` runs at wall-clock times ("at 03:00"). `@Interval(ms)` runs repeatedly every N milliseconds after the app starts. `@Timeout(ms)` runs once, N milliseconds after start. Use `@Cron` for business schedules, `@Interval` for polling, `@Timeout` for a delayed start-up task.

> **Warning:** If you run three API instances, every `@Cron` job runs **three times**: three reminder emails to every donor. In-process schedulers do not coordinate across servers. Either run the scheduler in exactly one dedicated process, or use BullMQ job schedulers (next section), which store the schedule in Redis so that each run happens once no matter how many workers you have.

> **Common mistake:** Forgetting the time zone. Containers usually run in UTC, so `'0 9 * * *'` fires at 09:00 UTC, which is 14:00 in Pakistan. Pass `timeZone: 'Asia/Karachi'` or write schedules in UTC on purpose.

> **In one line:** `@Cron()` turns any provider method into a scheduled task, but on more than one instance you need a single scheduler or a Redis-backed job scheduler.

## 24.12 Background jobs with BullMQ and Redis

When a hospital posts an urgent request for O-negative blood, BloodBridge must find every eligible donor within 10 km, send each one an FCM push notification and an email, and record who was notified. That can take 30 seconds. The hospital should get its response in 100 milliseconds.

> **The problem it solved:** In a plain Node server, slow work inside a request makes the user wait, and if the process crashes halfway the work is lost. A **job queue** stores "work to do" in a durable place; separate **workers** pick jobs up, retry failures and record results. **Bull** (2013 onwards) made Redis-backed queues standard in Node.js; **BullMQ**, its TypeScript rewrite by the same team, is the version NestJS supports today through `@nestjs/bullmq`.

> **Analogy:** Back to the office building. The receptionist (your controller) does not walk every parcel across the city. She writes a delivery slip, drops it in the mailroom tray (the queue in Redis), and tells the visitor "it's on its way". Couriers (workers) take slips from the tray, deliver, and if an address is closed they try again later.

### The moving parts

```text
 API process (producer)            Redis                Worker process (consumer)
 ┌────────────────────┐      ┌──────────────────┐      ┌─────────────────────────┐
 │ queue.add('match', │─────►│ queue "alerts"   │─────►│ @Processor('alerts')    │
 │   {requestId})     │      │  waiting  ▓▓▓▓   │      │ process(job) {...}      │
 │ return 202 at once │      │  active   ▓      │      │ concurrency: 5          │
 └────────────────────┘      │  delayed  ▓▓     │      └─────────────────────────┘
                             │  completed ▓▓▓   │
                             │  failed   ▓      │
                             └──────────────────┘
```

| Term | Meaning |
|---|---|
| **Queue** | A named list of jobs stored in Redis, for example `mail` or `alerts` |
| **Job** | One unit of work: a name, a JSON `data` payload and options |
| **Producer** | Code that adds jobs (usually a service called by a controller) |
| **Worker / processor** | Code that takes jobs and runs them |
| **Attempts and backoff** | How many times to try and how long to wait between tries |
| **Concurrency** | How many jobs one worker runs at the same time |
| **Job states** | `waiting` → `active` → `completed` or `failed`; `delayed` for scheduled retries |

### Running Redis locally

```bash
docker run -d --name redis -p 6379:6379 redis:7-alpine
# .env: REDIS_URL=redis://localhost:6379
```

### Configuring BullMQ

```typescript
// src/config/redis.ts
// BullMQ takes ioredis options; turn one REDIS_URL into host, port and password
export function redisConnection(url: string) {
  const u = new URL(url);
  return {
    host: u.hostname,
    port: Number(u.port || 6379),
    username: u.username || undefined,
    password: u.password || undefined,
    tls: u.protocol === 'rediss:' ? {} : undefined, // managed Redis often needs TLS
    maxRetriesPerRequest: null,                     // required by BullMQ workers
  };
}
```

```typescript
// src/queues/queues.module.ts
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { redisConnection } from '../config/redis';

export const MAIL_QUEUE = 'mail';
export const ALERTS_QUEUE = 'alerts';

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: redisConnection(config.getOrThrow<string>('REDIS_URL')),
        prefix: 'bb', // all Redis keys start with "bb:" (useful when Redis is shared)
      }),
    }),
    BullModule.registerQueue(
      {
        name: MAIL_QUEUE,
        defaultJobOptions: {
          attempts: 5,                                    // 1 try + 4 retries
          backoff: { type: 'exponential', delay: 10_000 }, // 10 s, 20 s, 40 s, 80 s
          removeOnComplete: 1000,                         // keep the last 1000 for debugging
          removeOnFail: 5000,
        },
      },
      { name: ALERTS_QUEUE, defaultJobOptions: { attempts: 3, removeOnComplete: true } },
    ),
  ],
  exports: [BullModule],
})
export class QueuesModule {}
```

### The producer

```typescript
// src/mail/mail.producer.ts
import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { MAIL_QUEUE } from '../queues/queues.module';

export type MailJob =
  | { kind: 'welcome'; to: string }
  | { kind: 'password-reset'; to: string; resetUrl: string };

@Injectable()
export class MailProducer {
  constructor(@InjectQueue(MAIL_QUEUE) private readonly queue: Queue<MailJob>) {}

  welcome(userId: string, to: string) {
    // jobId makes the job idempotent: adding it twice does nothing the second time
    return this.queue.add('welcome', { kind: 'welcome', to }, { jobId: `welcome-${userId}` });
  }

  passwordReset(to: string, resetUrl: string) {
    return this.queue.add('password-reset', { kind: 'password-reset', to, resetUrl });
  }
}
```

`AuthService.register` now calls `await this.mail.welcome(user.id, user.email)`. Adding a job takes about a millisecond, so registration stays fast even when the email provider is down.

### The consumer

```typescript
// src/mail/mail.processor.ts
import { Logger } from '@nestjs/common';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { MAIL_QUEUE } from '../queues/queues.module';
import { MailService } from './mail.service';
import type { MailJob } from './mail.producer';

@Processor(MAIL_QUEUE, { concurrency: 5 }) // up to 5 emails at the same time
export class MailProcessor extends WorkerHost {
  private readonly logger = new Logger(MailProcessor.name);

  constructor(private readonly mail: MailService) {
    super();
  }

  // Called for every job. Throwing marks the attempt as failed -> retried with backoff.
  async process(job: Job<MailJob>): Promise<void> {
    const data = job.data;
    switch (data.kind) {
      case 'welcome':
        return this.mail.welcome(data.to);
      case 'password-reset':
        return this.mail.passwordReset(data.to, data.resetUrl);
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<MailJob> | undefined, error: Error) {
    this.logger.warn(`Mail job ${job?.id} failed (attempt ${job?.attemptsMade}): ${error.message}`);
  }
}
```

```typescript
// src/mail/mail.module.ts
import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailProducer } from './mail.producer';
import { MailProcessor } from './mail.processor';

@Module({
  providers: [MailService, MailProducer, MailProcessor],
  exports: [MailProducer],
})
export class MailModule {}
```

### Fan-out: the BloodBridge urgent alert

```typescript
// src/alerts/alerts.processor.ts (simplified)
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ALERTS_QUEUE } from '../queues/queues.module';
import { DonorMatchingService } from '../donors/donor-matching.service';
import { PushService } from '../notifications/push.service';

@Processor(ALERTS_QUEUE, { concurrency: 2 })
export class AlertsProcessor extends WorkerHost {
  constructor(
    private readonly matching: DonorMatchingService,
    private readonly push: PushService,
  ) {
    super();
  }

  async process(job: Job<{ requestId: string }>) {
    // Donors within 10 km, matching blood group, last donation > 90 days ago
    const donors = await this.matching.findEligible(job.data.requestId);
    await job.updateProgress({ found: donors.length });

    for (const donor of donors) {
      // Skip donors already notified on an earlier attempt, so a retry
      // does not send the same person two notifications
      if (await this.matching.alreadyNotified(job.data.requestId, donor.id)) continue;
      await this.push.send(donor.fcmToken, 'Urgent: blood needed near you', job.data.requestId);
      await this.matching.markNotified(job.data.requestId, donor.id);
    }
    return { notified: donors.length }; // stored as the job's return value
  }
}
```

> **Key idea:** Jobs can run more than once: a worker can crash after doing the work but before marking the job complete, and failed jobs are retried. Design every job to be **idempotent**, meaning running it twice has the same effect as running it once. Use a `jobId`, record what you have already done, and use database unique constraints.

### Repeating jobs across many instances

BullMQ **job schedulers** store a repeating schedule in Redis, so the job is created once per period no matter how many workers are running. This replaces `@Cron` when you scale out.

```typescript
// src/jobs/schedules.ts (run once at start-up, e.g. from onModuleInit)
import { Queue } from 'bullmq';

export async function registerSchedules(alerts: Queue) {
  // upsert: safe to call on every start; it updates instead of duplicating
  await alerts.upsertJobScheduler(
    'cooldown-reminders',                          // scheduler id
    { pattern: '0 9 * * *', tz: 'Asia/Karachi' },  // every day at 09:00 PKT
    { name: 'cooldown-reminders', data: {} },      // the job template
  );
}
```

### Running workers in a separate process

Running processors inside the API process is fine for small apps. In production, a heavy job (matching 50,000 donors) should not slow down HTTP responses, so run workers as a separate process from the same codebase.

```typescript
// src/worker.ts: a Nest app with no HTTP server, only processors
import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks(); // finish active jobs on SIGTERM before exiting
}
bootstrap();
```

`WorkerModule` imports `ConfigModule`, `PrismaModule`, `QueuesModule` and the modules that contain processors. The API's `AppModule` imports only the producers. Section 24.22 runs both as separate containers from one Docker image.

> **Difference:** **`@nestjs/schedule` vs BullMQ job schedulers.** `@nestjs/schedule` runs a method on a timer inside each process: simple, no Redis, but duplicated on every instance and lost if the process is down at that minute. BullMQ job schedulers store the schedule in Redis and create one job per period, which any worker processes once, with retries. Use `@nestjs/schedule` for single-instance apps; use BullMQ when you have more than one instance or need retries.

> **Difference:** **BullMQ vs RabbitMQ vs Kafka.** BullMQ is a job queue on top of Redis, ideal for "do this task later, with retries" inside one product. RabbitMQ is a general message broker with routing between many services. Kafka is a durable, replayable event log built for very high throughput and streams of events read by many consumers. For BloodBridge and NOX, BullMQ is enough.

> **Common mistake:** Putting large data into the job payload, such as a whole uploaded file or a list of 50,000 donors. Job data lives in Redis memory. Store an id (`requestId`, an S3 key) and let the worker load the rest.

> **Tip:** Add a dashboard such as Bull Board (`@bull-board/nestjs`) behind an admin-only route to see waiting, active and failed jobs, inspect errors and retry failed jobs with a click.

> **In one line:** Put slow or unreliable work on a Redis-backed BullMQ queue, return to the user immediately, and let idempotent workers process and retry it.

> **Looking ahead:** In 2024 Redis changed its licence away from a standard open-source licence. In response, former contributors and companies including AWS and Google started **Valkey**, an open-source fork under the Linux Foundation, and several cloud providers now offer it as a managed service. Redis later added an open-source licence option again, but both projects now exist side by side. Expect BullMQ, cache stores and rate-limit storage to keep working with any Redis-compatible server, and expect teams to choose between Redis and Valkey on price and hosting. What to learn now: the Redis commands and data types that queues and caches use, such as lists, sorted sets and key expiry, because they work the same on both.

## 24.13 Caching with `@nestjs/cache-manager` and Redis

Pillpoint's "which pharmacies near me stock insulin?" query joins three tables and runs a geospatial search. Thousands of people ask almost the same question every minute, and the answer changes only when stock changes. Computing it every time wastes database time.

> **The problem it solved:** Databases are much slower than memory: a PostgreSQL query might take 20–200 ms, while reading from Redis takes well under a millisecond on the same network. Caching keeps a copy of a recent answer in fast storage. The hard part, famously, is **invalidation**: knowing when the copy is out of date.

### Setting up the cache with Redis

```typescript
// src/cache/cache.module.ts
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { createKeyv } from '@keyv/redis';
import { Keyv } from 'keyv';
import { KeyvCacheableMemory } from 'cacheable';

@Global()
@Module({
  imports: [
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const redis = createKeyv(config.getOrThrow<string>('REDIS_URL'));
        // Without an error listener, a Redis disconnect can crash the app
        redis.on('error', (err) => console.error('Cache Redis error:', err));
        return {
          ttl: 60_000, // default lifetime: 60 seconds (milliseconds!)
          stores: [
            // 1st store: small in-process memory cache (fastest)
            new Keyv({ store: new KeyvCacheableMemory({ ttl: 10_000, lruSize: 1000 }) }),
            // 2nd store: Redis, shared by every API instance
            redis,
          ],
        };
      },
    }),
  ],
})
export class AppCacheModule {}
```

### The cache-aside pattern

The most common and most controllable pattern is **cache-aside**: look in the cache; on a miss, compute the answer, store it, and return it.

```typescript
// src/pharmacies/stock-search.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StockSearchService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  async search(medicineId: string, lat: number, lng: number) {
    // Round coordinates to about 1 km so nearby users share one cache entry
    const key = `stock:${medicineId}:${lat.toFixed(2)}:${lng.toFixed(2)}`;

    const cached = await this.cache.get<PharmacyResult[]>(key);
    if (cached !== undefined && cached !== null) return cached; // hit

    const result = await this.queryDatabase(medicineId, lat, lng); // miss: do the work
    await this.cache.set(key, result, 120_000);                    // keep for 2 minutes
    return result;
  }

  // When a pharmacy updates stock, drop the entries that might now be wrong
  async onStockChanged(medicineId: string, keysToDrop: string[]) {
    await Promise.all(keysToDrop.map((k) => this.cache.del(k)));
  }

  private async queryDatabase(medicineId: string, lat: number, lng: number) {
    // PostGIS query from Chapter 29, trimmed here
    return [] as PharmacyResult[];
  }
}

interface PharmacyResult {
  pharmacyId: string;
  name: string;
  distanceKm: number;
  quantity: number;
}
```

### Automatic response caching

For public `GET` endpoints that return the same thing to everyone, `CacheInterceptor` caches the whole response by URL.

```typescript
import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import { Public } from '../common/decorators/public.decorator';

@Controller('stats')
@UseInterceptors(CacheInterceptor) // only GET routes are cached
export class StatsController {
  @Public()
  @CacheTTL(300_000) // 5 minutes
  @Get('donors-by-city')
  donorsByCity() {
    return { lahore: 1203, karachi: 980 }; // pretend this is an expensive aggregate
  }
}
```

> **Warning:** Never use `CacheInterceptor` on endpoints that return user-specific data, such as `/auth/me` or `/donors/me`. The cache key is the URL, so the first user's private data would be served to everyone who calls the same URL. Cache per-user data only with keys that include the user id, using the cache-aside pattern.

> **Common mistake:** Writing `ttl: 60` and expecting 60 seconds. In current versions of `@nestjs/cache-manager` and `cache-manager`, TTL is in **milliseconds**, so `60` means 60 ms and nothing seems to be cached. Write `60_000`.

> **Difference:** **In-memory cache vs Redis cache.** An in-memory cache lives inside one Node process: fastest, but each instance has its own copy, it is lost on restart, and invalidating it on other instances is impossible. Redis is a separate server shared by every instance, survives API restarts and can be invalidated in one place, at the cost of a network hop. The two-store setup above uses both: memory for a few seconds, Redis behind it.

> **Tip:** Cache only data that is read far more often than it changes, and always set a TTL. A short TTL (30–120 seconds) is a safety net: even if you forget an invalidation, stale data disappears soon.

> **In one line:** Look in Redis first, compute and store on a miss, delete or expire entries when the data changes, and never cache private data under a shared key.

> **From the past:** On Christmas Day 2015, Valve changed the caching setup of the **Steam** store while it was under a heavy denial-of-service attack. The new rules cached pages that should have been private, so for a short time some users who opened their account page saw another user's page instead. Those pages showed details such as billing addresses, email addresses and partial card numbers, and Valve said tens of thousands of users may have been affected. The cause was not a hacker but a cache that ignored who was asking. It is exactly the mistake the warning above describes: private responses must never be stored under a shared key.

## 24.14 Rate limiting with `@nestjs/throttler`

Without limits, an attacker can try thousands of passwords per minute against `/auth/login`, a buggy Flutter build can call `/donors/nearby` in a tight loop, and a scraper can download every pharmacy's stock.

> **The problem it solved:** Servers have finite CPU, database connections and money. Rate limiting caps how many requests one client may make in a time window, answering extra requests with `429 Too Many Requests`. It turns brute-force attacks from minutes into centuries and protects everyone else from one noisy client.

```typescript
// src/app.module.ts (rate limiting)
import { ThrottlerGuard, ThrottlerModule, seconds, minutes } from '@nestjs/throttler';

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [
        { name: 'short', ttl: seconds(1), limit: 10 },   // bursts: 10 per second
        { name: 'long', ttl: minutes(1), limit: 120 },   // sustained: 120 per minute
      ],
    }),
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },  // first: cheapest check
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
```

Every request must now pass **both** named limits. `ttl` is in milliseconds; the `seconds()` and `minutes()` helpers make that readable.

### Tighter limits for sensitive routes

```typescript
// src/auth/auth.controller.ts
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { minutes } from '@nestjs/throttler';

@Public()
@Throttle({ long: { limit: 5, ttl: minutes(15), blockDuration: minutes(15) } })
@HttpCode(200)
@Post('login')
login(@Body() dto: LoginDto) {
  return this.auth.login(dto); // 5 attempts per 15 minutes per IP, then blocked 15 minutes
}

@SkipThrottle() // e.g. an internal webhook protected by a signature instead
@Post('webhooks/fcm')
fcmWebhook() {}
```

### Behind a proxy: get the real client IP

On Railway, Render, a load balancer or Nginx, every request reaches Nest from the proxy's IP address. Without configuration, all users share one counter and the whole app is blocked after a few requests.

```typescript
// src/main.ts (Express adapter)
import { NestExpressApplication } from '@nestjs/platform-express';
const app = await NestFactory.create<NestExpressApplication>(AppModule);
app.set('trust proxy', 1); // trust exactly one proxy hop in front of the app
```

> **Warning:** Only trust proxies you actually have. With `trust proxy` set to `true` and no proxy in front, any client can send a fake `X-Forwarded-For` header and pretend to be a new IP on every request, which disables your rate limit. Trust the exact number of hops or the proxy's address range.

### Sharing counters across instances

The default storage is in memory, so with three instances each one keeps its own counters and a client effectively gets three times the limit. For several instances, use a Redis storage such as the community package `@nest-lab/throttler-storage-redis`, passed in the `storage` option of `ThrottlerModule.forRoot`.

> **Difference:** **Rate limiting by IP vs by user.** Limiting by IP works before login and stops anonymous floods, but punishes many users behind one mobile carrier or office NAT. Limiting by user id is fairer for logged-in endpoints and follows a user across networks. A common setup uses IP for public routes (login, register, forgot password) and user id for authenticated routes, by overriding `getTracker()` in a subclass of `ThrottlerGuard`.

> **Real-world example:** **ScamShield AI** forwards every message to the OpenAI API, so each request costs real money. Its NestJS gateway limits anonymous users to 10 checks per hour and logged-in users to 100 per day, tracked by user id. When a bot started submitting thousands of messages from rotating IPs, the per-user limit and a required login kept the OpenAI bill flat.

> **In one line:** `ThrottlerGuard` answers `429` once a client exceeds its window; use strict limits on auth routes, trust the proxy correctly, and use Redis storage when you run several instances.

> **Looking ahead:** Today every API reports rate limits in its own way: `X-RateLimit-Remaining`, `Retry-After`, or nothing at all. The IETF HTTP API working group is drafting a standard for `RateLimit` and `RateLimit-Policy` response headers, so a client can see its quota and slow down before it hits `429`. Expect API gateways, client libraries and throttling packages to adopt these headers once the standard settles. Expect well-behaved clients, including AI agents that call APIs in loops, to back off on their own. What to learn now: send `Retry-After` with every `429`, and design Flutter and Next.js clients to wait and retry instead of hammering the server.

## 24.15 Security headers with helmet, CORS and request limits

### helmet

Browsers support many security features that are switched on through response headers. **helmet** sets sensible defaults for all of them in one line.

```typescript
// src/main.ts
import helmet from 'helmet';
app.use(helmet()); // register BEFORE other app.use() calls and routes
```

| Header set by helmet | What it protects against |
|---|---|
| `Content-Security-Policy` | Limits where scripts, styles and images may load from (reduces XSS damage) |
| `Strict-Transport-Security` | Forces HTTPS on future visits (HSTS) |
| `X-Content-Type-Options: nosniff` | Stops browsers guessing a file's type and running it as script |
| `X-Frame-Options` / `frame-ancestors` | Stops other sites embedding your pages in frames (clickjacking) |
| `Referrer-Policy` | Limits how much of your URL is sent to other sites |
| Removes `X-Powered-By` | Stops advertising "Express" to attackers |

> **Note:** If you serve Swagger UI from the same app, the default Content-Security-Policy can block its inline scripts. Either relax the policy for the docs route or serve Swagger only outside production.

### CORS

**CORS** (Cross-Origin Resource Sharing, Chapter 2) is the browser rule that decides whether JavaScript on `https://pillpoint.pk` may read responses from `https://api.pillpoint.pk`. It applies only to browsers; Flutter apps, `curl` and servers ignore it.

```typescript
// src/main.ts
app.enableCors({
  origin: config.getOrThrow<string>('CORS_ORIGINS').split(','), // exact list, never '*'
  credentials: true,       // allow cookies (the refresh token cookie from 24.6)
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  maxAge: 600,             // browsers may cache the preflight answer for 10 minutes
});
```

```ini
# .env.production
CORS_ORIGINS=https://pillpoint.pk,https://admin.pillpoint.pk
```

> **Difference:** **CORS vs authentication.** CORS only tells *browsers* which websites may read your API's responses. It does not stop anyone else: an attacker's script, Postman or a Flutter app can call your API regardless. CORS is a browser protection for your users, not access control for your API; every endpoint still needs guards.

> **Common mistake:** Setting `origin: '*'` together with `credentials: true`. Browsers refuse that combination, and reflecting any incoming `Origin` header to "fix" it lets every website on the internet make authenticated requests on behalf of your logged-in users. List the exact origins.

### CSRF and cookies

If the browser sends a cookie automatically, a malicious site could trigger a request that carries it: this is **CSRF** (cross-site request forgery). Our refresh cookie uses `SameSite=Strict` and is only sent to `/api/v1/auth`, and access tokens travel in the `Authorization` header, which browsers never add automatically. That design avoids CSRF without extra tokens. If you ever use cookies for the access token itself, add CSRF protection.

### Body size limits

```typescript
// src/main.ts: reject giant JSON bodies early (Express adapter)
const app = await NestFactory.create<NestExpressApplication>(AppModule);
app.useBodyParser('json', { limit: '100kb' });
```

> **Tip:** Run through the OWASP API Security Top 10 once per project. Most items map to something in this chapter: broken object-level authorisation (24.8), broken authentication (24.4–24.6), unrestricted resource consumption (24.9, 24.14), and security misconfiguration (24.15, 24.19).

> **In one line:** `helmet()` adds browser security headers, a strict CORS origin list protects your users' browsers, and size limits stop oversized requests before they cost you anything.

## 24.16 Health checks with `@nestjs/terminus` and graceful shutdown

A load balancer, Docker, Kubernetes or an uptime monitor needs a simple question answered every few seconds: "is this instance able to serve traffic?" That is a **health check** endpoint.

> **The problem it solved:** Without health checks, a platform only knows whether the process is running. A Node process can be "running" while its database connection is dead, so every request fails with 500 while the platform keeps sending traffic to it. `@nestjs/terminus` (named after `@godaddy/terminus`, a Node library for health checks and graceful shutdown) lets the app report the state of each dependency, and lets platforms remove broken instances automatically.

> **Difference:** **Liveness vs readiness.** A **liveness** check asks "is the process alive, or stuck and in need of a restart?" and should depend on nothing external. A **readiness** check asks "can this instance serve requests right now?" and checks the database and Redis. If PostgreSQL goes down, readiness fails (stop sending traffic) but liveness passes (restarting the API would not fix the database and would only cause restart loops).

```typescript
// src/health/redis.health.ts
import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { HealthIndicatorService } from '@nestjs/terminus';
import { Queue } from 'bullmq';
import { MAIL_QUEUE } from '../queues/queues.module';

@Injectable()
export class RedisHealthIndicator {
  constructor(
    private readonly indicator: HealthIndicatorService,
    @InjectQueue(MAIL_QUEUE) private readonly queue: Queue,
  ) {}

  // attempt(): 'up' if the function resolves, 'down' (HTTP 503) if it throws
  isHealthy(key: string) {
    return this.indicator
      .check(key)
      .attempt(async () => {
        const client = await this.queue.client; // the queue's ioredis connection
        await client.ping();
      })
      .withTimeout(1000);
  }
}
```

```typescript
// src/health/health.controller.ts
import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck, HealthCheckService, MemoryHealthIndicator, PrismaHealthIndicator,
} from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { RedisHealthIndicator } from './redis.health';

@Public()        // platforms call this without a token
@SkipThrottle()  // and often, so do not rate limit it
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: PrismaHealthIndicator,
    private readonly prisma: PrismaService,
    private readonly memory: MemoryHealthIndicator,
    private readonly redis: RedisHealthIndicator,
  ) {}

  @Get('live')
  @HealthCheck()
  live() {
    return this.health.check([
      () => this.memory.checkHeap('memory_heap', 512 * 1024 * 1024), // stuck at > 512 MB?
    ]);
  }

  @Get('ready')
  @HealthCheck()
  ready() {
    return this.health.check([
      () => this.db.pingCheck('database', this.prisma).withTimeout(1500),
      () => this.redis.isHealthy('redis'),
    ]);
  }
}
```

```typescript
// src/health/health.module.ts
import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller';
import { RedisHealthIndicator } from './redis.health';

@Module({
  // During shutdown, /health reports 'shutting_down' with 503 for 5 seconds,
  // so the load balancer stops sending new traffic before the app exits
  imports: [TerminusModule.forRoot({ gracefulShutdownTimeoutMs: 5000 })],
  controllers: [HealthController],
  providers: [RedisHealthIndicator],
})
export class HealthModule {}
```

A healthy `GET /api/v1/health/ready` returns `200`:

```json
{
  "status": "ok",
  "info": {
    "database": { "status": "up", "responseTime": 4 },
    "redis": { "status": "up", "responseTime": 1 }
  },
  "error": {},
  "details": {
    "database": { "status": "up", "responseTime": 4 },
    "redis": { "status": "up", "responseTime": 1 }
  }
}
```

> **Note:** Terminus 12 removed the old `HealthIndicator` base class and `HealthCheckError`. Custom indicators now inject `HealthIndicatorService` and return `up()`, `down()` or `degraded()`, or use `attempt()` as above. A plain `throw new Error()` inside a custom indicator gives a 500 instead of the 503 that platforms expect. Many older tutorials still show the removed API.

### Graceful shutdown

When a platform deploys a new version, it sends `SIGTERM` to the old container (Chapter 3), waits a short time, then kills it. A graceful shutdown finishes in-flight requests and active jobs, closes database and Redis connections, and then exits.

```typescript
// src/main.ts
app.enableShutdownHooks(); // run onModuleDestroy / beforeApplicationShutdown / onApplicationShutdown
```

```typescript
// src/prisma/prisma.service.ts (the shutdown part)
async onModuleDestroy() {
  await this.$disconnect(); // return connections to PostgreSQL cleanly
}
```

> **Common mistake:** Forgetting `app.enableShutdownHooks()`. Without it, Nest does not listen for `SIGTERM`, the lifecycle hooks never run, BullMQ workers are killed in the middle of jobs, and Terminus cannot report `shutting_down`.

> **In one line:** Expose `/health/live` for "restart me?" and `/health/ready` for "send me traffic?", and enable shutdown hooks so deploys never cut requests in half.

## 24.17 Structured logging

`console.log("user created")` is fine on your laptop. In production you have thousands of lines per minute from several instances, and you need to answer questions like "show every request from user 42 between 10:00 and 10:05 that failed".

> **Difference:** **Plain text logs vs structured logs.** A plain text log is a sentence meant for human eyes: `User 42 logged in from 1.2.3.4`. A structured log is one JSON object per line: `{"level":"info","msg":"login","userId":"42","ip":"1.2.3.4","reqId":"9f1c"}`. Log platforms (Grafana Loki, Datadog, Better Stack, CloudWatch) can filter, count and graph structured fields; with text, you can only search for words.

### pino with `nestjs-pino`

**pino** is a very fast JSON logger for Node. `nestjs-pino` plugs it into Nest and logs every HTTP request automatically, with a request id.

```typescript
// src/logging/logging.module.ts
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { randomUUID } from 'node:crypto';

@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const isProd = config.get('NODE_ENV') === 'production';
        return {
          pinoHttp: {
            level: isProd ? 'info' : 'debug',
            // Pretty, coloured output in development; raw JSON in production
            transport: isProd ? undefined : { target: 'pino-pretty', options: { singleLine: true } },
            // Reuse the caller's request id, or create one, and send it back
            genReqId: (req, res) => {
              const id = (req.headers['x-request-id'] as string) ?? randomUUID();
              res.setHeader('x-request-id', id);
              return id;
            },
            // Never write secrets to logs
            redact: {
              paths: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
              censor: '[redacted]',
            },
            // Health checks every 5 seconds would drown everything else
            autoLogging: { ignore: (req) => req.url?.includes('/health') ?? false },
          },
        };
      },
    }),
  ],
})
export class LoggingModule {}
```

```typescript
// src/main.ts
import { Logger } from 'nestjs-pino';

const app = await NestFactory.create(AppModule, { bufferLogs: true }); // hold start-up logs
app.useLogger(app.get(Logger));                                         // then send them to pino
```

Your services keep using Nest's built-in `Logger`; its output now goes through pino:

```typescript
private readonly logger = new Logger(DonorsService.name);

this.logger.log({ donorId, bloodGroup }, 'Donor registered'); // object first, then message
this.logger.warn(`Cooldown not finished for donor ${donorId}`);
```

A production line then looks like this:

```json
{"level":30,"time":1767000000000,"reqId":"9f1c...","context":"DonorsService","donorId":"d_7","bloodGroup":"O-","msg":"Donor registered"}
```

| Level | Use it for | Example |
|---|---|---|
| `error` | Something failed and needs attention | Payment provider returned 500 |
| `warn` | Unexpected but handled | Retrying FCM send, attempt 2 |
| `info` | Important business events | Donor registered, request closed |
| `debug` | Details for developers, off in production | The exact query parameters |

> **Note:** If you do not want an extra dependency, Nest's built-in `ConsoleLogger` can also print JSON: `NestFactory.create(AppModule, { logger: new ConsoleLogger({ json: true }) })`. In NestJS 12, objects passed after the message are attached to the same JSON entry as structured parameters.

> **Warning:** Never log passwords, tokens, full card numbers, CNIC numbers or medical details. Logs are copied to many systems and kept for months, and are read by more people than your database. Use `redact`, and log ids instead of personal data.

> **In one line:** Log one JSON object per event with a level, a request id and useful ids, redact secrets, and let a log platform do the searching.

## 24.18 An error-handling strategy

Chapter 23 introduced exception filters. In production you want one consistent policy for every error.

1. **Expected errors** (validation failed, not found, conflict, forbidden) are thrown as Nest `HttpException` subclasses with a clear message. They are logged at `warn` or not at all.
2. **Known infrastructure errors** (a Prisma unique-constraint violation) are translated into the right HTTP status in one place.
3. **Unexpected errors** (a bug, a `TypeError`) become a generic `500 Internal server error` for the client, while the full stack trace goes to the logs and to an error tracker such as Sentry.
4. **Every error response has the same shape** and includes the request id, so a user's screenshot leads you straight to the log line.

```typescript
// src/common/filters/all-exceptions.filter.ts
import {
  ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { Prisma } from '../../generated/prisma/client';

interface ErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
}

@Catch() // no argument: catch EVERYTHING
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const { httpAdapter } = this.adapterHost; // works with Express and Fastify
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<{ id?: string; method: string }>();
    const body = this.toBody(exception);

    if (body.statusCode >= 500) {
      // Full detail for us, nothing internal for the client
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }

    httpAdapter.reply(
      ctx.getResponse(),
      {
        ...body,
        path: httpAdapter.getRequestUrl(ctx.getRequest()),
        requestId: req.id, // set by pino-http (section 24.17)
        timestamp: new Date().toISOString(),
      },
      body.statusCode,
    );
  }

  private toBody(e: unknown): ErrorBody {
    if (e instanceof HttpException) {
      const res = e.getResponse();
      return typeof res === 'string'
        ? { statusCode: e.getStatus(), message: res }
        : (res as ErrorBody);
    }
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      switch (e.code) {
        case 'P2002': // unique constraint failed
          return { statusCode: HttpStatus.CONFLICT, message: 'Resource already exists' };
        case 'P2025': // record to update/delete not found
          return { statusCode: HttpStatus.NOT_FOUND, message: 'Resource not found' };
        case 'P2003': // foreign key constraint failed
          return { statusCode: HttpStatus.CONFLICT, message: 'Related resource is missing' };
      }
    }
    return { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Internal server error' };
  }
}
```

```typescript
// src/app.module.ts (providers)
import { APP_FILTER } from '@nestjs/core';
providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter } /* , guards... */],
```

> **Note:** NestJS 12 adds an `errorCode` option to HTTP exceptions, for example `throw new ConflictException('Email is already registered', { errorCode: 'EMAIL_TAKEN' })`. The code is included in the response body, so the Flutter app can show a translated Urdu message by checking a stable code instead of matching English text. On NestJS 11, put your own `code` field in the response object instead.

> **Common mistake:** Sending `exception.message` or the stack trace to the client for unknown errors. Messages such as `Invalid prisma.user.findUnique() invocation: column "passwordHash"...` reveal table names, column names and library versions to attackers. Unknown errors must always become a generic 500.

> **Common mistake:** Catching errors in every service method with `try { ... } catch (e) { console.log(e); return null; }`. The error disappears, the controller returns `200` with `null`, and nobody finds out. Let errors propagate to the global filter unless you can actually handle them.

> **In one line:** Throw meaningful HTTP exceptions for expected cases, translate infrastructure errors in one global filter, hide internal details behind a generic 500, and attach a request id to every error.

## 24.19 Environment-specific configuration

The same code runs in four places with different settings: your laptop, the CI test run, staging and production. Configuration must come from the environment (the twelve-factor app rule), be validated at start-up, and never be committed.

| File | Committed? | Used for |
|---|---|---|
| `.env.example` | Yes | Every variable name with a fake value: documentation for teammates |
| `.env` | No | Your local development values |
| `.env.test` | Usually yes (no real secrets) | Test database URL and test settings |
| `.env.production` | **Never** | Do not create it; production values live in the platform's secret settings |

### Validating with Zod

```typescript
// src/config/env.schema.ts
import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3000),        // env values are strings: coerce
  DATABASE_URL: z.string().startsWith('postgres'),
  REDIS_URL: z.string().startsWith('redis'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(2_592_000),
  CORS_ORIGINS: z.string().default('http://localhost:3001'),
  S3_BUCKET: z.string(),
  S3_REGION: z.string(),
  S3_ENDPOINT: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string(),
  S3_SECRET_ACCESS_KEY: z.string(),
  SMTP_HOST: z.string(),
  SMTP_PORT: z.coerce.number().int().default(1025),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string(),
});

export type Env = z.infer<typeof envSchema>;

// Called once at start-up by ConfigModule; a bad value stops the app immediately
export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment variables:\n${lines.join('\n')}`);
  }
  return result.data; // ConfigService returns these parsed (typed) values
}
```

```typescript
// src/app.module.ts (configuration)
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env.schema';

const env = process.env.NODE_ENV ?? 'development';

ConfigModule.forRoot({
  isGlobal: true,
  // First file that defines a variable wins; real environment variables beat all files
  envFilePath: [`.env.${env}.local`, `.env.${env}`, '.env'],
  ignoreEnvFile: env === 'production', // production uses the platform's variables only
  validate: validateEnv,
});
```

For type-safe access, inject `ConfigService<Env, true>` and call `config.get('PORT', { infer: true })`; TypeScript then knows `PORT` is a `number`.

> **Note:** NestJS 12's `@nestjs/config` also accepts any Standard Schema library (such as Zod) directly in the `validationSchema` option. The `validate` function shown here works on both NestJS 11 and 12 and gives you full control over the error message.

> **Common mistake:** Adding a new variable to your `.env` but not to `.env.example` and the production platform. The app works locally and crashes on deploy. With validation at start-up, the crash at least says exactly which variable is missing, before any user is affected.

> **In one line:** Read configuration only from the environment, validate it with a schema at start-up, keep a committed `.env.example`, and keep production secrets in the platform, never in files.

## 24.20 Unit testing with Jest and mocked providers

A **unit test** checks one class in isolation. Its dependencies are replaced by **mocks**: fake objects whose behaviour you control and whose calls you can inspect. Unit tests run in milliseconds and need no database, so you can run hundreds on every save.

> **Difference:** **Unit test vs end-to-end (e2e) test.** A unit test calls `AuthService.login()` directly with a fake Prisma and checks the logic: fast, precise, but it cannot catch a wrong SQL query or a missing guard. An e2e test sends real HTTP requests to the whole app with a real database: slower, but it proves the pieces work together. You need both (the testing pyramid from Chapter 10): many unit tests, fewer e2e tests.

By the end of section 24.12, `AuthService` depends on `PrismaService`, `PasswordService`, `TokenService` and `MailProducer`. The test module provides the real `AuthService` and fakes for everything else.

```typescript
// src/auth/auth.service.spec.ts
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';
import { PrismaService } from '../prisma/prisma.service';
import { MailProducer } from '../mail/mail.producer';

describe('AuthService', () => {
  let service: AuthService;

  // Only the methods AuthService actually calls
  const prisma = { user: { findUnique: jest.fn(), create: jest.fn() } };
  const passwords = { hash: jest.fn().mockResolvedValue('hashed'), verify: jest.fn() };
  const tokens = { issue: jest.fn().mockResolvedValue({ accessToken: 'a', refreshToken: 'r' }) };
  const mail = { welcome: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks(); // forget calls from the previous test, keep implementations

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,                                     // the real class under test
        { provide: PrismaService, useValue: prisma },    // fakes for its dependencies
        { provide: PasswordService, useValue: passwords },
        { provide: TokenService, useValue: tokens },
        { provide: MailProducer, useValue: mail },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  describe('login', () => {
    it('rejects an unknown email with the generic message', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      passwords.verify.mockResolvedValue(false);

      await expect(service.login({ email: 'x@y.pk', password: 'whatever-123' }))
        .rejects.toThrow(new UnauthorizedException('Invalid email or password'));
      expect(passwords.verify).toHaveBeenCalledTimes(1); // timing stays the same
    });

    it('rejects a wrong password', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'a@b.pk', role: 'DONOR', passwordHash: 'h' });
      passwords.verify.mockResolvedValue(false);

      await expect(service.login({ email: 'a@b.pk', password: 'wrong-password' }))
        .rejects.toBeInstanceOf(UnauthorizedException);
      expect(tokens.issue).not.toHaveBeenCalled();
    });

    it('issues tokens for correct credentials', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'a@b.pk', role: 'DONOR', passwordHash: 'h' });
      passwords.verify.mockResolvedValue(true);

      await expect(service.login({ email: 'a@b.pk', password: 'right-password' }))
        .resolves.toMatchObject({ accessToken: 'a', refreshToken: 'r' });
      expect(tokens.issue).toHaveBeenCalledWith({ id: 'u1', role: 'DONOR' });
    });
  });

  describe('register', () => {
    it('refuses a duplicate email', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1' });
      await expect(service.register({ email: 'a@b.pk', password: 'long-password' }))
        .rejects.toBeInstanceOf(ConflictException);
      expect(prisma.user.create).not.toHaveBeenCalled();
    });

    it('creates the user and queues a welcome email', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({ id: 'u2', email: 'n@b.pk', role: 'DONOR' });

      await service.register({ email: 'n@b.pk', password: 'long-password' });
      expect(passwords.hash).toHaveBeenCalledWith('long-password');
      expect(mail.welcome).toHaveBeenCalledWith('u2', 'n@b.pk');
    });
  });
});
```

### Testing a guard

Guards are plain classes, so you can test them with a hand-made `ExecutionContext`.

```typescript
// src/common/guards/roles.guard.spec.ts
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

function contextWithUser(user: unknown): ExecutionContext {
  return {
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const reflector = { getAllAndOverride: jest.fn() } as unknown as Reflector;
  const guard = new RolesGuard(reflector);

  it('allows any logged-in user when no roles are required', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(undefined);
    expect(guard.canActivate(contextWithUser({ id: 'u1', role: 'DONOR' }))).toBe(true);
  });

  it('blocks a donor from an admin route', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(['ADMIN']);
    expect(() => guard.canActivate(contextWithUser({ id: 'u1', role: 'DONOR' })))
      .toThrow(ForbiddenException);
  });
});
```

```bash
npm test                         # all *.spec.ts files under src/
npm test -- auth.service         # only files whose path matches "auth.service"
npm run test:watch               # re-run on save
npm run test:cov                 # coverage report in coverage/
```

> **Note:** NestJS 12 projects generated as ESM use **Vitest** by default; CommonJS projects still use Jest. The test code is almost identical: `vi.fn()` instead of `jest.fn()`, and `@nestjs/testing` works with both. NestJS 12 packages are ESM-only, so Jest needs Node.js 24.9 or later to load them.

> **Common mistake:** Mocking so much that the test only checks the mocks. A test that sets `prisma.user.findUnique` to return a user and then asserts that the service returned that same user proves nothing. Test the decisions your code makes: which error, which branch, which call with which arguments.

> **In one line:** Unit tests build a tiny Nest module with the real class and fake dependencies, then check the class's decisions in milliseconds.

## 24.21 End-to-end tests with supertest and a test database

E2E tests start the whole Nest application in memory and call it over HTTP with **supertest**. They catch the things unit tests cannot: a forgotten `@Public()`, a guard in the wrong order, a Prisma query that violates a constraint, an IDOR hole.

### A separate test database

Never run tests against your development database: tests delete data. Run a second PostgreSQL on another port.

```yaml
# docker-compose.test.yml
services:
  postgres-test:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: test
      POSTGRES_PASSWORD: test
      POSTGRES_DB: bloodbridge_test
    ports:
      - '5433:5432'
    tmpfs:
      - /var/lib/postgresql/data   # data in RAM: fast, and wiped when stopped
  redis-test:
    image: redis:7-alpine
    ports:
      - '6380:6379'
```

```ini
# .env.test (no real secrets, safe to commit)
NODE_ENV=test
DATABASE_URL=postgresql://test:test@localhost:5433/bloodbridge_test
REDIS_URL=redis://localhost:6380
JWT_ACCESS_SECRET=test-secret-test-secret-test-secret-123
S3_BUCKET=test
S3_REGION=auto
S3_ACCESS_KEY_ID=test
S3_SECRET_ACCESS_KEY=test
SMTP_HOST=localhost
MAIL_FROM=test@bloodbridge.local
```

```json
{
  "scripts": {
    "test:e2e:db": "docker compose -f docker-compose.test.yml up -d",
    "pretest:e2e": "dotenv -e .env.test -- prisma migrate deploy",
    "test:e2e": "dotenv -e .env.test -- jest --config ./test/jest-e2e.json --runInBand"
  }
}
```

`dotenv` here is the `dotenv-cli` package (`npm install -D dotenv-cli`), which loads `.env.test` before running a command. `--runInBand` runs test files one at a time, because they share one database.

> **Tip:** Rate limits get in the way of tests that log in many times. Add `skipIf: () => process.env.NODE_ENV === 'test'` to the `ThrottlerModule.forRoot` options, and write one dedicated test that checks the login limit with the limiter switched on.

### Sharing the app setup between `main.ts` and tests

If tests build the app differently from `main.ts` (no global prefix, no `ValidationPipe`), they test a different app. Put the setup in one function and call it from both places.

```typescript
// src/app.setup.ts
import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' }); // /api/v1/...
  app.use(helmet());
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.enableShutdownHooks();
}
```

### The e2e test

```typescript
// test/auth.e2e-spec.ts
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';
import { MailProducer } from '../src/mail/mail.producer';

describe('Auth, rotation and ownership (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailProducer) // do not queue real emails
      .useValue({ welcome: jest.fn(), passwordReset: jest.fn() })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app); // exactly the same setup as production
    await app.init();
    prisma = app.get(PrismaService);
  });

  // A clean database for every test, so tests never depend on each other
  beforeEach(async () => {
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "RefreshToken", "Donor", "User" RESTART IDENTITY CASCADE',
    );
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  async function signUp(email: string) {
    const res = await http()
      .post('/api/v1/auth/register')
      .set('X-Client', 'mobile') // tokens in the body, as for the Flutter app
      .send({ email, password: 'a-long-test-password' })
      .expect(201);
    return res.body as { accessToken: string; refreshToken: string };
  }

  it('protects /auth/me', async () => {
    await http().get('/api/v1/auth/me').expect(401);

    const { accessToken } = await signUp('ayesha@test.pk');
    const me = await http()
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(me.body.role).toBe('DONOR');
  });

  it('rotates refresh tokens and detects reuse', async () => {
    const { refreshToken: rt1 } = await signUp('bilal@test.pk');

    const first = await http().post('/api/v1/auth/refresh').send({ refreshToken: rt1 }).expect(200);
    const rt2 = first.body.refreshToken as string;
    expect(rt2).not.toBe(rt1);

    // Reusing RT1 is treated as theft...
    await http().post('/api/v1/auth/refresh').send({ refreshToken: rt1 }).expect(401);
    // ...and the whole family, including RT2, is now revoked
    await http().post('/api/v1/auth/refresh').send({ refreshToken: rt2 }).expect(401);
  });

  it('does not let one donor read another donor (IDOR)', async () => {
    const a = await signUp('a@test.pk');
    const b = await signUp('b@test.pk');

    // Donor A creates a profile (fields from the Chapter 23 donors module)
    const created = await http()
      .post('/api/v1/donors')
      .set('Authorization', `Bearer ${a.accessToken}`)
      .send({ fullName: 'Donor A', bloodGroup: 'O_NEG', city: 'Lahore' })
      .expect(201);

    // The donors module creates an empty medical record with every profile,
    // so the owner can read it...
    await http()
      .get(`/api/v1/donors/${created.body.id}/medical`)
      .set('Authorization', `Bearer ${a.accessToken}`)
      .expect(200);

    // ...but donor B asking for A's details must see "does not exist"
    await http()
      .get(`/api/v1/donors/${created.body.id}/medical`)
      .set('Authorization', `Bearer ${b.accessToken}`)
      .expect(404);
  });

  it('rejects unknown fields such as userId in the body', async () => {
    const a = await signUp('c@test.pk');
    await http()
      .post('/api/v1/donors')
      .set('Authorization', `Bearer ${a.accessToken}`)
      .send({ fullName: 'X', bloodGroup: 'A_POS', city: 'Multan', userId: 'someone-else' })
      .expect(400);
  });
});
```

The e2e Jest configuration lives in `test/jest-e2e.json`:

```json
{
  "moduleFileExtensions": ["js", "json", "ts"],
  "rootDir": ".",
  "testEnvironment": "node",
  "testRegex": ".e2e-spec.ts$",
  "transform": { "^.+\\.(t|j)s$": "ts-jest" }
}
```

```bash
npm run test:e2e:db     # start the test PostgreSQL and Redis
npm run test:e2e        # migrate the test database, then run the e2e suite
```

> **Common mistake:** Forgetting `await app.close()` in `afterAll`. Prisma connections, BullMQ workers and Redis clients stay open, Jest prints "Jest did not exit one second after the test run has completed" and CI hangs until it times out.

> **Real-world example:** The BloodBridge CI pipeline (Chapter 34) starts PostgreSQL and Redis as service containers, runs `prisma migrate deploy` against the empty test database, then runs the unit and e2e suites. The IDOR test above once caught a regression where a new "export my data" endpoint used `findUnique({ where: { id } })` without the owner condition; the pull request could not be merged until it was fixed.

> **In one line:** E2E tests run the real app, set up exactly like production, against a disposable database, and prove that authentication, authorisation and ownership actually hold.

> **Looking ahead:** Tools such as **Testcontainers**, which has a Node.js version, start a real PostgreSQL or Redis container from inside the test code and remove it when the tests finish. Docker bought AtomicJar, the company behind it, in 2023, and the approach is spreading across languages. Expect e2e suites to rely less on a separately started test database and more on containers created for each test run, so tests behave the same on a laptop and in CI. Mocking the database in e2e tests is likely to become even less accepted. What to learn now: the setup this section uses, with a disposable database, migrations before the tests and clean data between them, because Testcontainers automates exactly those steps.

## 24.22 Dockerising a NestJS app

You now have an API, a worker, PostgreSQL and Redis. Installing all of them by hand on every laptop and server is slow and fragile. A **Docker image** packages your compiled app, the exact Node.js version and the production dependencies into one file that runs the same way everywhere. Chapter 33 (Docker and Docker Compose) explains images, containers and layers in depth. This section applies them to a NestJS project.

> **The problem it solved:** Before containers, a deploy meant "SSH into the server, install Node, run `npm install`, hope the server has the same Node and OpenSSL versions as your laptop". A package that compiled native code (argon2, bcrypt) could build fine on macOS and fail on Ubuntu. Docker (released by dotCloud, later Docker Inc., in 2013) made the whole runtime part of the artefact you ship, so "it works on my machine" becomes "it works in this image", and the image is what runs in production.

> **Analogy:** Back to the office building. Instead of building each office from raw bricks on site, you build one prefabricated office unit in the factory (the image), test it there, and crane identical copies onto any plot of land (servers). The factory floor with its tools (TypeScript, the Nest CLI, dev dependencies) never leaves the factory.

### What goes into the image

A NestJS project needs TypeScript and the Nest CLI to **build**, but only `dist/` and production dependencies to **run**. A **multi-stage build** uses one stage to compile and a second, clean stage to run, so the final image contains no compilers, no tests and no source code.

```text
Stage "deps"     npm ci (all dependencies, including dev)
      │
      ▼
Stage "build"    copy source, prisma generate, nest build ──► dist/
      │          (this stage is also used to run migrations)
      ▼
Stage "prod-deps" npm ci --omit=dev (runtime packages only)
      │
      ▼
Stage "runtime"  node:24-alpine + prod node_modules + dist/
                 runs as user "node", no source, no dev tools
```

### `.dockerignore`

`docker build` sends the project folder to Docker as the **build context**. Without a `.dockerignore`, that includes `node_modules` (hundreds of megabytes), your `.env` with real secrets and the `.git` history.

```text
# .dockerignore
node_modules
dist
coverage
.git
.env
.env.*
!.env.example
*.log
test
docker-compose*.yml
Dockerfile
```

> **Warning:** If `.env` is not in `.dockerignore` and your Dockerfile has `COPY . .`, your production secrets are baked into an image layer. Anyone who can pull the image (a teammate, a public registry, a leaked CI token) can read them with `docker history` or by extracting the layer. Deleting the file in a later layer does not remove it from the earlier one.

### The Dockerfile

```dockerfile
# syntax=docker/dockerfile:1
# Dockerfile (the syntax line must stay first: it is a parser directive)
# Docker comments must be on their own line; a trailing '#' becomes part of the command

# ---------- 1. Install all dependencies (cached until package*.json changes) ----------
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------- 2. Generate the Prisma client and compile TypeScript ----------
FROM node:24-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# prisma.config.ts reads DATABASE_URL; generate does not connect, so a placeholder is enough
RUN DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder" \
    npx prisma generate
# nest build -> dist/main.js and dist/worker.js
RUN npm run build

# ---------- 3. Production dependencies only ----------
FROM node:24-alpine AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ---------- 4. The small image that actually runs ----------
FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
# Never run the app as root inside the container
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/v1/health/live > /dev/null || exit 1
# Start node directly (exec form), so it receives SIGTERM itself
CMD ["node", "dist/main.js"]
```

Line by line, the important decisions are these:

| Line | Why |
|---|---|
| `FROM node:24-alpine` | A small official image with a fixed Node major version. Every stage uses the same one, so native modules match |
| `COPY package*.json` then `RUN npm ci` | Docker caches each layer. Dependencies are reinstalled only when the lock file changes, not on every code edit |
| `npm ci` | Installs exactly what `package-lock.json` says and fails if it disagrees with `package.json` (Chapter 3) |
| `prisma generate` in the build stage | With the `prisma-client` generator, the client is TypeScript inside `src/generated`, so `nest build` compiles it into `dist/` |
| `--omit=dev` | Leaves out TypeScript, Jest, the Nest CLI and ESLint, which saves hundreds of megabytes |
| `USER node` | The official image has a non-root user called `node`. If an attacker gets code execution, they are not root in the container |
| `HEALTHCHECK` | Docker marks the container `unhealthy` if liveness fails; Compose and some platforms act on it. Alpine's built-in `wget` avoids installing `curl` |
| `CMD ["node", ...]` | The exec form (JSON array) runs Node as process 1, so `SIGTERM` reaches Nest and the shutdown hooks from section 24.16 run |

> **Difference:** **`CMD ["node", "dist/main.js"]` vs `CMD npm run start:prod`.** The exec form starts Node directly, so when Docker sends `SIGTERM` on deploy, Nest receives it and shuts down gracefully. Going through `npm` (or the shell form `CMD node dist/main.js`, which wraps the command in `/bin/sh -c`) adds a parent process that may not forward the signal. Docker then waits its timeout (10 seconds by default) and kills the app with `SIGKILL`, cutting requests and jobs in half.

> **Difference:** **`npm install` vs `npm ci` in a Dockerfile.** `npm install` may update `package-lock.json` and resolve slightly different versions on different days. `npm ci` deletes `node_modules`, installs exactly the locked versions and fails loudly if the lock file is out of date. Images must be reproducible, so always use `npm ci`.

> **Common mistake:** The Prisma 7 `prisma.config.ts` file lives in the project root. If `tsconfig.build.json` does not exclude it, TypeScript sees files in both the root and `src/`, so the output moves to `dist/src/main.js` and the container fails with "Cannot find module '/app/dist/main.js'". Add `"prisma.config.ts"` to the `exclude` list in `tsconfig.build.json`, then check with `ls dist` after `npm run build`.

> **Common mistake:** Running `npm ci` on your Mac and copying `node_modules` into a Linux image. Packages with native code (argon2, bcrypt, sharp) contain binaries compiled for the machine that installed them, and the container crashes with "invalid ELF header" or "Error loading shared library". Install dependencies inside the image, and keep `node_modules` in `.dockerignore`.

### One image, two processes

Section 24.12 split the app into an HTTP API (`dist/main.js`) and a BullMQ worker (`dist/worker.js`). Both come from the same codebase, so build one image and override the command for the worker. One image means one build, one security scan and no chance of the API and worker running different versions of a shared service.

### Migrations as a separate step

Production databases are changed with `prisma migrate deploy` (Chapter 31), which applies pending migration files and never resets data. The runtime image has no Prisma CLI (it is a dev dependency), so run migrations from the `build` stage, once per deploy, **before** new API containers start.

> **Difference:** **`prisma migrate dev` vs `prisma migrate deploy`.** `migrate dev` is for your laptop: it compares the schema with the database, creates new migration files and may offer to reset the database. `migrate deploy` is for CI and production: it only applies existing, committed migration files in order and never creates or resets anything.

> **Warning:** Do not run migrations inside `main.ts` or in the `CMD` of every API container. With three replicas starting at once, three processes race to apply the same migration. Run migrations exactly once per deploy, as a separate job or pipeline step, and make the API wait for it.

### `docker-compose.yml` for the whole stack

Docker Compose describes several containers and how they connect. This file runs the complete BloodBridge back end on any machine with Docker installed.

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: bloodbridge
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD in .env}
      POSTGRES_DB: bloodbridge
    volumes:
      - pgdata:/var/lib/postgresql/data      # named volume: data survives restarts
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U bloodbridge -d bloodbridge']
      interval: 5s
      timeout: 3s
      retries: 10

  redis:
    image: redis:7-alpine
    command: ['redis-server', '--appendonly', 'yes'] # persist queued jobs to disk
    volumes:
      - redisdata:/data
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 5s
      timeout: 3s
      retries: 10

  mailpit:
    image: axllent/mailpit                     # catches all emails (section 24.10)
    ports:
      - '8025:8025'                            # web inbox at http://localhost:8025

  migrate:
    build:
      context: .
      target: build                            # the stage that still has the Prisma CLI
    command: ['npx', 'prisma', 'migrate', 'deploy']
    env_file: .env.docker
    depends_on:
      postgres:
        condition: service_healthy

  api:
    build: .                                   # final "runtime" stage
    image: bloodbridge-api:local
    env_file: .env.docker
    ports:
      - '3000:3000'
    depends_on:
      migrate:
        condition: service_completed_successfully
      redis:
        condition: service_healthy
    restart: unless-stopped
    stop_grace_period: 30s                     # time for graceful shutdown before SIGKILL

  worker:
    image: bloodbridge-api:local               # same image as the API
    command: ['node', 'dist/worker.js']        # different entry point
    env_file: .env.docker
    depends_on:
      api:
        condition: service_started
    restart: unless-stopped
    stop_grace_period: 60s                     # long jobs need longer to finish

volumes:
  pgdata:
  redisdata:
```

```ini
# .env.docker (not committed: real values for the Compose stack)
NODE_ENV=production
PORT=3000
# Inside Compose, other containers are reached by their service name, not localhost
DATABASE_URL=postgresql://bloodbridge:change-me@postgres:5432/bloodbridge
REDIS_URL=redis://redis:6379
JWT_ACCESS_SECRET=replace-with-64-random-characters-from-openssl-rand-hex-32
CORS_ORIGINS=http://localhost:3001
S3_BUCKET=bloodbridge-dev
S3_REGION=auto
S3_ACCESS_KEY_ID=replace-me
S3_SECRET_ACCESS_KEY=replace-me
SMTP_HOST=mailpit
SMTP_PORT=1025
MAIL_FROM=BloodBridge <no-reply@bloodbridge.pk>
```

`${POSTGRES_PASSWORD:?...}` is read from a plain `.env` file next to `docker-compose.yml` (Compose loads it automatically for variable substitution) and stops Compose with a clear message if it is missing. `env_file` is a different thing: it passes every line of `.env.docker` into the container as environment variables, where the Zod schema from section 24.19 validates them.

> **Common mistake:** Using `localhost` in `DATABASE_URL` inside a container. Inside the `api` container, `localhost` is the `api` container itself, where no PostgreSQL is running, so you get `ECONNREFUSED 127.0.0.1:5432`. Compose puts all services on one network where each is reachable by its service name: `postgres`, `redis`, `mailpit`.

> **Difference:** **`depends_on` vs `depends_on` with a condition.** A plain `depends_on: [postgres]` only waits until the PostgreSQL container has *started*, which is several seconds before it accepts connections. `condition: service_healthy` waits for its health check to pass, and `service_completed_successfully` waits for a one-off container such as `migrate` to exit with code 0.

### How environment-specific config reaches the container

Section 24.19 said production reads configuration from the environment, never from files. With Docker this fits naturally. The image is identical in every environment, and only the variables change:

| Environment | Where the variables come from |
|---|---|
| Your laptop (no Docker) | `.env`, loaded by `ConfigModule` |
| Your laptop (Compose) | `env_file: .env.docker` |
| CI e2e tests | `.env.test` plus CI service containers (Chapter 34) |
| Staging / production | The platform's secret settings (Railway, Render, Fly.io, ECS task definition) |

> **Key idea:** Build once, configure at run time. The exact image that passed the tests in CI is promoted to staging and then to production, with different environment variables each time. Never build a separate image per environment with secrets inside it.

### Commands

```bash
# Build and run the whole stack in the background
docker compose up -d --build

# Watch API logs (pino JSON lines)
docker compose logs -f api

# Check container state and health
docker compose ps

# Readiness through the published port
curl -s http://localhost:3000/api/v1/health/ready

# Open a shell inside the running API container (as user node)
docker compose exec api sh

# Rebuild only the API after a code change
docker compose up -d --build api worker

# Stop everything; add -v ONLY if you also want to delete the database volume
docker compose down

# How big is the final image?
docker image ls bloodbridge-api
```

> **Warning:** `docker compose down -v` deletes the named volumes, which means your PostgreSQL data and queued Redis jobs. It is useful to start fresh on your laptop, and a disaster if you type it on a server.

> **Tip:** For tagging images in CI, use the Git commit SHA, for example `docker build -t registry.example.com/bloodbridge-api:$(git rev-parse --short HEAD) .`. A tag such as `latest` tells you nothing when you need to roll back; a commit SHA tells you exactly which code is running.

> **Real-world example:** NOX runs its API as three containers behind a load balancer and two worker containers that process GPS batch inserts and alert fan-out, all from one image tagged with the commit SHA. A deploy runs the `migrate` job once, waits for it to succeed, then replaces API containers one by one; each old container fails readiness during its 5-second Terminus shutdown window, so the load balancer drains it before Docker stops it.

> **In one line:** A multi-stage Dockerfile compiles in one stage and runs `dist/` as a non-root user in a small clean stage, one image serves both API and worker, migrations run once per deploy, and every environment differs only in its variables.

> **Looking ahead:** After several large supply-chain attacks, the US government and many large customers began asking vendors for a **software bill of materials** (SBOM), a list of every package inside what they ship. Docker can already generate SBOMs and attestations during a build, and tools such as Sigstore's cosign sign images so a server can check where an image came from. Expect signed images, SBOMs and automatic scanning of base images to become a normal part of CI, not an extra for big companies. Expect smaller base images with fewer packages, such as distroless images, to become more common for the same reason. What to learn now: what is inside your image, how to rebuild it when the Node base image gets a security fix, and how to read a scan report.

## 24.23 Performance: the Fastify adapter, compression and the usual suspects

Most slow APIs are slow because of the database, not the framework. Before you change anything, measure. Then fix the biggest cost first: missing indexes and N+1 queries (Chapter 31), then repeated reads (the cache in section 24.13), then the HTTP layer. This section covers the HTTP layer: switching Nest from Express to Fastify, compressing responses, and a few Node.js settings that cause real production incidents.

### Measure first with autocannon

**autocannon** is a load-testing tool for HTTP written in Node. It opens many connections at once and reports requests per second and latency percentiles.

```bash
# 100 concurrent connections for 10 seconds against a cheap endpoint
npx autocannon -c 100 -d 10 http://localhost:3000/api/v1/health/live

# A real endpoint with a token (copy one from a login response)
npx autocannon -c 50 -d 20 \
  -H "Authorization: Bearer $TOKEN" \
  "http://localhost:3000/api/v1/donors/nearby?lat=31.52&lng=74.35&radiusKm=10"
```

Look at three numbers: **requests per second** (throughput), **p50 latency** (a typical request) and **p99 latency** (the slowest 1%, which is what your unluckiest users feel). Run the same command before and after every change, on the same machine, with the production build (`npm run build && node dist/main.js`), not `start:dev`.

> **Difference:** **Throughput vs latency.** Throughput is how many requests per second the server completes. Latency is how long one request takes. Adding a cache usually improves both. Adding more instances improves throughput but not the latency of one slow query. A p99 of 2 seconds with a p50 of 40 ms usually means one slow path (a cold cache, a missing index, a blocked event loop), not a slow framework.

> **Common mistake:** Load-testing with `npm run start:dev`. Watch mode, source maps, debug logging and `pino-pretty` make the app several times slower than in production, so you optimise the wrong thing. Always benchmark the compiled build with `NODE_ENV=production`.

### Express vs Fastify

> **The problem it solved:** Express (2010) was designed before `async`/`await` and before JSON APIs dominated. Every request passes through a chain of middleware functions, and responses are serialised with plain `JSON.stringify`. **Fastify** (started by Matteo Collina and Tomas Della Vedova, first released in 2016) was built for speed and low overhead: a fast radix-tree router, a plugin system with encapsulation, built-in pino logging, and JSON schema-based serialisation. Nest supports both through **platform adapters**, so your controllers and services do not change.

> **Difference:** **Express adapter vs Fastify adapter.** `@nestjs/platform-express` is the default: the largest middleware ecosystem, every tutorial and library assumes it, and Multer works out of the box. `@nestjs/platform-fastify` has noticeably lower per-request overhead and better throughput on simple endpoints, but Express middleware must be replaced by Fastify plugins and any code that touches the raw `req`/`res` objects must change. Choose Express by default; choose Fastify when you have measured that the HTTP layer is a real cost, or when you start a high-traffic service from scratch.

What changes and what stays the same:

| Part of the app | With Fastify |
|---|---|
| Controllers, services, modules, DTOs, pipes, guards, interceptors | Unchanged |
| `AllExceptionsFilter` (section 24.18) | Unchanged, because it uses `HttpAdapterHost` |
| `helmet` | Use the `@fastify/helmet` plugin |
| `cookie-parser`, `res.cookie()` | Use `@fastify/cookie`, then `reply.setCookie()` |
| `app.set('trust proxy', 1)` | `new FastifyAdapter({ trustProxy: 1 })` |
| `app.useBodyParser('json', { limit })` | `new FastifyAdapter({ bodyLimit: ... })` in bytes |
| `compression` middleware | Use the `@fastify/compress` plugin |
| Multer `FileInterceptor` | See the note in section 24.9 (multipart support for Fastify) |
| `import { Request, Response } from 'express'` | `FastifyRequest`, `FastifyReply` from `fastify` |
| `app.listen(3000)` | `app.listen(3000, '0.0.0.0')` inside containers |

### Switching to Fastify

```bash
npm install @nestjs/platform-fastify @fastify/helmet @fastify/cookie @fastify/compress
npm uninstall @nestjs/platform-express helmet cookie-parser compression @types/cookie-parser
```

The setup function from section 24.21 becomes Fastify-specific. Plugins are registered with `await app.register(...)`, so the function is now `async`.

```typescript
// src/app.setup.ts (Fastify version)
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFastifyApplication } from '@nestjs/platform-fastify';
import compression from '@fastify/compress';
import fastifyCookie from '@fastify/cookie';
import helmet from '@fastify/helmet';

export async function configureApp(app: NestFastifyApplication): Promise<void> {
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  await app.register(helmet);                     // same headers as helmet() for Express
  await app.register(fastifyCookie);              // fills request.cookies
  await app.register(compression, {
    encodings: ['gzip', 'deflate'],               // skip Brotli: smaller but slower
    threshold: 1024,                              // do not bother below 1 KB
  });

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.enableShutdownHooks();
}
```

```typescript
// src/main.ts (Fastify version)
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      trustProxy: 1,           // one proxy hop in front (section 24.14)
      bodyLimit: 100 * 1024,   // 100 KB JSON limit (section 24.15)
    }),
    { bufferLogs: true },
  );
  app.useLogger(app.get(Logger));

  const config = app.get(ConfigService);
  app.enableCors({
    origin: config.getOrThrow<string>('CORS_ORIGINS').split(','),
    credentials: true,
  });

  await configureApp(app);

  // Fastify listens on 127.0.0.1 by default; inside Docker that is unreachable from outside
  await app.listen(config.getOrThrow<number>('PORT'), '0.0.0.0');
}
bootstrap();
```

The refresh-token cookie from section 24.6 changes from Express's `res.cookie()` to Fastify's `reply.setCookie()`. The options are the same idea with the same names:

```typescript
// src/auth/auth.controller.ts (Fastify version of the cookie part)
import { Controller, Post, Req, Res } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';

@Controller('auth')
export class AuthController {
  @Post('refresh')
  async refresh(
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply, // passthrough: Nest still sends the body
  ) {
    const incoming = req.cookies['refresh_token'];   // filled by @fastify/cookie
    // ... rotate the token exactly as in section 24.6 ...
    const next = { accessToken: 'new-access', refreshToken: 'new-refresh' };

    reply.setCookie('refresh_token', next.refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/api/v1/auth',
      maxAge: 30 * 24 * 60 * 60, // seconds in Fastify (Express uses milliseconds)
    });
    return { accessToken: next.accessToken };
  }
}
```

> **Common mistake:** Copying `maxAge` straight from the Express version. Express's `res.cookie()` takes `maxAge` in **milliseconds**; `@fastify/cookie` takes it in **seconds**. A 30-day cookie written as `30 * 24 * 60 * 60 * 1000` becomes a cookie that lasts about 82 years.

E2E tests need one extra line, because a Fastify app must finish loading its plugins before supertest can call it:

```typescript
// test/auth.e2e-spec.ts (Fastify version of beforeAll)
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';

app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
await configureApp(app);
await app.init();
await app.getHttpAdapter().getInstance().ready(); // wait for Fastify plugins
```

> **Note:** `nestjs-pino` works with both adapters, so section 24.17 needs no change. Fastify also has its own built-in pino logger (`new FastifyAdapter({ logger: true })`); do not switch on both, or every request is logged twice.

### Compression

**Compression** shrinks response bodies before they are sent. JSON is very repetitive (the same keys appear in every object of a list), so gzip often makes a list endpoint several times smaller. The browser or the Dart `http` client sends `Accept-Encoding: gzip, deflate, br`, the server picks one and replies with `Content-Encoding: gzip`, and the client decompresses automatically.

With the Express adapter, compression is one middleware:

```typescript
// src/app.setup.ts (Express version)
import compression from 'compression';

app.use(compression({ threshold: 1024 })); // only compress bodies larger than 1 KB
```

> **Try it:** Call a list endpoint with and without compression and compare the sizes: `curl -s -o /dev/null -w '%{size_download}\n' http://localhost:3000/api/v1/pharmacies` and then the same command with `-H 'Accept-Encoding: gzip'`. The second number is the compressed size actually sent over the network.

> **Difference:** **Compressing in Node vs at the proxy.** Compression costs CPU, and Node runs your JavaScript on one main thread. A reverse proxy or CDN in front of the app (Nginx, Cloudflare, most platform load balancers) can compress in optimised native code and cache the result. If such a layer exists and compresses, leave Node alone. Compress in Nest only when the API is exposed directly, for example a single VPS with no proxy. Never do both: it wastes CPU twice.

> **Common mistake:** Compressing everything. Images, PDFs and video are already compressed, so gzip spends CPU and saves nothing. Server-Sent Events and streamed responses can be held back in the compression buffer until it fills, so events arrive late. Keep a size threshold, let the library skip binary content types, and exclude streaming routes.

### Node.js settings that bite in production

**Keep-alive timeouts behind a load balancer.** Load balancers keep connections to your app open and reuse them. If Node closes an idle connection at the exact moment the load balancer sends a new request on it, the user sees a random `502 Bad Gateway`. The fix is to make Node's keep-alive timeout **longer** than the load balancer's idle timeout (60 seconds on AWS Application Load Balancers by default). Node's own default is only 5 seconds; Fastify's default is already longer.

```typescript
// src/main.ts (Express adapter): after app.listen()
const server = app.getHttpServer();
server.keepAliveTimeout = 65_000; // longer than the load balancer's 60 s idle timeout
server.headersTimeout = 66_000;   // must be greater than keepAliveTimeout
```

**Do not block the event loop.** One synchronous loop over 50,000 donors, a large `JSON.parse`, or a CPU-heavy image resize blocks every other request on that instance. Move heavy work to a BullMQ worker (section 24.12), process data in pages, and push filtering into SQL.

**Return less data.** Use Prisma `select` to return only the fields the screen needs, paginate every list (Chapter 23), and never return a whole table. Smaller responses help more than any compression setting.

**Scale out, not up.** Node runs your JavaScript on one CPU core. Rather than the `cluster` module, run several identical containers (one per core or more) behind the load balancer. This works because the API is **stateless**: sessions live in tokens, cache and rate-limit counters live in Redis, files live in S3.

**Size the database connection pool.** Each instance opens a pool of PostgreSQL connections. Five instances with 20 connections each need 100 connections, which is the default `max_connections` of PostgreSQL. Add instances without checking this and new connections start to fail. Chapter 29 covers PgBouncer, which shares a small number of real connections between many app instances.

| Problem you measured | First thing to try |
|---|---|
| One endpoint is slow, others are fine | `EXPLAIN ANALYZE` the query, add an index, remove N+1 (Chapter 31) |
| The same data is read again and again | Cache-aside with Redis (24.13) |
| Large JSON lists | `select` fewer fields, paginate, then compress |
| High p99 on every endpoint | Look for event-loop blocking; move work to a queue (24.12) |
| CPU at 100% on simple endpoints | Fastify adapter, more instances |
| Random 502s behind a load balancer | Keep-alive timeout longer than the balancer's |
| "too many connections" from PostgreSQL | Smaller pool per instance, or PgBouncer |

> **Real-world example:** Pillpoint's "search medicine near me" endpoint returned every matching pharmacy with its full stock list. Under an autocannon test with 50 connections, p99 was over a second. Selecting only `id`, `name`, `lat`, `lng` and the stock count for the searched medicine, adding a composite index on `(medicineId, pharmacyId)`, and caching popular searches for 60 seconds cut the response from about 180 KB to under 10 KB and p99 to well under 200 ms. Switching to Fastify was tried afterwards and helped far less than those three changes.

> **In one line:** Measure with autocannon on a production build, fix queries and data size first, then consider Fastify and compression, and set keep-alive timeouts and pool sizes so scaling out does not cause new failures.

## 24.24 Putting it all together: one urgent blood request, end to end

You have added more than twenty pieces to the BloodBridge API. This section follows one real request through all of them, then walks through shipping the result and checking it in production. Use it as a mental map and as a checklist for your own projects.

### The scenario

A hospital staff member, logged in to the BloodBridge Flutter app with the `HOSPITAL` role, creates an urgent request for O-negative blood in Lahore. The API must save the request, find eligible donors within 10 km who have not donated in the last 90 days, notify them, and answer the hospital immediately.

### The journey of `POST /api/v1/requests`

```text
Flutter app (HOSPITAL user)
  │  POST /api/v1/requests
  │  Authorization: Bearer <access token>
  │  { bloodGroup: "O_NEG", units: 2, lat, lng, urgent: true }
  ▼
Load balancer / proxy ── TLS ends here; adds X-Forwarded-For (24.14)
  ▼
Container "api" (non-root, from the image of 24.22)
  │
  ├─ pino-http: request id 9f1c..., start timer           (24.17)
  ├─ helmet headers, CORS check, 100 KB body limit         (24.15)
  ├─ ThrottlerGuard: within 10/s and 120/min for this IP? (24.14)
  ├─ JwtAuthGuard: signature valid, not expired? -> user   (24.4)
  ├─ RolesGuard: @Roles(['HOSPITAL']) satisfied?           (24.7)
  ├─ ValidationPipe: DTO valid, no unknown fields?         (Chapter 23)
  ▼
RequestsController.create(@CurrentUser() user, dto)        (24.7)
  ▼
RequestsService.create()
  ├─ Prisma: INSERT BloodRequest (hospitalId = user.id)    (24.8)
  ├─ BullMQ: add "fan-out" job { requestId }, jobId fixed  (24.12)
  └─ cache: delete "requests:open:lahore"                  (24.13)
  ▼
201 Created { id, status: "OPEN" }  ── compressed if large (24.23)
  │  any error on the way -> AllExceptionsFilter           (24.18)
  │                          { statusCode, message, requestId }
  ▼
Container "worker" (same image, dist/worker.js)
  ├─ load request, find donors: O_NEG, 10 km, 90-day cooldown
  ├─ for each donor: FCM push, queued email                (24.10)
  ├─ retries with backoff on provider errors; idempotent
  └─ logs: { reqId, requestId, notified: 37 }
```

Read the diagram as a list of questions the system answers in order. Who are you (authentication)? What may you do (roles)? Is this yours (ownership)? Is the input sane (validation)? Are you sending too much (rate limit, body limit)? Only after all of these pass does business logic run. Slow work leaves the request path through the queue. Every step writes to the same request id, so one search in the log platform shows the whole story.

> **Key idea:** Security and reliability features are layers that each request passes through in a fixed order. Cheap checks (rate limit, token signature) run first, so an attacker is rejected before your code touches the database.

### The order of global enhancers

Nest runs global and route-level pieces in a fixed order. Knowing the order explains many "why is my guard not running?" bugs.

```text
Incoming request
  1. Middleware          helmet, cookie parser, compression, pino-http
  2. Guards              ThrottlerGuard -> JwtAuthGuard -> RolesGuard
                         (global guards in the order of APP_GUARD providers)
  3. Interceptors (before) e.g. CacheInterceptor, timing
  4. Pipes               ValidationPipe, ParseUUIDPipe
  5. Controller method -> service -> Prisma / queue
  6. Interceptors (after)  can map or cache the response
  7. Exception filters   only if something threw: AllExceptionsFilter
Outgoing response
```

> **Common mistake:** Registering `RolesGuard` before `JwtAuthGuard` in the `APP_GUARD` providers. Guards run in the order they are provided, so `RolesGuard` runs while `request.user` is still empty and rejects every request with 403, or crashes reading `user.role`. Provide the throttler first, then authentication, then roles.

### Shipping it

These are the steps from a clean clone to a running, verified stack. In a real team, CI (Chapter 34) runs steps 2 to 5 on every pull request, and the deploy pipeline (Chapter 35) runs steps 6 to 9.

```bash
# 1. Get the code and the exact dependencies
git clone git@github.com:willaye/bloodbridge-api.git && cd bloodbridge-api
npm ci

# 2. Static checks
npm run lint
npx tsc --noEmit

# 3. Unit tests (no database needed)
npm test

# 4. E2E tests against a disposable PostgreSQL and Redis
npm run test:e2e:db
npm run test:e2e
docker compose -f docker-compose.test.yml down

# 5. Build the production image, tagged with the commit
docker build -t bloodbridge-api:$(git rev-parse --short HEAD) .

# 6. Start the stack (migrate runs once, then api and worker start)
cp .env.example .env.docker   # then fill in real values
docker compose up -d --build

# 7. Smoke tests
curl -s http://localhost:3000/api/v1/health/live
curl -s http://localhost:3000/api/v1/health/ready
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/api/v1/auth/me   # expect 401
curl -sI http://localhost:3000/api/v1/health/live | grep -i -E 'x-request-id|strict-transport'

# 8. Watch the first real traffic
docker compose logs -f api worker

# 9. Graceful shutdown check: no errors, jobs finish, exit code 0
docker compose stop api
docker compose ps -a
```

> **Try it:** While autocannon sends traffic to `/health/live`, run `docker compose stop api` in another terminal. With shutdown hooks and the Terminus grace period, autocannon reports no socket errors for requests already in flight, and the API logs show the shutdown sequence instead of a sudden stop.

### The production-readiness checklist

Copy this table into the README of every API you ship and tick each row.

| Area | Check | Section |
|---|---|---|
| Passwords | Hashed with argon2id (or bcrypt cost ≥ 12), never logged | 24.2 |
| Tokens | Short-lived access token, rotated hashed refresh tokens, secret ≥ 32 chars | 24.4–24.6 |
| Access | Global auth guard, `@Public()` only where intended, roles checked | 24.7 |
| Ownership | Every query for user data includes the owner condition; IDOR e2e test exists | 24.8, 24.21 |
| Input | `ValidationPipe` with `whitelist` and `forbidNonWhitelisted`; body size limit | 24.15 |
| Files | Type checked by content, size limited, stored in S3, re-encoded images | 24.9 |
| Abuse | Rate limits global and tighter on login, register, password reset | 24.14 |
| Browser | helmet on, exact CORS origin list, cookies `HttpOnly`, `Secure`, `SameSite` | 24.15 |
| Background | Slow work in BullMQ, idempotent jobs, retries with backoff | 24.12 |
| Health | `/health/live` and `/health/ready`, shutdown hooks enabled | 24.16 |
| Logs | JSON logs, request id, secrets redacted, no personal data | 24.17 |
| Errors | One global filter, generic 500s, consistent error shape | 24.18 |
| Config | Validated at start-up, `.env.example` up to date, no secrets in Git | 24.19 |
| Tests | Unit tests for services and guards, e2e for auth, rotation and ownership | 24.20, 24.21 |
| Image | Multi-stage, non-root, `npm ci`, exec-form `CMD`, `.dockerignore` | 24.22 |
| Database | `migrate deploy` once per deploy, pool size fits `max_connections` | 24.22, 24.23 |
| Performance | Measured with autocannon, lists paginated, keep-alive timeout set | 24.23 |

> **Real-world example:** Before the Pillpoint API went public, it was checked against this table. Two rows failed. The `/auth/forgot-password` route had no tighter rate limit, so a script could make the API send thousands of reset emails and get the sending domain blocked. And error responses for Google Maps time-outs included the upstream URL with the API key in its query string. Both were fixed, with a `@Throttle()` override and the global filter, and an e2e test was added for each so they could not come back.

> **In one line:** A production request passes through logging, security headers, rate limits, authentication, roles, validation and ownership checks before your logic runs, slow work leaves through a queue, and one tested image with validated configuration ships the whole thing.

## NestJS production cheat sheet

| Goal | Code or command |
|---|---|
| Hash a password | `await argon2.hash(password, { type: argon2.argon2id })` |
| Check a password | `await argon2.verify(hash, password)` |
| Sign an access token | `await jwt.signAsync({ sub: user.id, role: user.role })` |
| Verify an access token | `await jwt.verifyAsync<AccessTokenPayload>(token)` |
| Protect every route | `{ provide: APP_GUARD, useClass: JwtAuthGuard }` |
| Make a route public | `@Public()` |
| Restrict to roles | `@Roles(['HOSPITAL', 'ADMIN'])` with a global `RolesGuard` |
| Get the logged-in user | `@CurrentUser() user: AuthUser` |
| Prevent IDOR | `findFirst({ where: { id, userId: user.id } })`, then 404 if null |
| Accept one file | `@UseInterceptors(FileInterceptor('photo'))` + `ParseFilePipe` |
| Run a task on a schedule | `@Cron('0 3 * * *')` (one instance only) |
| Queue a job | `await queue.add('match', { requestId }, { jobId, attempts: 5 })` |
| Process jobs | `@Processor('alerts') class X extends WorkerHost { process(job) {} }` |
| Cache a value | `await cache.set(key, value, 60_000)` (TTL in milliseconds) |
| Rate limit a route harder | `@Throttle({ long: { limit: 5, ttl: minutes(15) } })` |
| Skip rate limiting | `@SkipThrottle()` |
| Security headers | `app.use(helmet())` or `await app.register(helmet)` (Fastify) |
| CORS for known sites | `app.enableCors({ origin: [...], credentials: true })` |
| Health endpoints | `/health/live` (process only), `/health/ready` (database, Redis) |
| Graceful shutdown | `app.enableShutdownHooks()` |
| JSON logs | `nestjs-pino` with `redact` and `genReqId` |
| Catch every error | `@Catch()` filter registered with `APP_FILTER` |
| Validate env at start-up | `ConfigModule.forRoot({ validate: validateEnv })` |
| Unit test with fakes | `Test.createTestingModule({ providers: [X, { provide: Y, useValue: fake }] })` |
| Run e2e tests | `npm run test:e2e:db && npm run test:e2e` |
| Build the image | `docker build -t bloodbridge-api:$(git rev-parse --short HEAD) .` |
| Run the whole stack | `docker compose up -d --build` |
| Apply migrations in production | `npx prisma migrate deploy` (once per deploy) |
| Switch to Fastify | `NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter())` |
| Compress responses | `app.use(compression())` or `await app.register(compression)` (Fastify) |
| Load test | `npx autocannon -c 100 -d 10 http://localhost:3000/api/v1/health/live` |

## Chapter summary

- A **production-ready** API is secure, reliable, fast enough, observable, tested and deployable. Each quality is a concrete set of code and configuration you add step by step.
- Store passwords as **slow, salted hashes** with argon2id (or bcrypt). Hashing is one-way; encryption is reversible; encoding is not security at all.
- A **JWT** is a signed, not encrypted, token with a header, a payload of claims and a signature. Keep access tokens short-lived and put nothing secret in them.
- `@nestjs/jwt` with a **global guard** and a `@Public()` decorator protects every route by default. **Passport** strategies (local and JWT) are an optional, pluggable way to do the same.
- **Refresh tokens** are long-lived, opaque, stored hashed, and **rotated** on every use. Reusing an old one revokes the whole token family. Web clients get them in an `HttpOnly` cookie; mobile clients in secure storage.
- **Role guards** with `@Roles()` handle authorisation, and `@CurrentUser()` gives clean access to the logged-in user. **Ownership checks** in every query prevent **IDOR**, the most common API vulnerability.
- **Multer** handles uploads. Validate size and real content type, prefer memory storage plus **S3**, re-encode images, and use **presigned URLs** for large files.
- Send **emails** through a queue, with Mailpit locally. Use `@nestjs/schedule` for simple **cron** tasks on one instance, and **BullMQ** with Redis for retried, idempotent **background jobs** and schedules across many instances.
- **Cache-aside** with Redis speeds up repeated reads; invalidate on writes and always set a TTL.
- `@nestjs/throttler` adds **rate limits**, tighter on login and password reset, with the real client IP behind a proxy. **helmet** adds security headers, **CORS** lists exact origins, and **body limits** reject oversized requests.
- **Terminus** exposes **liveness** and **readiness** checks, and **shutdown hooks** make deploys graceful.
- **Structured JSON logs** with pino carry a request id and redact secrets. One **global exception filter** gives every error the same shape and hides internal details behind a generic 500.
- **Configuration** comes from the environment, is **validated with Zod** at start-up, and production secrets live only in the platform.
- **Unit tests** check one class with mocked providers; **e2e tests** with supertest run the real app against a **disposable test database**, using the same setup function as `main.ts`.
- A **multi-stage Dockerfile** builds once and runs `dist/` as a non-root user with an exec-form `CMD`. One image serves the API and the worker; `prisma migrate deploy` runs once per deploy; environments differ only in their variables.
- **Measure before optimising**. Fix queries and response size first, then consider the **Fastify adapter** and **compression** (preferably at the proxy), set keep-alive timeouts above the load balancer's, and size connection pools before scaling out.

## Key terms

| Term | Simple meaning |
|---|---|
| Authentication | Checking who someone is |
| Authorisation | Checking what someone is allowed to do |
| Password hash | A one-way, salted fingerprint of a password, slow on purpose |
| Salt | Random data added to each password before hashing, so equal passwords get different hashes |
| argon2id / bcrypt | Password-hashing algorithms designed to be slow and memory- or CPU-hard |
| JWT | A signed token with a header, a payload of claims and a signature |
| Claim | One field in a JWT payload, such as `sub` or `exp` |
| Access token | A short-lived token sent with each request to prove identity |
| Refresh token | A long-lived, opaque token used only to get new access tokens |
| Token rotation | Replacing the refresh token every time it is used |
| Reuse detection | Revoking a whole token family when an old refresh token is used again |
| Guard | A Nest class that decides whether a request may reach a route |
| Passport strategy | A pluggable class that knows one way of authenticating a request |
| RBAC | Role-based access control: permissions given by role |
| IDOR | Insecure direct object reference: reading someone else's data by changing an id |
| Multer | The Express middleware Nest uses to parse `multipart/form-data` uploads |
| Presigned URL | A short-lived URL that lets a client upload or download one S3 object directly |
| Cron expression | Five fields describing when a scheduled task runs |
| Job queue | A durable list of work for background workers, here BullMQ on Redis |
| Idempotent | Safe to run more than once with the same result |
| Cache-aside | Read from the cache, and on a miss read the database and fill the cache |
| TTL | Time to live: how long a cached value or token stays valid |
| Rate limiting | Capping how many requests a client may make per time window |
| helmet | A package that sets HTTP security headers |
| CORS | The browser rule for which websites may read your API's responses |
| CSRF | A forged request from another site that carries the user's cookies |
| Liveness / readiness | "Is the process alive?" / "Can it serve traffic now?" |
| Graceful shutdown | Finishing in-flight work and closing connections before exiting |
| Structured logging | Writing logs as JSON objects with named fields |
| Request id | A unique id attached to every log line and error of one request |
| Exception filter | A Nest class that turns thrown errors into HTTP responses |
| Mock | A fake dependency whose behaviour and calls a test controls |
| E2E test | A test that calls the running app over HTTP with real dependencies |
| supertest | A library for sending HTTP requests to an app inside tests |
| Multi-stage build | A Dockerfile with separate build and runtime stages |
| Build context | The files sent to Docker when building an image |
| Exec form | `CMD ["node", "x.js"]`: runs the program directly as process 1 |
| `migrate deploy` | The Prisma command that applies committed migrations in production |
| Platform adapter | The HTTP library under Nest: Express or Fastify |
| Compression | Shrinking response bodies with gzip, deflate or Brotli |
| p99 latency | The time within which 99% of requests finish |
| Keep-alive timeout | How long the server keeps an idle connection open for reuse |

## Exercises

1. Write a small script that hashes the same password twice with argon2 and prints both hashes. Explain why they differ, and show that `argon2.verify()` accepts both.
2. Log in to your API, copy the access token and decode its header and payload with `echo '<part>' | base64 -d` (add `=` padding if needed). List every claim and say which ones the server sets and why.
3. Add a `GET /api/v1/auth/sessions` endpoint that lists the current user's active refresh-token families (created time, last used time, user agent), and a `DELETE` endpoint that revokes one family.
4. Add an `@Roles(['ADMIN'])` route that lists all users with pagination. Write a unit test for `RolesGuard` proving a `DONOR` gets 403 and an `ADMIN` passes.
5. Find a route in one of your projects that loads a record by id. Write an e2e test that proves user B cannot read user A's record, then fix the query if the test fails.
6. Add a donor profile-photo upload that accepts only JPEG, PNG or WebP up to 2 MB, re-encodes it to WebP at 512 pixels wide, and stores it in an S3-compatible bucket (MinIO locally). Return a presigned download URL.
7. Move the welcome email into a BullMQ queue with 5 attempts and exponential backoff. Stop Mailpit, register a user, watch the job fail and retry, then start Mailpit and watch it succeed.
8. Cache `GET /api/v1/pharmacies/:id` for 5 minutes with cache-aside, and invalidate it when the pharmacy is updated. Prove the second call is faster with `curl -w '%{time_total}\n'`.
9. Give `/auth/login` a limit of 5 attempts per minute. Write a test that sends 6 requests and expects the sixth to return 429.
10. Add `/health/live` and `/health/ready`. Stop the Redis container and show that readiness returns 503 while liveness still returns 200.
11. Replace every `console.log` in a project with the Nest `Logger` behind `nestjs-pino`. Make sure the `Authorization` header is redacted and that error responses contain the same request id as the log line.
12. Write the multi-stage Dockerfile and `docker-compose.yml` for one of your NestJS projects. Report the final image size, confirm with `docker compose exec api whoami` that the app does not run as root, and confirm that `docker compose stop api` exits cleanly.
13. Benchmark one list endpoint with autocannon. Then apply, one at a time, `select` with fewer fields, compression and the Fastify adapter, and record requests per second and p99 after each change. Write three sentences on which change mattered most and why.
14. Take one of your APIs through the production-readiness checklist in section 24.24. For every row that fails, open an issue describing the fix, then fix the two most serious ones.

## Interview questions

> **Interview:** How should passwords be stored, and why not encrypt them?

Passwords should be stored as hashes from a slow, salted password-hashing algorithm such as argon2id or bcrypt with a high cost. A hash is one-way, so even the server cannot recover the password; it can only hash a login attempt and compare. Encryption is reversible: anyone who steals the key along with the database can decrypt every password. The salt makes identical passwords produce different hashes and defeats precomputed tables, and the deliberate slowness makes guessing billions of candidates after a leak too expensive.

> **Interview:** Explain access and refresh tokens. Why have two, and what is rotation?

The access token is a short-lived JWT, around 15 minutes, sent with every request and verified without a database lookup. Because it cannot easily be revoked, it must expire quickly. The refresh token is long-lived, opaque and stored hashed in the database, and it is sent only to the refresh endpoint to get a new pair. With rotation, each refresh issues a new refresh token and invalidates the old one. If an old token is ever presented again, someone has copied it, so the server revokes the whole family and forces a new login. This gives the speed of stateless tokens with the control of server-side sessions.

> **Interview:** What is IDOR and how do you prevent it in NestJS?

IDOR (insecure direct object reference) happens when an endpoint loads an object by an id from the request without checking that the caller may access it, so changing `/donors/41` to `/donors/42` shows someone else's data. Authentication does not prevent it, because the attacker is a valid logged-in user. The fix is to include the owner in every query, for example `findFirst({ where: { id, userId: user.id } })`, and to return 404 rather than 403 so the existence of other records is not revealed. Admin access is an explicit, separate path. I also add an e2e test per resource that proves user B cannot read, update or delete user A's record.

> **Interview:** What is the difference between a guard, an interceptor, a pipe and an exception filter?

A guard runs before the handler and decides whether the request may proceed at all; authentication, roles and rate limiting are guards. A pipe transforms and validates the handler's arguments, such as `ValidationPipe` for DTOs or `ParseUUIDPipe`. An interceptor wraps the handler and can act before and after it, for timing, caching or mapping the response. An exception filter catches anything thrown and turns it into an HTTP response. The order is middleware, guards, interceptors before, pipes, the handler, interceptors after, and filters only when something throws.

> **Interview:** Why use a queue such as BullMQ instead of doing the work inside the request?

Work such as sending emails, push notifications to thousands of donors or calling a slow external API makes the user wait and is lost if the process crashes halfway. With a queue, the request stores a small job in Redis and returns immediately, and separate workers process jobs with retries, backoff and concurrency limits. Workers can be scaled independently of the API. Because a job can run more than once after a crash or retry, jobs must be idempotent, which I enforce with fixed job ids, recorded progress and database unique constraints.

> **Interview:** What is the difference between liveness and readiness checks?

Liveness asks whether the process is alive and should be restarted if it is stuck, so it must not depend on external systems. Readiness asks whether this instance can serve traffic right now, so it checks the database, Redis and other required dependencies. If PostgreSQL goes down, readiness fails and the load balancer stops sending traffic, while liveness keeps passing, because restarting the API would not fix the database and would only cause restart loops. During shutdown, readiness should fail first so the instance is drained before it exits.

> **Interview:** How would you Dockerise a NestJS app for production?

I would use a multi-stage Dockerfile: one stage runs `npm ci`, generates the Prisma client and runs `nest build`, and a final stage based on the same small Node image copies only `dist/` and production dependencies installed with `npm ci --omit=dev`. The final stage runs as the non-root `node` user and starts with the exec form `CMD ["node", "dist/main.js"]`, so `SIGTERM` reaches Nest and the shutdown hooks run. A `.dockerignore` keeps `node_modules`, `.env` and `.git` out of the build context. The same image runs the API and the worker with different commands, migrations run once per deploy with `prisma migrate deploy`, and configuration comes from environment variables validated at start-up, so one tested image is promoted from staging to production.

> **Interview:** When would you switch NestJS from Express to Fastify?

Only after measuring that the HTTP layer is a real cost, or when starting a new high-throughput service. Fastify has lower per-request overhead than Express, but in most APIs the database dominates response time, so indexes, smaller responses and caching help far more. Switching keeps controllers, services, guards and pipes unchanged, but Express middleware must be replaced with Fastify plugins (`@fastify/helmet`, `@fastify/cookie`, `@fastify/compress`), code that uses raw `req` and `res` must change, and the app must listen on `0.0.0.0` inside containers. I would run the e2e suite and an autocannon comparison before and after.

> **Interview:** How do you design error handling for a production API?

Expected errors are thrown as Nest HTTP exceptions with clear messages and stable error codes. Known infrastructure errors, such as Prisma's unique-constraint error, are translated to the correct status (409, 404) in one global exception filter. Anything unexpected becomes a generic 500 for the client, while the full stack trace goes to structured logs and an error tracker. Every error response has the same shape and includes the request id, so a user's screenshot leads straight to the log line, and no internal detail such as table names or stack traces ever reaches the client.

> **Interview:** Your API works on one server but fails in strange ways when you run three instances. What do you check?

I look for state kept in one process's memory: in-memory caches, rate-limit counters, sessions or Socket.IO rooms, which must move to Redis. In-process `@Cron` jobs now run three times, so they need one dedicated scheduler or BullMQ job schedulers. Uploaded files on local disk must move to S3. I check that the combined database connection pools fit within PostgreSQL's `max_connections`, that the proxy's client IP is trusted correctly so rate limits are per user rather than per load balancer, and that migrations run once per deploy rather than once per instance.
