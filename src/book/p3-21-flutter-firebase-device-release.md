# Chapter 21: Flutter with Firebase, Device Features and Release

The last three chapters gave you the Dart language (Chapter 18), the widget system (Chapter 19), and state, navigation and networking (Chapter 20). With those you can build a good-looking app that talks to your NestJS API. A real mobile product needs more than that. A blood donor must hear about an urgent request while her phone is locked in her bag. A NOX device must report its GPS position every few seconds, even when the screen is off. A pharmacy user wants to see Pillpoint stores on a map. When the app crashes on a cheap Android phone in Multan, you need to know which line failed. And none of it matters until the app is signed, built, reviewed and live on Google Play and the App Store.

This chapter covers that last mile. The first part is **Firebase**, Google's set of backend services for apps: authentication, the Firestore database, push notifications with Firebase Cloud Messaging (FCM), crash reporting and analytics. You will use Firebase *next to* your own NestJS + PostgreSQL backend, not instead of it, and you will learn exactly where the line between them sits. The second part is **device features**: permissions, GPS, maps, the camera, local notifications and calling native Kotlin or Swift code when no plugin exists. The third part is **quality and release**: testing at every level, icons and splash screens, flavors, versioning, signing, building, publishing, CI, and keeping the app fast and small.

Mobile release work has rules that web developers never meet. A website can be fixed in thirty seconds with a new deploy. A mobile app that ships a bug stays on users' phones until they update, which may be never. Lose your Android signing key and you can never update your app again under the same identity. Ask for background location without a good reason and Google Play rejects the update. This chapter shows you those rules before they cost you a week.

**What you will learn in this chapter**

- What Firebase is, which products it offers, and when to use it beside your own backend
- Connecting a Flutter app to Firebase with the FlutterFire CLI, and what each generated file does
- Firebase Authentication, and verifying Firebase ID tokens in NestJS
- Cloud Firestore basics: documents, collections, queries, real-time listeners and security rules
- Firebase Cloud Messaging in depth: tokens, permissions, notification vs data messages, foreground, background and terminated handling, topics, and sending from NestJS with `firebase-admin`
- Crashlytics and Analytics
- Runtime permissions with `permission_handler`
- Location and GPS with `geolocator`, including background location for NOX
- Maps with `google_maps_flutter`: markers, circles, polylines and the camera
- The camera and image picker, and uploading photos
- Local notifications with `flutter_local_notifications`
- Platform channels: calling Kotlin and Swift from Dart
- Testing: unit, widget, golden and integration tests
- App icons, splash screens, flavors and versioning (`version: 1.2.0+5`)
- Signing Android apps, building APK and AAB files, and iOS signing basics
- Publishing to Google Play and the App Store, and today's store requirements
- CI for Flutter, app performance and app size

> **Analogy:** Throughout this chapter, picture your app as **a shop opening inside a large shopping mall**. **Firebase** is the mall's shared services: the security desk that checks ID cards (Authentication), a shared storeroom (Firestore), the public address system that can call any customer anywhere in the mall (Cloud Messaging), the incident log kept by the guards (Crashlytics) and the footfall counter at the doors (Analytics). Your **own backend** (NestJS + PostgreSQL) is your private office and warehouse behind the shop, where the real business records live. **Device features** are equipment you can only use with a licence: the customer must say "yes" before you use their camera or location (permissions). **Release** is the mall inspection before opening day: your shop needs an official stamp that nobody else can copy (the signing key), a registration number that goes up with each renovation (the version), and approval from the mall management (Google Play and App Store review).

## 21.1 Firebase: what it is and when to use it

> **The problem it solved:** Before services like Firebase, every mobile app needed its own servers for even the simplest features: a user table and login system, a database API, a way to send push notifications through Apple's and Google's push services, and a crash collector. Small teams spent months on plumbing before writing a single feature. Firebase started in 2011 as a real-time database service created by James Tamplin and Andrew Lee, and Google acquired it in 2014. Google then grew it into a full app platform: it added Cloud Messaging (the successor to Google Cloud Messaging), bought Fabric with Crashlytics from Twitter in 2017, and launched Cloud Firestore as a more scalable document database. The idea throughout is **Backend as a Service (BaaS)**: Google runs the servers, and your app talks to them directly through SDKs.

### The Firebase products you will meet

| Product | What it does | Flutter plugin |
|---|---|---|
| **Core** | Connects the app to your Firebase project; required by every other plugin | `firebase_core` |
| **Authentication** | Sign-in with email/password, phone (SMS), Google, Apple and others | `firebase_auth` |
| **Cloud Firestore** | NoSQL document database with real-time listeners and offline cache | `cloud_firestore` |
| **Realtime Database** | The original JSON-tree database; simpler, cheaper for tiny frequent writes | `firebase_database` |
| **Cloud Storage** | Stores files such as photos, served through Google Cloud Storage | `firebase_storage` |
| **Cloud Messaging (FCM)** | Push notifications and data messages to Android, iOS and web | `firebase_messaging` |
| **Crashlytics** | Crash and error reports with stack traces, grouped by issue | `firebase_crashlytics` |
| **Analytics** | Events, user properties, funnels and audiences (Google Analytics) | `firebase_analytics` |
| **Remote Config** | Change values (feature flags, texts) without a new release | `firebase_remote_config` |
| **App Check** | Proves requests come from your genuine app, blocking scripts and bots | `firebase_app_check` |
| **Cloud Functions** | Run your own server code when events happen (Node.js, Python) | `cloud_functions` |
| **App Distribution** | Sends pre-release builds to testers | (CLI and Gradle plugin) |
| **Performance Monitoring** | App start time, screen rendering, network request timings | `firebase_performance` |

You do not need all of these. A typical app in your stack uses **Core, Messaging, Crashlytics and Analytics**, and sometimes Auth. The real business data stays in PostgreSQL behind NestJS.

> **Note:** Firebase Dynamic Links has been shut down, and the Flutter plugin `firebase_dynamic_links` is listed as deprecated. For links that open your app, use Android App Links and iOS Universal Links with GoRouter (Chapter 20).

### Firebase beside your own backend

> **Difference:** **Firebase (BaaS) vs your own NestJS backend.** With Firebase, the app talks **directly** to Google's servers, and you protect data with **security rules** that run on Google's side. With NestJS, the app talks only to **your** API, and your code decides everything: validation, business rules, transactions, joins and reports. Firebase is faster to start and scales without servers to manage, but complex queries, relational data, reporting and vendor independence are harder. Your own backend costs more effort but gives full control. Most professional apps mix them: NestJS + PostgreSQL for the core data, Firebase for push, crash reports and analytics.

```text
          A typical app in your stack
          ───────────────────────────

     ┌──────────────────────────────┐
     │        Flutter app           │
     └──┬───────────┬───────────┬───┘
        │ HTTPS     │ SDK       │ SDK
        │ + JWT     │           │
        ▼           ▼           ▼
 ┌─────────────┐ ┌─────────┐ ┌──────────────┐
 │ NestJS API  │ │   FCM   │ │ Crashlytics, │
 │ (your code) │ │ (push)  │ │ Analytics    │
 └──────┬──────┘ └────▲────┘ └──────────────┘
        │             │
        ▼             │ firebase-admin
 ┌─────────────┐      │ (send a push)
 │ PostgreSQL  │      │
 └─────────────┘      │
        NestJS ───────┘
```

The arrow from NestJS to FCM is the important one: your server decides **who** gets a notification (using data in PostgreSQL), and FCM does the hard work of **delivering** it to the phone.

> **Real-world example:** **BloodBridge** keeps donors, blood groups, locations, requests and the 90-day cooldown in PostgreSQL. When a hospital creates an urgent O-negative request, NestJS runs a PostGIS query for eligible donors within 10 km, collects their FCM tokens from a `device_tokens` table, and asks FCM to deliver the alert. Firebase never sees the medical data; it only carries a short message.

### Pricing plans

Firebase has two plans. **Spark** is free with daily limits and no billing account. **Blaze** is pay-as-you-go, with a free allowance first. FCM, Crashlytics, Analytics and Authentication with email or social providers cost nothing for normal use. Firestore charges per document **read**, **write** and **delete**, plus storage. Phone (SMS) authentication and some Cloud features need Blaze.

> **Warning:** On Blaze, a bug that reads Firestore in a loop (for example, a listener inside `build()` that is recreated on every rebuild) can produce millions of reads and a real bill. Set a **budget alert** in the Google Cloud console the day you enable billing.

> **In one line:** Firebase is a set of Google-run backend services your app uses directly; in your stack it handles delivery, crashes and analytics while NestJS and PostgreSQL keep the business data.

> **Looking ahead:** Firebase has been growing beyond its original NoSQL roots. Google added **Data Connect**, which gives Firebase apps a PostgreSQL database through Cloud SQL, and has added AI features such as SDKs for calling Gemini models from the app and the Genkit framework for server-side AI code. Expect Firebase to keep moving toward a full app platform that mixes managed SQL, AI and the classic services. Expect the line between "use Firebase" and "run your own backend" to blur, as teams pick individual Firebase products next to their own servers. What to learn now: understand what each Firebase product does and costs, so you choose them one at a time instead of all or nothing.

## 21.2 Connecting Flutter to Firebase with the FlutterFire CLI

**FlutterFire** is the official set of Flutter plugins for Firebase. The **FlutterFire CLI** is a command-line tool that registers your Android, iOS and web apps in a Firebase project and writes the configuration files for you. In the past you downloaded files by hand and edited Gradle scripts; the CLI replaces almost all of that.

### Step 1: install the tools (once per computer)

```bash
# The Firebase CLI (needs Node.js; Chapter 3 covered npm global installs)
npm install -g firebase-tools
firebase login                      # opens a browser to sign in with your Google account
firebase projects:list              # check it works

# The FlutterFire CLI (a Dart package installed globally)
dart pub global activate flutterfire_cli

# Make sure ~/.pub-cache/bin is on your PATH (Chapter 3), then:
flutterfire --version
```

> **Common mistake:** `flutterfire: command not found` after activating it. Global Dart executables live in `~/.pub-cache/bin`, which is not on your PATH by default. Add `export PATH="$PATH:$HOME/.pub-cache/bin"` to `~/.bashrc` or `~/.zshrc` and open a new terminal.

### Step 2: configure the project

```bash
cd bloodbridge_app
flutter pub add firebase_core       # the core plugin every Firebase plugin needs
flutterfire configure               # choose or create a project, choose platforms
```

`flutterfire configure` asks you to pick a Firebase project (or create one) and the platforms you support. For each platform it creates a Firebase "app" inside the project, matched by your Android **package name** (`applicationId`, such as `com.bloodbridge.app`) and iOS **bundle ID**.

What it writes:

```text
bloodbridge_app/
├── firebase.json                      records what flutterfire configured,
│                                      so later runs can update it
├── lib/
│   └── firebase_options.dart          DefaultFirebaseOptions: API key, app ID,
│                                      project ID for each platform
├── android/
│   ├── settings.gradle.kts            adds the google-services Gradle plugin
│   └── app/
│       ├── build.gradle.kts           applies the plugin
│       └── google-services.json       Android config read by Gradle
└── ios/
    └── Runner/
        └── GoogleService-Info.plist   iOS config read by the Firebase SDK
```

| File | Read by | Purpose |
|---|---|---|
| `lib/firebase_options.dart` | Your Dart code | Passed to `Firebase.initializeApp` so Dart knows which project to use |
| `android/app/google-services.json` | The Google Services Gradle plugin at build time | Native Android config (some native SDKs read it directly) |
| `ios/Runner/GoogleService-Info.plist` | Native iOS Firebase SDK | Native iOS config |
| `firebase.json` | The FlutterFire CLI | Remembers your choices for the next `flutterfire configure` |

### Step 3: initialise Firebase in `main.dart`

```dart
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';

import 'firebase_options.dart'; // generated by flutterfire configure

Future<void> main() async {
  // Plugins talk to native code through the engine; the binding must exist first.
  WidgetsFlutterBinding.ensureInitialized();

  // Connect to the Firebase project for the current platform (Android, iOS, web).
  await Firebase.initializeApp(
    options: DefaultFirebaseOptions.currentPlatform,
  );

  runApp(const BloodBridgeApp());
}

class BloodBridgeApp extends StatelessWidget {
  const BloodBridgeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(home: Scaffold(body: Center(child: Text('BloodBridge'))));
  }
}
```

### Adding more Firebase plugins

Every time you add a Firebase plugin, re-run the CLI. For Crashlytics and Performance Monitoring it adds the extra Android Gradle plugins they need.

```bash
flutter pub add firebase_messaging firebase_crashlytics firebase_analytics
flutterfire configure               # re-run after adding plugins or platforms
flutter run
```

### Platform minimums

Current Firebase SDKs for Flutter require **Android API level 24 (Android 7.0) or higher** and **iOS 15 or higher**. Flutter's default `minSdk` may be lower. If a build fails with a "minSdk" message, set it in `android/app/build.gradle.kts`:

```text
android {
    defaultConfig {
        minSdk = 24              // Firebase needs Android 7.0+
        // targetSdk comes from flutter.targetSdkVersion by default
    }
}
```

On iOS, the deployment target is set in Xcode (Runner target, **General**, **Minimum Deployments**). Since Flutter 3.44, new iOS projects use **Swift Package Manager** for plugins by default instead of CocoaPods, so you may not see a `Podfile` at all.

> **Note:** Android and iOS host code in this chapter (Kotlin, Swift, Gradle, XML) is shown in `text` blocks. Flutter projects created with recent Flutter versions use the Kotlin Gradle DSL, so the build files are `build.gradle.kts`, not `build.gradle`.

### Is `firebase_options.dart` a secret?

No. The Firebase "API key" in these files only **identifies** your project; it does not grant access to data. Every copy of your app on every phone contains it, and anyone can extract it. Your data is protected by **security rules** (section 21.4), **App Check**, and for your own API, by **your own authentication**.

> **Difference:** **Firebase config API key vs a server secret.** The Firebase key in `firebase_options.dart` is public by design, like a shop's street address. A **service account key** (the JSON file used by `firebase-admin` on your server) is a master key that can read and write everything in the project. It must live only on the server, in an environment variable or a secret manager, and never in the app or in Git.

> **Tip:** Many teams still keep `google-services.json`, `GoogleService-Info.plist` and `firebase_options.dart` out of public repositories, to avoid strangers using the project ID for spam. That is a reasonable habit, but it is not what keeps your data safe. Rules and server-side checks do that.

### One Firebase project per environment

Create separate Firebase projects for development and production (for example `bloodbridge-dev` and `bloodbridge-prod`). Test notifications and test crashes then never reach real users or pollute real dashboards. Section 21.15 shows how flavors pick the right configuration at build time.

> **In one line:** `flutterfire configure` registers your apps in a Firebase project and generates `firebase_options.dart` plus the native config files; `Firebase.initializeApp` in `main()` connects them.

## 21.3 Firebase Authentication

**Firebase Authentication** stores user accounts on Google's side and handles sign-up, sign-in, password reset emails, SMS codes and social logins. After sign-in, the SDK keeps the user logged in across app restarts and gives you a short-lived **ID token**, a signed JWT (Chapter 9 explained JWTs) that proves who the user is.

> **Difference:** **Firebase Auth vs your own JWT auth in NestJS.** With your own auth (Chapter 24), NestJS stores password hashes in PostgreSQL and issues access and refresh tokens itself. With Firebase Auth, Google stores the accounts and issues the tokens, and NestJS only **verifies** them. Firebase Auth gives you phone OTP, Google and Apple sign-in, email verification and brute-force protection for free. Your own auth gives you full control of the user table, no vendor lock-in and simpler offline testing. Both are professional choices; pick one per project and do not mix two login systems.

### Setting up

```bash
flutter pub add firebase_auth
flutterfire configure
```

Then enable the sign-in methods you want in the Firebase console: **Authentication**, **Sign-in method**, then turn on **Email/Password** (and others).

### Sign up, sign in, sign out

```dart
import 'package:firebase_auth/firebase_auth.dart';

class AuthService {
  AuthService(this._auth);
  final FirebaseAuth _auth;

  // A stream that emits the current user (or null) whenever sign-in state changes.
  Stream<User?> authStateChanges() => _auth.authStateChanges();

  User? get currentUser => _auth.currentUser;

  Future<User> signUp(String email, String password) async {
    final credential = await _auth.createUserWithEmailAndPassword(
      email: email.trim(),
      password: password,
    );
    await credential.user!.sendEmailVerification(); // optional but recommended
    return credential.user!;
  }

  Future<User> signIn(String email, String password) async {
    final credential = await _auth.signInWithEmailAndPassword(
      email: email.trim(),
      password: password,
    );
    return credential.user!;
  }

  Future<void> resetPassword(String email) =>
      _auth.sendPasswordResetEmail(email: email.trim());

  Future<void> signOut() => _auth.signOut();
}
```

### Turning error codes into friendly messages

Firebase throws `FirebaseAuthException` with a `code` string. Show the user a clear message, never the raw exception.

```dart
String authErrorMessage(FirebaseAuthException e) {
  switch (e.code) {
    case 'invalid-email':
      return 'That email address does not look right.';
    case 'email-already-in-use':
      return 'An account already exists for this email.';
    case 'weak-password':
      return 'Please choose a password with at least 8 characters.';
    case 'invalid-credential': // wrong email or password (see the note below)
    case 'wrong-password':
    case 'user-not-found':
      return 'Email or password is incorrect.';
    case 'too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'network-request-failed':
      return 'No internet connection.';
    default:
      return 'Sign-in failed. Please try again.';
  }
}
```

> **Note:** New Firebase projects have **email enumeration protection** turned on. With it, a wrong password and an unknown email both return `invalid-credential`, so an attacker cannot discover which emails are registered. Treat those codes as one case, as above.

### Reacting to sign-in state

The `authStateChanges()` stream fits naturally into Riverpod (Chapter 20). GoRouter's `redirect` can then send signed-out users to the login screen.

```dart
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

final firebaseAuthProvider = Provider<FirebaseAuth>((ref) => FirebaseAuth.instance);

// Emits the signed-in user, or null when signed out.
final authStateProvider = StreamProvider<User?>((ref) {
  return ref.watch(firebaseAuthProvider).authStateChanges();
});
```

### Google sign-in

Google sign-in uses the separate `google_sign_in` package to get a Google ID token, then exchanges it for a Firebase user. Version 7 of `google_sign_in` changed the API to a singleton with an explicit `initialize()` step.

```dart
import 'package:firebase_auth/firebase_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';

Future<UserCredential> signInWithGoogle() async {
  final google = GoogleSignIn.instance;
  await google.initialize(); // call once, for example at app start

  // Shows the Google account chooser; throws GoogleSignInException if cancelled.
  final account = await google.authenticate();

  // The Google ID token proves the user's Google identity.
  final idToken = account.authentication.idToken;

  final credential = GoogleAuthProvider.credential(idToken: idToken);
  return FirebaseAuth.instance.signInWithCredential(credential);
}
```

For Google sign-in on Android, Firebase needs your app's **SHA-1** and **SHA-256** certificate fingerprints (Project settings, Your apps, Add fingerprint). Get the debug ones with:

```bash
cd android && ./gradlew signingReport     # prints SHA-1 and SHA-256 for each variant
```

> **Common mistake:** Google sign-in works in debug builds but fails in the Play Store version with a vague error such as `ApiException: 10`. Play re-signs your app with the **app signing key** (section 21.17), which has a different fingerprint. Copy the SHA-1 and SHA-256 from the **App integrity** page in Play Console (the **App signing** section) into Firebase as well.

### Phone (SMS) authentication

Phone sign-in is popular in Pakistan, where many users prefer a mobile number to an email address. The flow has two steps: Firebase sends a code by SMS, then the user types it in.

```dart
import 'package:firebase_auth/firebase_auth.dart';

Future<void> startPhoneSignIn(
  String phone, // in E.164 format, for example +923001234567
  void Function(String verificationId) onCodeSent,
  void Function(String message) onError,
) async {
  await FirebaseAuth.instance.verifyPhoneNumber(
    phoneNumber: phone,
    timeout: const Duration(seconds: 60),
    // Android only: some devices read the SMS automatically and sign in instantly.
    verificationCompleted: (PhoneAuthCredential credential) async {
      await FirebaseAuth.instance.signInWithCredential(credential);
    },
    verificationFailed: (FirebaseAuthException e) => onError(e.message ?? e.code),
    codeSent: (String verificationId, int? resendToken) => onCodeSent(verificationId),
    codeAutoRetrievalTimeout: (String verificationId) {},
  );
}

Future<void> confirmCode(String verificationId, String smsCode) async {
  final credential = PhoneAuthProvider.credential(
    verificationId: verificationId,
    smsCode: smsCode,
  );
  await FirebaseAuth.instance.signInWithCredential(credential);
}
```

> **Warning:** SMS costs money on the Blaze plan, and attackers abuse public phone sign-in forms to send thousands of SMS to premium numbers ("SMS pumping"). Turn on **App Check**, set SMS region policies in the console to allow only the countries you serve, and add test phone numbers for development instead of sending real SMS.

### Using Firebase Auth with your NestJS API

When Firebase handles login but NestJS holds the data, the app sends the Firebase **ID token** with each API request, and NestJS verifies it with `firebase-admin`.

On the Flutter side, a Dio interceptor (Chapter 20) adds the token:

```dart
import 'package:dio/dio.dart';
import 'package:firebase_auth/firebase_auth.dart';

class FirebaseTokenInterceptor extends Interceptor {
  @override
  Future<void> onRequest(RequestOptions options, RequestInterceptorHandler handler) async {
    final user = FirebaseAuth.instance.currentUser;
    if (user != null) {
      // getIdToken() returns a cached token, refreshing it if it expires within 5 minutes.
      final token = await user.getIdToken();
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }
}
```

On the NestJS side, install the Admin SDK and write a guard (guards are covered in Chapter 23):

```bash
npm install firebase-admin
```

```typescript
// src/firebase/firebase-admin.ts
import { cert, getApps, initializeApp } from 'firebase-admin/app';

// Initialise once. The service account JSON is stored in an env variable, never in Git.
export function initFirebaseAdmin(): void {
  if (getApps().length > 0) return;
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '{}');
  initializeApp({ credential: cert(serviceAccount) });
}
```

```typescript
// src/auth/firebase-auth.guard.ts
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { getAuth } from 'firebase-admin/auth';
import type { Request } from 'express';

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: unknown }>();
    const header = request.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException('Missing token');

    try {
      // Checks the signature, expiry, audience (your project) and issuer.
      const decoded = await getAuth().verifyIdToken(token);
      request.user = { uid: decoded.uid, email: decoded.email, phone: decoded.phone_number };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
```

Your PostgreSQL `users` table then stores the Firebase `uid` as a unique column, so every API record links to a Firebase account.

> **Common mistake:** Trusting a `userId` that the app sends in the request body. Anyone can send any ID. Always take the user's identity from the **verified token** on the server (`request.user.uid`), as the guard above does. This prevents IDOR attacks (Chapter 9).

> **In one line:** Firebase Auth manages accounts and issues ID tokens; the app sends the token to NestJS, which verifies it with `firebase-admin` and trusts only the `uid` inside it.

> **Looking ahead:** In 2022 Apple, Google and Microsoft committed to support **passkeys**, sign-in credentials stored on the phone and unlocked with a fingerprint or face scan instead of a typed password. Passkeys cannot be phished, because they only work on the real website or app they were made for. Expect more apps to offer passkeys first and passwords second, and expect Firebase and other auth services to make passkey sign-in easier to add. Expect passwords and SMS codes to stay as fallbacks for years, because not every user has a suitable device. What to learn now: understand how public-key sign-in differs from passwords, and design your auth flow so a new sign-in method can be added without rewriting the rest.

## 21.4 Cloud Firestore basics

**Cloud Firestore** is Firebase's NoSQL **document database**. The app reads and writes it directly through the SDK, receives live updates when data changes, and keeps a local cache so it works offline. It is the opposite design to your NestJS + PostgreSQL stack, and knowing both helps you choose well.

### The data model: collections and documents

Firestore stores **documents** (small JSON-like records with fields) inside **collections** (named groups of documents). A document can contain **subcollections**. There are no tables, no joins and no fixed schema.

```text
 Firestore                         PostgreSQL equivalent
 ─────────                         ─────────────────────
 collection  requests              table      blood_requests
 └─ document  req_8f2a             row        id = 'req_8f2a'
    ├─ bloodGroup: "O-"            column     blood_group
    ├─ units: 2                    column     units
    ├─ hospital: {                 (would be a separate hospitals
    │    name: "Nishtar",           table joined by hospital_id)
    │    city: "Multan" }
    ├─ createdAt: Timestamp        column     created_at
    └─ subcollection  responses    child table donor_responses
       └─ document  don_19c          with request_id foreign key
          └─ status: "coming"
```

| Firestore field type | Dart type | Note |
|---|---|---|
| string | `String` | |
| number | `int` / `double` | |
| boolean | `bool` | |
| map | `Map<String, dynamic>` | Nested object |
| array | `List<dynamic>` | |
| timestamp | `Timestamp` | Convert with `.toDate()` |
| geopoint | `GeoPoint` | Latitude and longitude |
| reference | `DocumentReference` | A pointer to another document |
| null | `null` | |

### CRUD in Dart

```bash
flutter pub add cloud_firestore
flutterfire configure
```

```dart
import 'package:cloud_firestore/cloud_firestore.dart';

final db = FirebaseFirestore.instance;

Future<void> firestoreBasics() async {
  // CREATE with an auto-generated ID
  final ref = await db.collection('requests').add({
    'bloodGroup': 'O-',
    'units': 2,
    'city': 'Multan',
    'status': 'open',
    'createdAt': FieldValue.serverTimestamp(), // the server's clock, not the phone's
  });

  // CREATE or REPLACE with a known ID
  await db.collection('hospitals').doc('nishtar').set({'name': 'Nishtar Hospital'});

  // READ one document
  final snap = await ref.get();
  if (snap.exists) {
    final data = snap.data()!; // Map<String, dynamic>
    print('Units needed: ${data['units']}');
  }

  // UPDATE only some fields (the document must exist)
  await ref.update({'units': FieldValue.increment(-1)}); // atomic counter

  // MERGE: create if missing, otherwise update the given fields
  await db.collection('hospitals').doc('nishtar').set(
    {'city': 'Multan'},
    SetOptions(merge: true),
  );

  // DELETE
  await ref.delete();
}
```

### Queries

```dart
// Open O- requests in Multan, newest first, 20 at a time
final query = db
    .collection('requests')
    .where('bloodGroup', isEqualTo: 'O-')
    .where('city', isEqualTo: 'Multan')
    .where('status', isEqualTo: 'open')
    .orderBy('createdAt', descending: true)
    .limit(20);

final result = await query.get();
for (final doc in result.docs) {
  print('${doc.id}: ${doc.data()['units']} units');
}

// Next page: start after the last document of the previous page (keyset pagination)
final nextPage = await query.startAfterDocument(result.docs.last).get();
```

Firestore runs every query from an **index**. Single-field indexes are automatic. A query that filters on several fields and sorts needs a **composite index**; the first time you run it, the error message contains a link that creates the index in the console.

> **Common mistake:** Expecting SQL features. Firestore has no joins, no `GROUP BY` and no full-text search. You cannot ask "all requests whose hospital is in Punjab" unless the province is stored **on the request document** itself. In Firestore you duplicate data on purpose (denormalise) to match the queries you need; in PostgreSQL (Chapter 27) you normalise and join.

### Real-time listeners

The feature that makes Firestore popular is `snapshots()`: a `Stream` that emits the query result now and again every time it changes on the server.

```dart
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

class OpenRequestsList extends StatelessWidget {
  OpenRequestsList({super.key});

  // Create the stream ONCE (a field), not inside build(), or every rebuild
  // opens a new listener and pays for new reads.
  final Stream<QuerySnapshot<Map<String, dynamic>>> _stream = FirebaseFirestore.instance
      .collection('requests')
      .where('status', isEqualTo: 'open')
      .orderBy('createdAt', descending: true)
      .limit(50)
      .snapshots();

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
      stream: _stream,
      builder: (context, snapshot) {
        if (snapshot.hasError) return const Text('Could not load requests');
        if (!snapshot.hasData) return const Center(child: CircularProgressIndicator());
        final docs = snapshot.data!.docs;
        return ListView.builder(
          itemCount: docs.length,
          itemBuilder: (context, i) {
            final d = docs[i].data();
            return ListTile(title: Text('${d['bloodGroup']} · ${d['units']} units'));
          },
        );
      },
    );
  }
}
```

### Typed documents with `withConverter`

Raw maps are error-prone. `withConverter` maps documents to your model classes (Chapter 20 used the same idea with `json_serializable`).

```dart
import 'package:cloud_firestore/cloud_firestore.dart';

class BloodRequest {
  BloodRequest({required this.id, required this.bloodGroup, required this.units});
  final String id;
  final String bloodGroup;
  final int units;

  factory BloodRequest.fromFirestore(DocumentSnapshot<Map<String, dynamic>> doc, _) {
    final d = doc.data()!;
    return BloodRequest(id: doc.id, bloodGroup: d['bloodGroup'] as String, units: d['units'] as int);
  }

  Map<String, Object?> toFirestore(SetOptions? _) => {'bloodGroup': bloodGroup, 'units': units};
}

final requestsRef = FirebaseFirestore.instance
    .collection('requests')
    .withConverter<BloodRequest>(
      fromFirestore: BloodRequest.fromFirestore,
      toFirestore: (r, options) => r.toFirestore(options),
    );

// Now queries return BloodRequest objects.
Future<List<BloodRequest>> openRequests() async {
  final snap = await requestsRef.where('units', isGreaterThan: 0).get();
  return snap.docs.map((d) => d.data()).toList();
}
```

### Transactions and batches

```dart
// Transaction: read then write, retried automatically if the data changed meanwhile.
Future<void> pledgeUnit(String requestId) async {
  final ref = FirebaseFirestore.instance.collection('requests').doc(requestId);
  await FirebaseFirestore.instance.runTransaction((tx) async {
    final snap = await tx.get(ref);
    final units = snap.data()?['units'] as int? ?? 0;
    if (units <= 0) throw StateError('Request already filled');
    tx.update(ref, {'units': units - 1});
  });
}

// Batch: up to 500 writes that succeed or fail together (no reads).
Future<void> closeRequests(List<String> ids) async {
  final batch = FirebaseFirestore.instance.batch();
  for (final id in ids) {
    batch.update(FirebaseFirestore.instance.collection('requests').doc(id), {'status': 'closed'});
  }
  await batch.commit();
}
```

### Security rules

Because the app talks to Firestore directly, **security rules** are your only server-side protection. They live in `firestore.rules`, are deployed with the Firebase CLI, and run on Google's servers for every read and write.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Each user may read and write only their own profile document.
    match /users/{userId} {
      allow read, write: if request.auth != null
                         && request.auth.uid == userId;
    }

    // Any signed-in user may read requests; only hospital staff may create.
    match /requests/{requestId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null
                    && request.auth.token.role == 'hospital'
                    && request.resource.data.units is int
                    && request.resource.data.units > 0;
      allow update, delete: if false;  // only the server (Admin SDK)
    }
  }
}
```

```bash
firebase init firestore          # creates firestore.rules and firestore.indexes.json
firebase deploy --only firestore:rules
firebase emulators:start         # run Firestore, Auth and more locally for testing
```

`request.auth.token.role` reads a **custom claim**, a field your server adds to a user's token with the Admin SDK (`getAuth().setCustomUserClaims(uid, { role: 'hospital' })`).

> **Warning:** The console offers "test mode" rules that allow anyone to read and write everything for 30 days. Many apps have leaked private data because test mode was never replaced. Never ship with `allow read, write: if true;`. The Admin SDK on your server bypasses rules entirely, which is why rules can say `if false` for actions only the server should perform.

### Firestore vs PostgreSQL

| Question | Cloud Firestore | PostgreSQL behind NestJS |
|---|---|---|
| Data model | Documents in collections, flexible fields | Tables with a fixed schema and relations |
| Who enforces rules | Security rules on Google's side | Your NestJS code (guards, services, DTOs) |
| Queries | Simple filters and sorts on indexed fields | Full SQL: joins, aggregates, window functions |
| Geospatial | Basic (store geohashes yourself) | PostGIS radius queries (`ST_DWithin`) |
| Real-time | Built in (`snapshots()`) | Add Socket.IO (Chapter 25) |
| Offline | Built-in cache and sync | Build it yourself (Chapter 20) |
| Cost model | Per read, write and delete | Per server and storage, not per query |
| Transactions | Yes, limited in size | Full ACID with isolation levels |
| Lock-in | High: Firebase-only API | Low: standard SQL, any host |

> **Real-world example:** **BloodBridge** uses PostgreSQL because its core query, "eligible donors of a compatible group within 10 km who last donated more than 90 days ago", needs PostGIS, joins and date arithmetic. A small chat between a hospital and a donor, on the other hand, would fit Firestore well: simple documents, real-time updates, offline support, and little need for reporting.

> **In one line:** Firestore is a real-time document database the app uses directly, protected by security rules; it suits simple, live, per-user data, while relational, geospatial and reporting data belongs in PostgreSQL.

> **From the past:** In July 2025 **Tea**, a dating-safety app for women, confirmed that attackers had downloaded thousands of user images, including selfies and photos of ID cards that users had uploaded to verify their accounts. The files were in an older storage system that the company had not locked down, and reports said it was a Firebase storage bucket that anyone who found its address could read. Firebase was not hacked. The storage was simply left without rules that limited who could read it. The lesson for you: with Firebase the client talks to the database directly, so security rules are your only wall. Start every project with rules that deny everything, add access one path at a time, and delete old data you no longer need.

## 21.5 Firebase Cloud Messaging in depth

Push notifications are the most important Firebase feature in your stack. NOX sends theft and geofence alerts; BloodBridge wakes donors for urgent requests. This section goes from "what is a push" to production-quality handling.

> **The problem it solved:** A phone cannot keep a separate network connection open for every app; the battery would drain in hours. Apple solved this in 2009 with the **Apple Push Notification service (APNs)**: the operating system keeps **one** connection to Apple, and servers send messages through Apple. Google built the same idea for Android as Cloud to Device Messaging (C2DM), then Google Cloud Messaging (GCM), and in 2016 **Firebase Cloud Messaging (FCM)**. FCM sends to Android directly and to iOS through APNs, so you write one server integration for both. In June 2024 Google shut down FCM's **legacy HTTP API** (server keys); all sending now uses the **HTTP v1 API** with OAuth credentials, which `firebase-admin` handles for you.

### How a push travels

```text
 1. App starts    ──► FCM SDK registers the device ──► gets an FCM token
 2. App           ──► sends the token to NestJS    ──► saved in PostgreSQL
 3. An event      (a new urgent blood request)
 4. NestJS        ──► firebase-admin send(token)   ──► FCM servers
 5. FCM           ──► Android: Google Play services connection
                  ──► iOS: forwards through APNs
 6. The phone OS  ──► shows the notification, or wakes your app's handler
 7. User taps     ──► the app opens on the right screen (deep link)
```

### The FCM registration token

The **registration token** is a long string that identifies **one app installation on one device**. It is the "address" you send to.

- It is created on first launch and can **change**: after reinstalling, clearing app data, restoring on a new phone, or when FCM rotates it.
- One user can have **several** tokens (a phone and a tablet).
- A token can become **invalid** (app uninstalled). FCM tells you when you send to it.

So your backend needs a table, not a single column on `users`:

```text
model DeviceToken {
  id         String   @id @default(uuid())
  token      String   @unique
  platform   String               // "android" | "ios" | "web"
  userId     String
  user       User     @relation(fields: [userId], references: [id],
                                  onDelete: Cascade)
  lastSeenAt DateTime @default(now()) @updatedAt
  @@index([userId])
}
```

(That is a Prisma schema model; Chapter 31 covers Prisma.)

### Setting up messaging

```bash
flutter pub add firebase_messaging flutter_local_notifications
flutterfire configure
```

**Android.** Android 13 (API 33) and later require the `POST_NOTIFICATIONS` runtime permission. `firebase_messaging` requests it for you through `requestPermission()`, and its manifest declares it. Use an emulator image that includes Google Play, because FCM depends on Google Play services.

**iOS.** Push on iOS needs four things, and a missing one is the usual reason "it works on Android but not on iOS":

1. A paid Apple Developer account and a **physical device** for reliable testing.
2. An **APNs authentication key** (`.p8` file) created at developer.apple.com (Certificates, Identifiers & Profiles, Keys), uploaded in Firebase console under Project settings, **Cloud Messaging**, Apple app configuration, with its Key ID and your Team ID.
3. In Xcode, the Runner target, **Signing & Capabilities**: add **Push Notifications** and **Background Modes** with **Remote notifications** checked.
4. A call to `requestPermission()`, because iOS shows nothing until the user allows it.

> **Common mistake:** Uploading the APNs key to the wrong Firebase project (dev instead of prod) or forgetting the Push Notifications capability. The token is still created, sends report success, and nothing arrives on the iPhone. When iOS pushes fail silently, check the APNs key, Team ID and capability first.

### Requesting permission and getting the token

```dart
import 'dart:io' show Platform;

import 'package:firebase_messaging/firebase_messaging.dart';

class PushService {
  PushService(this._messaging, this._api);
  final FirebaseMessaging _messaging;
  final DeviceTokenApi _api; // your Dio-based client for NestJS

  Future<void> init() async {
    // 1. Ask the user (iOS always; Android 13+ shows the system dialog).
    final settings = await _messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
    );
    if (settings.authorizationStatus == AuthorizationStatus.denied) {
      return; // respect the choice; offer a settings shortcut later
    }

    // 2. iOS: show notifications even while the app is open (default is hidden).
    await _messaging.setForegroundNotificationPresentationOptions(
      alert: true,
      badge: true,
      sound: true,
    );

    // 3. iOS: the FCM token needs the APNs token first.
    if (Platform.isIOS) {
      final apns = await _messaging.getAPNSToken();
      if (apns == null) return; // not ready yet (simulator or no APNs setup)
    }

    // 4. Get the FCM token and send it to the backend.
    final token = await _messaging.getToken();
    if (token != null) await _api.register(token, Platform.isIOS ? 'ios' : 'android');

    // 5. Tokens change: always listen for refreshes.
    _messaging.onTokenRefresh.listen((newToken) {
      _api.register(newToken, Platform.isIOS ? 'ios' : 'android');
    });
  }

  // On logout, stop this device receiving the previous user's alerts.
  Future<void> onLogout() async {
    final token = await _messaging.getToken();
    if (token != null) await _api.unregister(token);
    await _messaging.deleteToken();
  }
}

abstract class DeviceTokenApi {
  Future<void> register(String token, String platform);
  Future<void> unregister(String token);
}
```

> **Tip:** Do not ask for notification permission on the very first screen. Ask at the moment it makes sense, after explaining why: "Turn on alerts so we can tell you when someone near you urgently needs O-negative blood." A permission asked with context is accepted far more often, and on iOS you only get one system prompt.

### Notification messages vs data messages

> **Difference:** **Notification message vs data message.** A **notification message** has a `notification` block (`title`, `body`, optional image). When the app is in the **background or terminated**, the **operating system** displays it automatically; your code runs only if the user taps it. A **data message** has only a `data` block of string key-value pairs. The OS shows nothing; your app's handler receives it and decides what to do. Use notification messages for simple alerts that must appear reliably. Use data messages when the app needs to process the content first (update a cache, decide whether to show anything, build a custom notification). You can also combine both blocks: the OS shows the notification, and the `data` is delivered to your tap handler.

```json
{
  "message": {
    "token": "fcm-token-of-the-device",
    "notification": {
      "title": "Urgent: O- blood needed",
      "body": "Nishtar Hospital, 3.2 km away. 2 units."
    },
    "data": {
      "type": "blood_request",
      "requestId": "req_8f2a"
    },
    "android": {
      "priority": "high",
      "notification": { "channel_id": "urgent_requests" }
    },
    "apns": {
      "payload": { "aps": { "sound": "default" } }
    }
  }
}
```

That is the raw HTTP v1 format. `firebase-admin` uses the same structure in camelCase (`channelId`). All values in `data` must be **strings**; send numbers as `"2"` and parse them in Dart.

### The three app states

What happens to a message depends on the state of the app when it arrives:

| State | Meaning | Notification message | Data-only message |
|---|---|---|---|
| **Foreground** | App open and visible | **Not** shown on Android automatically; on iOS shown only if presentation options allow it. `onMessage` stream fires. | `onMessage` fires |
| **Background** | App in memory but not visible | OS shows it. Tap fires `onMessageOpenedApp`. | `onBackgroundMessage` handler runs |
| **Terminated** | App not running (swiped away or never opened since boot) | OS shows it. Tap launches the app; read it with `getInitialMessage()`. | Android: background handler runs. iOS: usually not delivered unless `content-available` is set, and even then throttled |

```text
      message arrives
            │
     ┌──────┴──────────────┐
     │ is the app visible? │
     └──┬───────────────┬──┘
     yes│               │no
        ▼               ▼
  onMessage        notification block?
  (you decide       ├─ yes: OS shows it; tap ─► onMessageOpenedApp
   what to show)    │                      or ─► getInitialMessage()
                    └─ no (data only): onBackgroundMessage handler
```

### Handling all three states in code

```dart
// lib/push/push_handlers.dart
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';

import '../firebase_options.dart';

// BACKGROUND / TERMINATED handler.
// Rules: it must be a top-level (or static) function, not a closure or method,
// and it needs @pragma('vm:entry-point') so release-mode tree shaking keeps it.
@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  // This runs in a separate isolate: nothing from your app is initialised here.
  await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);

  if (message.data['type'] == 'location_ping') {
    // For example: NOX asks the device for a fresh position (see section 21.8).
  }
  // Keep it short. The OS gives background handlers only a limited time.
}
```

```dart
// lib/main.dart
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';

import 'firebase_options.dart';
import 'push/push_handlers.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);

  // Register the background handler BEFORE runApp.
  FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);

  runApp(const BloodBridgeApp());
}

class BloodBridgeApp extends StatefulWidget {
  const BloodBridgeApp({super.key});
  @override
  State<BloodBridgeApp> createState() => _BloodBridgeAppState();
}

class _BloodBridgeAppState extends State<BloodBridgeApp> {
  final _navigatorKey = GlobalKey<NavigatorState>();

  @override
  void initState() {
    super.initState();
    _setupInteractions();
  }

  Future<void> _setupInteractions() async {
    // TERMINATED: the app was launched by tapping a notification.
    final initial = await FirebaseMessaging.instance.getInitialMessage();
    if (initial != null) _openFromMessage(initial);

    // BACKGROUND: the app was in memory and the user tapped a notification.
    FirebaseMessaging.onMessageOpenedApp.listen(_openFromMessage);

    // FOREGROUND: the app is open. Android will not show anything by itself.
    FirebaseMessaging.onMessage.listen((RemoteMessage message) {
      final n = message.notification;
      if (n != null) {
        // Show a local notification (section 21.11) or an in-app banner.
        showForegroundNotification(n.title, n.body, message.data);
      }
    });
  }

  void _openFromMessage(RemoteMessage message) {
    if (message.data['type'] == 'blood_request') {
      final id = message.data['requestId'];
      _navigatorKey.currentState?.pushNamed('/requests/$id');
      // With GoRouter: router.go('/requests/$id');
    }
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(navigatorKey: _navigatorKey, home: const Placeholder());
  }
}

void showForegroundNotification(String? title, String? body, Map<String, dynamic> data) {
  // Implemented with flutter_local_notifications in section 21.11.
}
```

> **Common mistake:** Writing the background handler as an anonymous function or a class method, or forgetting `@pragma('vm:entry-point')`. It works in debug builds and silently never runs in release builds, because the compiler removed code it thought was unused. Keep it top-level, annotated, and registered before `runApp`.

> **Common mistake:** Using `setState`, Riverpod providers or `BuildContext` inside the background handler. It runs in a **separate isolate** with its own memory, so your app's objects do not exist there. Save what you need (for example, with `shared_preferences`) and let the main app read it when it resumes.

### Android notification channels

Since Android 8.0, every notification belongs to a **channel**. The channel sets importance (whether it pops up on screen), sound and vibration, and users can mute channels one by one in system settings. Create your channels once at startup (section 21.11 shows the code), then name the default one in `AndroidManifest.xml`, so FCM uses it for background notifications:

```text
<!-- android/app/src/main/AndroidManifest.xml, inside <application> -->
<meta-data
    android:name="com.google.firebase.messaging.default_notification_channel_id"
    android:value="urgent_requests" />
<meta-data
    android:name="com.google.firebase.messaging.default_notification_icon"
    android:resource="@drawable/ic_stat_notify" />
```

The notification icon on Android must be a **white shape on a transparent background**; a full-colour launcher icon shows up as a grey square.

### Topics

A **topic** is a named group that devices subscribe to. The server sends one message to the topic, and FCM delivers it to every subscriber. You do not need to store tokens for topic sends.

```dart
// Subscribe the donor to her blood group and city.
// Topic names may contain only letters, digits and - _ . ~ %
Future<void> subscribeDonorTopics(String group, String city) async {
  final safeGroup = group.replaceAll('+', 'pos').replaceAll('-', 'neg'); // "O-" -> "Oneg"
  await FirebaseMessaging.instance.subscribeToTopic('blood-$safeGroup');
  await FirebaseMessaging.instance.subscribeToTopic('city-${city.toLowerCase()}');
}

Future<void> unsubscribeAll(String group, String city) async {
  final safeGroup = group.replaceAll('+', 'pos').replaceAll('-', 'neg');
  await FirebaseMessaging.instance.unsubscribeFromTopic('blood-$safeGroup');
  await FirebaseMessaging.instance.unsubscribeFromTopic('city-${city.toLowerCase()}');
}
```

> **Difference:** **Sending to tokens vs sending to topics.** **Token** sends target exact devices that **your server chose** with its own query (eligible donors within 10 km, not in cooldown). You must store and clean tokens. **Topic** sends target everyone who subscribed to a name, chosen by the **app**; the server stores nothing, but it cannot apply per-user rules such as the 90-day cooldown, and subscriptions can get out of date. Use tokens for personalised or sensitive alerts and topics for broadcasts like "Blood donation camp in Multan this Saturday".

### Sending from NestJS with `firebase-admin`

Create a small module that wraps the Admin SDK. NestJS modules and providers are covered in Chapter 23.

```text
src/
├── notifications/
│   ├── notifications.module.ts
│   ├── notifications.service.ts     sends pushes, cleans dead tokens
│   └── device-tokens.controller.ts  POST/DELETE /device-tokens
└── firebase/
    └── firebase-admin.ts            initFirebaseAdmin() from section 21.3
```

```typescript
// src/notifications/notifications.service.ts
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { getMessaging, type MulticastMessage } from 'firebase-admin/messaging';
import { initFirebaseAdmin } from '../firebase/firebase-admin';
import { PrismaService } from '../prisma/prisma.service';

// Error codes that mean "this token will never work again".
const DEAD_TOKEN_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    initFirebaseAdmin();
  }

  // Send one alert to many devices. FCM accepts up to 500 tokens per call.
  async sendToTokens(
    tokens: string[],
    title: string,
    body: string,
    data: Record<string, string>,
  ): Promise<number> {
    let delivered = 0;
    for (let i = 0; i < tokens.length; i += 500) {
      const chunk = tokens.slice(i, i + 500);
      const message: MulticastMessage = {
        tokens: chunk,
        notification: { title, body },
        data, // values must all be strings
        android: { priority: 'high', notification: { channelId: 'urgent_requests' } },
        apns: { payload: { aps: { sound: 'default' } } },
      };

      const result = await getMessaging().sendEachForMulticast(message);
      delivered += result.successCount;

      // Remove tokens that FCM reports as permanently invalid.
      const dead: string[] = [];
      result.responses.forEach((r, idx) => {
        if (!r.success && r.error && DEAD_TOKEN_CODES.has(r.error.code)) dead.push(chunk[idx]);
      });
      if (dead.length > 0) {
        await this.prisma.deviceToken.deleteMany({ where: { token: { in: dead } } });
        this.logger.log(`Removed ${dead.length} dead FCM tokens`);
      }
    }
    return delivered;
  }

  // Broadcast to a topic: one call, no tokens stored.
  async sendToTopic(topic: string, title: string, body: string): Promise<string> {
    return getMessaging().send({ topic, notification: { title, body } });
  }
}
```

The token registration endpoint is an upsert, so the same token moving to a new user (a shared phone) is handled correctly:

```typescript
// src/notifications/device-tokens.controller.ts
import { Body, Controller, Delete, Post, Req, UseGuards } from '@nestjs/common';
import { IsIn, IsString, Length } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

class RegisterTokenDto {
  @IsString() @Length(20, 4096) token!: string;
  @IsIn(['android', 'ios', 'web']) platform!: string;
}

@UseGuards(JwtAuthGuard)
@Controller('device-tokens')
export class DeviceTokensController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async register(@Req() req: { user: { id: string } }, @Body() dto: RegisterTokenDto) {
    await this.prisma.deviceToken.upsert({
      where: { token: dto.token },
      create: { token: dto.token, platform: dto.platform, userId: req.user.id },
      update: { userId: req.user.id, platform: dto.platform }, // also bumps lastSeenAt
    });
    return { ok: true };
  }

  @Delete()
  async unregister(@Req() req: { user: { id: string } }, @Body() dto: RegisterTokenDto) {
    await this.prisma.deviceToken.deleteMany({ where: { token: dto.token, userId: req.user.id } });
    return { ok: true };
  }
}
```

> **Note:** The Admin SDK's old batch methods `sendMulticast()`, `sendAll()`, `sendToDevice()` and `sendToTopic()` were removed in `firebase-admin` version 13, after the legacy API shut down. Old tutorials still show them. Use `send()`, `sendEach()` and `sendEachForMulticast()`.

> **Warning:** Notifications appear on the **lock screen**, readable by anyone holding the phone. Never put sensitive details in the title or body, such as a diagnosis, a full address or an OTP for another service. Send a short alert plus an ID in `data`, and let the app fetch the details from your API after the user unlocks and signs in.

### Priority, delivery and reliability

- **Android priority.** `high` priority wakes the device from Doze (deep sleep) for urgent, user-visible messages. Android may lower the priority of apps that send high-priority messages which do not result in a visible notification. Use `normal` for background syncs.
- **iOS priority.** APNs priority `10` delivers immediately; `5` lets iOS batch it to save power. Background data messages need `contentAvailable: true` and are delivered at iOS's discretion.
- **No delivery guarantee.** FCM is "best effort". Messages to a device that is offline are stored for up to 4 weeks by default, but OEM battery savers (common on Xiaomi, Oppo, Vivo and Huawei phones) can block delivery. Never rely on push alone for critical state. The app should also **fetch** the latest state from the API when it opens.
- **Collapse keys.** A collapse key (`android.collapseKey`, `apns-collapse-id` header) replaces older undelivered messages of the same kind, so a phone that was offline does not receive ten stale "location updated" messages.
- **TTL.** `android.ttl` sets how long FCM keeps an undelivered message. A blood request that is filled in two hours should not arrive tomorrow.

> **Real-world example:** In **NOX**, a "device moved outside the geofence" alert is a notification message with `high` priority and a 10-minute TTL, because an alert about a theft an hour ago is useless. The periodic "please report your position" ping is a data-only message with `normal` priority and a collapse key, so only the newest ping is delivered.

### Testing a push

1. Run the app on a real device and print the token (`debugPrint(token)`).
2. In the Firebase console, open **Messaging**, create a campaign, choose **Send test message**, paste the token.
3. Test each state: app open, app in background, app swiped away. Then test a tap in each state.
4. Send from NestJS with a script or an admin endpoint, and check the logs for failed tokens.

> **In one line:** FCM delivers messages through one OS connection; your app stores tokens on your server, handles foreground, background and terminated states with separate APIs, and your NestJS server sends with `firebase-admin` and cleans up dead tokens.

## 21.6 Crashlytics and Analytics

### Crashlytics: knowing when your app breaks

On the web, an error reaches your server logs. On a phone, a crash happens far away on a device you will never see, and the user usually just uninstalls. **Crashlytics** collects crashes and errors from every installation, groups identical ones into **issues**, and shows how many users each affects, with the stack trace, device model, OS version and your custom logs.

```bash
flutter pub add firebase_crashlytics
flutterfire configure        # adds the Crashlytics Gradle plugin on Android
```

Flutter has two kinds of uncaught errors, and you must catch both:

```dart
import 'dart:ui';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import 'firebase_options.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);

  // Do not collect reports from your own debug sessions.
  await FirebaseCrashlytics.instance.setCrashlyticsCollectionEnabled(!kDebugMode);

  // 1. Errors thrown inside the Flutter framework (build, layout, paint).
  FlutterError.onError = FirebaseCrashlytics.instance.recordFlutterFatalError;

  // 2. Errors outside Flutter's handlers, such as an uncaught async exception.
  PlatformDispatcher.instance.onError = (error, stack) {
    FirebaseCrashlytics.instance.recordError(error, stack, fatal: true);
    return true; // handled
  };

  runApp(const MaterialApp(home: Scaffold()));
}
```

Add context so an issue is easy to reproduce:

```dart
import 'package:firebase_crashlytics/firebase_crashlytics.dart';

Future<void> addCrashContext(String userId) async {
  final c = FirebaseCrashlytics.instance;
  await c.setUserIdentifier(userId);              // an internal ID, never an email or phone
  await c.setCustomKey('flavor', 'prod');
  await c.setCustomKey('donor_mode', true);
  c.log('Opened request details');                // breadcrumbs shown with the next crash
}

Future<void> loadDonors() async {
  try {
    // ... call the API
  } catch (e, s) {
    // A NON-fatal error: the app continues, but you still want to know.
    await FirebaseCrashlytics.instance.recordError(e, s, reason: 'Donor search failed');
  }
}
```

Force a test crash once to confirm the setup. Reports appear after the app is **restarted**, because the crash itself kills the app before it can upload.

```dart
// A temporary button in a debug screen of a release build:
// FirebaseCrashlytics.instance.crash();
```

> **Common mistake:** Building a release with `--obfuscate --split-debug-info` (section 21.22) and then seeing unreadable stack traces in Crashlytics. Obfuscated Dart stack traces need the symbol files uploaded: `firebase crashlytics:symbols:upload --app=<FIREBASE_APP_ID> build/symbols`. Do it in CI after each release build.

### Analytics: knowing how your app is used

**Google Analytics for Firebase** records **events** (something happened) and **user properties** (facts about the user). Some events are automatic: first open, session start, screen views, app updates. You add the ones that matter to your product.

```bash
flutter pub add firebase_analytics
```

```dart
import 'package:firebase_analytics/firebase_analytics.dart';
import 'package:flutter/material.dart';

final analytics = FirebaseAnalytics.instance;

// Log screen views automatically for Navigator routes.
final observer = FirebaseAnalyticsObserver(analytics: analytics);
// MaterialApp(navigatorObservers: [observer], ...)
// With GoRouter: GoRouter(observers: [observer], ...)

Future<void> logDonorResponded(String requestId, double distanceKm) async {
  // Event names: letters, digits and underscores, starting with a letter, max 40 chars.
  await analytics.logEvent(
    name: 'donor_responded',
    parameters: {
      'request_id': requestId,                  // values must be String or num
      'distance_km': distanceKm,
    },
  );
}

Future<void> tagUser(String bloodGroup) async {
  await analytics.setUserProperty(name: 'blood_group', value: bloodGroup);
}
```

To watch events live while developing, enable debug mode for your package and open **DebugView** in the console:

```bash
adb shell setprop debug.firebase.analytics.app com.bloodbridge.app
# turn it off again with:
adb shell setprop debug.firebase.analytics.app .none.
```

> **Difference:** **Crashlytics vs Analytics vs your server logs.** **Crashlytics** answers "what broke on the device, and for how many users?". **Analytics** answers "what do users do, and where do they drop off?". **Server logs** (Chapter 24) answer "what did the API do with each request?". You need all three; none replaces the others.

> **Warning:** Analytics and crash reports are personal data under privacy laws and store policies. Never log names, emails, phone numbers, precise locations or health data as event parameters. Declare the collection in Google Play's **Data safety** form and Apple's **App Privacy** section (sections 21.19 and 21.20), and offer an opt-out with `analytics.setAnalyticsCollectionEnabled(false)` and `setCrashlyticsCollectionEnabled(false)` where required.

> **In one line:** Crashlytics catches every Flutter and async error with context; Analytics records meaningful events; together they show you what is happening on phones you will never touch.

> **From the past:** On 6 May 2020 many popular iPhone apps, including Spotify, TikTok, Pinterest and Venmo, began crashing the moment they opened. None of those companies had released an update. All of them included Facebook's iOS SDK for login or analytics, and a change on Facebook's servers sent the SDK data it did not expect, which crashed it during app start-up. The same thing happened again in July 2020. Crash reporting tools showed the spike within minutes, but the apps could not fix it until Facebook reverted the change. The lesson for you: every third-party SDK runs inside your app with your app's reputation. Add SDKs only when you need them, watch Crashlytics after any outside change, and make sure start-up code survives a failing dependency.

## 21.7 Runtime permissions with `permission_handler`

Modern phones protect sensitive features behind **runtime permissions**: the app must ask, and the user can say no. This is the "licence" part of our mall analogy.

> **The problem it solved:** On Android before version 6.0 (2015), users accepted **all** permissions at install time as one long list, and most people accepted without reading. Apps quietly read contacts and locations. Android 6.0 introduced **runtime permissions**, asked at the moment of use. Later versions went further: Android 10 separated **background** location, Android 11 added "Only this time", Android 12 added **approximate** location, and Android 13 made notifications a permission. iOS has asked at runtime from the start and requires a **purpose string** explaining every request.

### Two layers: declare, then request

Every permission has two parts:

1. **Declare** it in the platform files, or the request fails immediately.
2. **Request** it at runtime in Dart, and handle every answer.

**Android** declarations go in `android/app/src/main/AndroidManifest.xml`, above `<application>`:

```text
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <application ...>
```

**iOS** declarations are **purpose strings** in `ios/Runner/Info.plist`. The text is shown in the system dialog, and App Review rejects vague ones:

```text
<key>NSCameraUsageDescription</key>
<string>BloodBridge uses the camera to photograph your donor card.</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>Choose a photo of your donor card from your library.</string>
<key>NSLocationWhenInUseUsageDescription</key>
<string>Your location is used to find blood requests within 10 km.</string>
```

> **Common mistake:** Forgetting an iOS purpose string. Android simply returns "denied", but iOS **crashes the app instantly** when it requests a permission whose `Info.plist` key is missing. If an iOS build closes the moment you tap "Take photo", check `Info.plist` first.

### Requesting in Dart

```bash
flutter pub add permission_handler
```

On iOS, `permission_handler` also needs compile-time flags that enable only the permissions you use (so App Review does not see code for permissions you never request). Follow the iOS setup section of its README for your Flutter version.

```dart
import 'package:permission_handler/permission_handler.dart';

enum PermissionOutcome { granted, denied, blocked }

Future<PermissionOutcome> ensureCameraPermission() async {
  var status = await Permission.camera.status;    // check without asking

  if (status.isGranted || status.isLimited) return PermissionOutcome.granted;

  // The user said "Don't ask again" (Android) or denied once (iOS).
  // The system will not show the dialog again; only Settings can change it.
  if (status.isPermanentlyDenied || status.isRestricted) return PermissionOutcome.blocked;

  status = await Permission.camera.request();      // shows the system dialog
  if (status.isGranted) return PermissionOutcome.granted;
  if (status.isPermanentlyDenied) return PermissionOutcome.blocked;
  return PermissionOutcome.denied;
}

Future<void> requestSeveral() async {
  // Ask for related permissions together; returns a map of results.
  final results = await [Permission.camera, Permission.microphone].request();
  if (results[Permission.microphone]!.isDenied) {
    // Video recording without sound, or explain and ask again later.
  }
}
```

| Status | Meaning | What to do |
|---|---|---|
| `granted` | Allowed | Use the feature |
| `denied` | Not allowed yet, can ask again | Explain the benefit, ask again later |
| `permanentlyDenied` | User chose "Don't ask again", or iOS already denied | Show a button that calls `openAppSettings()` |
| `restricted` | iOS: blocked by parental controls or device management | Explain that the feature is unavailable |
| `limited` | iOS: access to some photos only | Work with the selected photos |
| `provisional` | iOS: quiet notifications allowed without asking | Notifications arrive silently in Notification Centre |

### A good permission flow in the UI

```dart
import 'package:flutter/material.dart';
import 'package:permission_handler/permission_handler.dart';

Future<bool> askWithExplanation(
  BuildContext context, {
  required Permission permission,
  required String title,
  required String reason,
}) async {
  final status = await permission.status;
  if (status.isGranted) return true;
  if (!context.mounted) return false;

  // 1. Explain BEFORE the system dialog (a "pre-permission" screen).
  final proceed = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: Text(title),
      content: Text(reason),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Not now')),
        FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Continue')),
      ],
    ),
  );
  if (proceed != true) return false;

  // 2. Blocked: the only path is Settings.
  if (status.isPermanentlyDenied) {
    await openAppSettings();
    return false; // check again when the app resumes
  }

  // 3. Ask the system.
  return (await permission.request()).isGranted;
}
```

> **Difference:** **`denied` vs `permanentlyDenied`.** After `denied`, calling `request()` shows the system dialog again. After `permanentlyDenied`, `request()` returns immediately without any dialog, and the user must change it in Settings. Apps that keep calling `request()` in this state look broken: the button does nothing. Detect it and offer "Open Settings".

> **Tip:** Ask for the **smallest** permission that works. If you only need a photo the user picks, use the system photo picker (section 21.10), which on Android 13+ and iOS needs **no** permission at all. If approximate location is enough, do not ask for precise.

> **In one line:** Declare each permission in the manifest or `Info.plist`, request it in Dart at the moment of use with an explanation, and handle granted, denied and permanently denied separately.

> **Looking ahead:** Each new Android and iOS version has made permissions narrower: one-time access, approximate location, access to only selected photos, and system pickers that need no permission at all. Google Play now also asks apps to justify some broad permissions, such as full access to photos, and rejects apps that cannot. Expect this trend to continue, with more data reached through system pickers and more permissions that the store reviews. Expect apps that ask for too much to be rejected or distrusted. What to learn now: design each feature to work with the smallest permission, and handle "denied" and "limited" as normal states, not errors.

## 21.8 Location and GPS with `geolocator`

### How a phone knows where it is

A phone combines several sources, and the OS mixes them for you (on Android, the **Fused Location Provider** in Google Play services; on iOS, **Core Location**):

| Source | Accuracy | Battery | Works indoors |
|---|---|---|---|
| **GPS / GNSS** satellites | 3–10 m in open sky | High | Poorly |
| **Wi-Fi** network positions | 15–50 m | Low | Yes |
| **Cell towers** | 100 m to several km | Very low | Yes |
| **Sensors** (accelerometer, compass) | Fills gaps between fixes | Low | Yes |

Each position (`Position` in Dart) has latitude, longitude, an **accuracy** radius in metres, altitude, speed, heading and a timestamp. Always look at `accuracy`: a point with 900 m accuracy should not trigger a geofence alarm.

### Setup

```bash
flutter pub add geolocator
```

Android (`AndroidManifest.xml`): `ACCESS_FINE_LOCATION` and `ACCESS_COARSE_LOCATION` as in section 21.7. iOS (`Info.plist`): `NSLocationWhenInUseUsageDescription`.

### Getting the current position safely

```dart
import 'package:geolocator/geolocator.dart';

class LocationException implements Exception {
  LocationException(this.message, {this.canOpenSettings = false});
  final String message;
  final bool canOpenSettings;
}

Future<Position> currentPosition() async {
  // 1. Is location switched on for the whole device?
  if (!await Geolocator.isLocationServiceEnabled()) {
    throw LocationException('Please turn on location services.', canOpenSettings: true);
  }

  // 2. Does this app have permission?
  var permission = await Geolocator.checkPermission();
  if (permission == LocationPermission.denied) {
    permission = await Geolocator.requestPermission();
    if (permission == LocationPermission.denied) {
      throw LocationException('Location permission was denied.');
    }
  }
  if (permission == LocationPermission.deniedForever) {
    throw LocationException('Location is blocked. Enable it in Settings.', canOpenSettings: true);
  }

  // 3. Read the position, with a time limit so the UI never waits forever.
  return Geolocator.getCurrentPosition(
    locationSettings: const LocationSettings(
      accuracy: LocationAccuracy.high,
      timeLimit: Duration(seconds: 15),
    ),
  );
}

// A fast but possibly old fix (may be null). Good for centring a map instantly.
Future<Position?> quickPosition() => Geolocator.getLastKnownPosition();
```

`Geolocator.openLocationSettings()` and `Geolocator.openAppSettings()` take the user to the right place when `canOpenSettings` is true.

> **Note:** Older tutorials pass `desiredAccuracy:` directly to `getCurrentPosition`. That parameter is deprecated; current versions of `geolocator` take a `locationSettings:` object, as above.

### Distance between two points

```dart
import 'package:geolocator/geolocator.dart';

// Straight-line distance in metres (Chapter 7 derived the Haversine formula).
final metres = Geolocator.distanceBetween(30.1575, 71.5249, 30.1960, 71.4753); // Multan
final km = metres / 1000;
```

For BloodBridge, the real 10 km search runs in PostgreSQL with PostGIS (Chapter 29), because the server has all the donors. On the phone, `distanceBetween` is for display ("3.2 km away") and quick local checks.

### Continuous updates with a stream

```dart
import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:geolocator/geolocator.dart';

StreamSubscription<Position>? _sub;

void startTracking(void Function(Position p) onPosition) {
  final LocationSettings settings;
  if (defaultTargetPlatform == TargetPlatform.android) {
    settings = AndroidSettings(
      accuracy: LocationAccuracy.high,
      distanceFilter: 25,                         // only report after moving 25 m
      intervalDuration: const Duration(seconds: 10),
    );
  } else if (defaultTargetPlatform == TargetPlatform.iOS) {
    settings = AppleSettings(
      accuracy: LocationAccuracy.high,
      distanceFilter: 25,
      activityType: ActivityType.automotiveNavigation,
      pauseLocationUpdatesAutomatically: true,    // iOS pauses when the device is still
    );
  } else {
    settings = const LocationSettings(accuracy: LocationAccuracy.high, distanceFilter: 25);
  }

  _sub = Geolocator.getPositionStream(locationSettings: settings).listen(
    onPosition,
    onError: (Object e) => debugPrint('Location error: $e'),
  );
}

Future<void> stopTracking() async {
  await _sub?.cancel();   // always cancel, or GPS keeps running and drains the battery
  _sub = null;
}
```

`AndroidSettings` and `AppleSettings` come from the platform packages that `geolocator` re-exports, so the single `geolocator` import is enough in current versions.

> **Difference:** **`distanceFilter` vs `intervalDuration`.** `distanceFilter` says "tell me only after the device has moved this many metres", which saves battery and network when a device is parked. `intervalDuration` (Android) says "try to give me an update this often". For a parked NOX vehicle, a distance filter means near-zero updates; for a moving one, the interval caps how often you get them.

### Background location for NOX

NOX must report the position of a vehicle or phone **while the app is not on screen**. This is the hardest permission area on mobile, because it affects battery and privacy, and both stores police it.

There are two very different approaches on Android:

> **Difference:** **Foreground service vs background location permission (Android).** A **foreground service** is a task the user can see: Android shows a permanent notification ("NOX is tracking this device"), and while it runs, an app that has the normal **while-in-use** permission keeps receiving location even after the user leaves the app. The **`ACCESS_BACKGROUND_LOCATION`** permission ("Allow all the time") lets the app read location with **no** visible service, at any time. Google recommends the foreground service approach. Background permission needs a separate request (Android 11+ sends the user to Settings), a Play Console declaration with a video, and proof that it is core to the app.

**Option 1: a foreground service with `geolocator`.** `geolocator` can start its own Android foreground service when you pass a `ForegroundNotificationConfig`:

```dart
import 'package:geolocator/geolocator.dart';

// Start this while the app is VISIBLE (for example, from a "Start tracking" button).
Stream<Position> noxTrackingStream() {
  return Geolocator.getPositionStream(
    locationSettings: AndroidSettings(
      accuracy: LocationAccuracy.high,
      distanceFilter: 20,
      intervalDuration: const Duration(seconds: 15),
      foregroundNotificationConfig: const ForegroundNotificationConfig(
        notificationTitle: 'NOX tracking is on',
        notificationText: 'This device shares its location with your NOX group.',
        enableWakeLock: true,         // keep the CPU awake enough to deliver updates
        setOngoing: true,             // the user cannot swipe the notification away
      ),
    ),
  );
}
```

The manifest needs the foreground service permissions. Since Android 14, every foreground service must declare a **type**, and location services need their own permission:

```text
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission
    android:name="android.permission.FOREGROUND_SERVICE_LOCATION" />
<uses-permission android:name="android.permission.WAKE_LOCK" />
<!-- Only if you truly need location with NO visible service: -->
<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
```

Google Play also asks you to declare each foreground service type you use in Play Console (App content, Foreground service permissions), with a short description and often a video of the feature.

**iOS.** iOS has no foreground services. Instead:

1. In Xcode, add **Background Modes** and check **Location updates** (this adds `UIBackgroundModes` with `location` to `Info.plist`).
2. Add `NSLocationAlwaysAndWhenInUseUsageDescription` to `Info.plist` if you request "Always".
3. Start updates with `AppleSettings(allowBackgroundLocationUpdates: true, showBackgroundLocationIndicator: true)`. The blue status-bar indicator tells the user that the app is using location.

> **Warning:** iOS App Review and Google Play both reject apps that request background location without a clear, user-visible reason. Your listing, onboarding and in-app text must explain it. Ask for "Always" only **after** the user has used the feature with "While using", and only for features that really need it. Location is personal data: encrypt it in transit (HTTPS/WSS), limit how long you keep history, and let users stop sharing.

### Battery and reliability for a tracking app

- **Throttle what you send.** Collect a position every 15 seconds, but send to the server only when the device moved more than 20 m or a minute has passed. Chapter 25 builds the Socket.IO side of NOX live tracking with exactly this throttling.
- **Batch when offline.** Store unsent points locally (Chapter 20 compared Drift, Isar and sqflite) and upload them in one request when the network returns.
- **Adapt accuracy.** Use `high` while moving and `low` or a larger `distanceFilter` when parked.
- **Expect OEM battery killers.** Some Android manufacturers stop background services aggressively. Guide users to exclude the app from battery optimisation for tracking devices, and detect gaps in the data on the server.
- **Survive restarts.** After a reboot or a force stop, nothing runs until the user opens the app (or a push wakes it). Show the tracking status clearly in the app.

> **Real-world example:** In **NOX**, the device app starts tracking from a visible "Start monitoring" screen, which launches the `geolocator` foreground service with a permanent notification. Each position goes into a local queue; a Socket.IO emitter sends the newest point every 10 seconds while connected and uploads the queue in bulk after reconnecting. When the server sees no position for five minutes, it sends a high-priority FCM alert to the group admin: "Device offline or tracking stopped".

> **In one line:** Check the location service and permission, read positions with `getCurrentPosition` or a filtered stream, and for background tracking prefer a visible foreground service on Android and Background Modes on iOS, justified to the user and the stores.

> **From the past:** In January 2018 an Australian student noticed that the global heatmap published by **Strava**, a fitness app, showed the running routes of soldiers at military bases in several countries. Each user had only shared their own workouts, but the combined map revealed the outlines and patrol routes of sites that were meant to be secret. Militaries reviewed their rules for fitness trackers, and Strava made it easier to opt out of the heatmap. The lesson for you: location data is sensitive even when each point seems harmless, and combining many points reveals much more. For an app like NOX, collect only what the feature needs, keep it for as short a time as possible, and never publish location data without thinking about what the combined picture shows.

## 21.9 Maps with `google_maps_flutter`

`google_maps_flutter` is the official Flutter plugin that shows a native Google Map inside your widget tree. It supports Android, iOS and web.

### Getting an API key

1. In the **Google Cloud console**, select the same project as your Firebase project (a Firebase project *is* a Google Cloud project).
2. Enable **Maps SDK for Android** and **Maps SDK for iOS** (and **Maps JavaScript API** for web).
3. Create API keys under **APIs & Services**, **Credentials**. Make one key per platform and **restrict** each: Android key to your package name plus SHA-1 fingerprints, iOS key to your bundle ID.
4. Maps needs a billing account on the Cloud project. Set a budget alert.

> **Common mistake:** The map shows only a grey grid with the Google logo. This nearly always means the key is wrong, the Maps SDK for that platform is not enabled, billing is not set up, or the key's SHA-1 restriction does not match the build (debug, upload and Play signing keys all have different SHA-1 values). The native log (`flutter run` output or `adb logcat`) usually prints the exact reason.

### Platform setup

```bash
flutter pub add google_maps_flutter
```

**Android.** The minimum is Android API 24. Put the key in the manifest inside `<application>`:

```text
<meta-data
    android:name="com.google.android.geo.API_KEY"
    android:value="${MAPS_API_KEY}" />
```

The `${MAPS_API_KEY}` placeholder is filled from Gradle, so the key does not have to be typed into the manifest:

```text
// android/app/build.gradle.kts
android {
    defaultConfig {
        // Read from android/local.properties or an environment variable in CI.
        manifestPlaceholders["MAPS_API_KEY"] =
            System.getenv("MAPS_API_KEY") ?: "MISSING_KEY"
    }
}
```

**iOS.** The minimum is iOS 15 for the current plugin. Provide the key at launch in `ios/Runner/AppDelegate.swift`:

```text
import Flutter
import GoogleMaps
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions
      launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    GMSServices.provideAPIKey("YOUR_IOS_MAPS_KEY")   // add this line first
    // ... the generated plugin registration code stays as it is ...
    return super.application(
      application, didFinishLaunchingWithOptions: launchOptions)
  }
}
```

Keep the rest of your generated `AppDelegate.swift` as it is (recent Flutter templates add more code for the UIScene lifecycle) and add only the `import GoogleMaps` and `provideAPIKey` lines. The plugin README also explains how to choose the iOS implementation package that matches the Google Maps SDK version you want, because the default iOS implementation is being replaced by SDK-specific ones.

> **Note:** Mobile map keys are embedded in the app, so they are not true secrets. Restrictions (package name and SHA-1, bundle ID) and quotas are what protect them. Never reuse an unrestricted key, and never use your server's Places or Directions key in the app.

### A first map

```dart
import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

class PharmacyMapScreen extends StatefulWidget {
  const PharmacyMapScreen({super.key});
  @override
  State<PharmacyMapScreen> createState() => _PharmacyMapScreenState();
}

class _PharmacyMapScreenState extends State<PharmacyMapScreen> {
  GoogleMapController? _controller;

  static const _multan = CameraPosition(target: LatLng(30.1575, 71.5249), zoom: 13);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Pharmacies near you')),
      // The map must have a bounded size: Scaffold's body gives it the full screen.
      body: GoogleMap(
        initialCameraPosition: _multan,
        onMapCreated: (controller) => _controller = controller,
        myLocationEnabled: true,          // blue dot; needs location permission first
        myLocationButtonEnabled: true,
        zoomControlsEnabled: false,
      ),
    );
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }
}
```

### Markers, circles and polylines

The map's overlays are **sets of immutable objects** passed as widget properties. To change them, build new sets and call `setState` (or rebuild from a Riverpod provider).

```dart
import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

class Pharmacy {
  const Pharmacy(this.id, this.name, this.lat, this.lng, this.inStock);
  final String id;
  final String name;
  final double lat;
  final double lng;
  final bool inStock;
}

class StockMap extends StatelessWidget {
  const StockMap({super.key, required this.me, required this.pharmacies, required this.onOpen});
  final LatLng me;
  final List<Pharmacy> pharmacies;
  final void Function(Pharmacy p) onOpen;

  @override
  Widget build(BuildContext context) {
    final markers = {
      for (final p in pharmacies)
        Marker(
          markerId: MarkerId(p.id),                 // unique and stable
          position: LatLng(p.lat, p.lng),
          icon: BitmapDescriptor.defaultMarkerWithHue(
            p.inStock ? BitmapDescriptor.hueGreen : BitmapDescriptor.hueRed,
          ),
          infoWindow: InfoWindow(
            title: p.name,
            snippet: p.inStock ? 'In stock' : 'Out of stock',
            onTap: () => onOpen(p),
          ),
        ),
    };

    final searchRadius = {
      Circle(
        circleId: const CircleId('radius'),
        center: me,
        radius: 10000,                              // metres: BloodBridge's 10 km
        strokeWidth: 2,
        strokeColor: Colors.red,
        fillColor: Colors.red.withValues(alpha: 0.08),
      ),
    };

    return GoogleMap(
      initialCameraPosition: CameraPosition(target: me, zoom: 12),
      markers: markers,
      circles: searchRadius,
    );
  }
}
```

A NOX route history is a **polyline**:

```dart
import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

Set<Polyline> routeOverlay(List<LatLng> points) => {
      Polyline(
        polylineId: const PolylineId('route'),
        points: points,
        width: 5,
        color: Colors.blue,
      ),
    };
```

### Custom marker images

```dart
import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

Future<BitmapDescriptor> loadPharmacyIcon() {
  // Declare assets/pin_pharmacy.png in pubspec.yaml under flutter: assets:
  return BitmapDescriptor.asset(
    const ImageConfiguration(size: Size(40, 40)),   // logical size on screen
    'assets/pin_pharmacy.png',
  );
}
```

Load icons once (for example in `initState` or a provider) and reuse them. The older `BitmapDescriptor.fromAssetImage` is deprecated in favour of `BitmapDescriptor.asset`. The plugin also supports **Advanced Markers**, which need a **Map ID** from the Cloud console and `markerType: GoogleMapMarkerType.advancedMarker` on the `GoogleMap` widget.

### Moving the camera

```dart
import 'package:google_maps_flutter/google_maps_flutter.dart';

Future<void> focusOn(GoogleMapController c, LatLng target) =>
    c.animateCamera(CameraUpdate.newLatLngZoom(target, 15));

// Fit several points on screen, for example all pharmacies in the result.
Future<void> fitAll(GoogleMapController c, List<LatLng> points) {
  final lats = points.map((p) => p.latitude);
  final lngs = points.map((p) => p.longitude);
  final bounds = LatLngBounds(
    southwest: LatLng(lats.reduce((a, b) => a < b ? a : b), lngs.reduce((a, b) => a < b ? a : b)),
    northeast: LatLng(lats.reduce((a, b) => a > b ? a : b), lngs.reduce((a, b) => a > b ? a : b)),
  );
  return c.animateCamera(CameraUpdate.newLatLngBounds(bounds, 48)); // 48 px padding
}
```

### Live markers for NOX

For a moving device, replace the marker's position whenever a new point arrives from Socket.IO. Use `Marker.copyWith` or rebuild the marker with the same `MarkerId`; the plugin then animates nothing but moves it in place without flicker.

```dart
import 'package:google_maps_flutter/google_maps_flutter.dart';

Map<MarkerId, Marker> updateDeviceMarker(
  Map<MarkerId, Marker> current,
  String deviceId,
  LatLng position,
  double heading,
) {
  final id = MarkerId(deviceId);
  final next = Map<MarkerId, Marker>.of(current);
  next[id] = (current[id] ?? Marker(markerId: id)).copyWith(
    positionParam: position,
    rotationParam: heading,          // point the icon in the direction of travel
    flatParam: true,                 // lie flat on the map so rotation looks right
  );
  return next;                       // pass next.values.toSet() to GoogleMap.markers
}
```

> **Tip:** Hundreds of markers slow a map down. Ask the server only for points inside the visible region (`controller.getVisibleRegion()` gives the bounds), and cluster dense areas. The plugin has built-in marker clustering through `ClusterManager`.

> **Real-world example:** **Pillpoint**'s Flutter companion app searches "Panadol near me": it reads the user's position with `geolocator`, calls the NestJS `/pharmacies/search?lat=&lng=&radiusKm=5&q=panadol` endpoint (which runs a PostGIS query), shows green and red markers for in-stock and out-of-stock stores, and opens directions in the Google Maps app with `url_launcher` when the user taps an info window.

> **In one line:** `google_maps_flutter` shows a native map configured by API keys per platform; you control it with `CameraPosition`, a `GoogleMapController`, and sets of `Marker`, `Circle` and `Polyline` objects.

## 21.10 Camera and image picker

There are two ways to get a photo, and most apps only need the first.

> **Difference:** **`image_picker` vs `camera`.** `image_picker` opens the **system** camera app or photo picker and returns the chosen file. It is a few lines of code, looks native and, for the gallery, needs no permission on modern Android and iOS. The `camera` package shows a **live preview inside your own UI**, so you control the overlay, flash, zoom and capture button, but you handle permissions, lifecycle and device differences yourself. Use `image_picker` for "upload a photo"; use `camera` for scanning, custom overlays or rapid capture.

### `image_picker`

```bash
flutter pub add image_picker
```

iOS needs `NSCameraUsageDescription` and `NSPhotoLibraryUsageDescription` (section 21.7). On Android 13+ the picker uses the system **Photo Picker**, which needs no storage permission.

```dart
import 'dart:io';

import 'package:image_picker/image_picker.dart';

final _picker = ImagePicker();

Future<File?> takeDonorCardPhoto() async {
  final XFile? shot = await _picker.pickImage(
    source: ImageSource.camera,         // or ImageSource.gallery
    maxWidth: 1600,                     // resize on the device: smaller uploads
    imageQuality: 80,                   // JPEG quality 0-100
    preferredCameraDevice: CameraDevice.rear,
  );
  if (shot == null) return null;        // the user cancelled
  return File(shot.path);
}

Future<List<XFile>> pickSeveralPhotos() => _picker.pickMultiImage(limit: 5, imageQuality: 80);
```

> **Common mistake:** Uploading the original 12-megapixel photo (4–8 MB) over a mobile connection. Always pass `maxWidth` and `imageQuality`, which typically shrink a photo to 200–400 KB with no visible loss for documents and profile pictures.

On Android, the system may kill your app while the camera app is open (common on low-memory phones). When your app restarts, recover the result:

```dart
import 'package:image_picker/image_picker.dart';

Future<void> recoverLostPhoto(void Function(XFile file) onRecovered) async {
  final LostDataResponse response = await ImagePicker().retrieveLostData();
  if (response.isEmpty) return;
  final files = response.files;
  if (files != null && files.isNotEmpty) onRecovered(files.first);
}
```

### Uploading the photo to NestJS

The upload uses Dio `FormData` (Chapter 20); the NestJS side uses `FileInterceptor` with type and size validation (Chapter 24).

```dart
import 'package:dio/dio.dart';
import 'package:image_picker/image_picker.dart';

Future<String> uploadDonorCard(Dio dio, XFile photo) async {
  final form = FormData.fromMap({
    'file': await MultipartFile.fromFile(photo.path, filename: 'donor-card.jpg'),
  });
  final res = await dio.post<Map<String, dynamic>>(
    '/donors/me/card',
    data: form,
    onSendProgress: (sent, total) {
      // update a progress bar: sent / total
    },
  );
  return res.data!['url'] as String;
}
```

### The `camera` package

```bash
flutter pub add camera
```

```dart
import 'package:camera/camera.dart';
import 'package:flutter/material.dart';

class ScanScreen extends StatefulWidget {
  const ScanScreen({super.key});
  @override
  State<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends State<ScanScreen> with WidgetsBindingObserver {
  CameraController? _controller;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _start();
  }

  Future<void> _start() async {
    final cameras = await availableCameras();
    final back = cameras.firstWhere(
      (c) => c.lensDirection == CameraLensDirection.back,
      orElse: () => cameras.first,
    );
    final controller = CameraController(back, ResolutionPreset.high, enableAudio: false);
    await controller.initialize();          // asks for camera permission if needed
    if (!mounted) return;
    setState(() => _controller = controller);
  }

  // The camera is a shared device: release it when the app goes to the background.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final c = _controller;
    if (c == null || !c.value.isInitialized) return;
    if (state == AppLifecycleState.inactive) {
      c.dispose();
      _controller = null;
    } else if (state == AppLifecycleState.resumed) {
      _start();
    }
  }

  Future<void> _capture() async {
    final file = await _controller!.takePicture();   // XFile with the JPEG path
    if (mounted) Navigator.pop(context, file);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = _controller;
    if (c == null || !c.value.isInitialized) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    return Scaffold(
      body: Stack(children: [
        Positioned.fill(child: CameraPreview(c)),
        Align(
          alignment: Alignment.bottomCenter,
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: FloatingActionButton(onPressed: _capture, child: const Icon(Icons.camera)),
          ),
        ),
      ]),
    );
  }
}
```

> **Real-world example:** **ScamShield AI** lets users screenshot a suspicious WhatsApp message and pick it with `image_picker` from the gallery. The Flutter app resizes it to a maximum width of 1280 px and uploads it to the FastAPI backend, which sends the image to the OpenAI API for a verdict in Urdu or English (Volume 2, Chapter 6). No camera permission is needed at all.

> **In one line:** Use `image_picker` to get photos from the system camera or picker with resizing, and the `camera` package only when you need a live preview in your own UI.

## 21.11 Local notifications

A **local notification** is created by the app itself on the device, with no server and no FCM. You use it for reminders ("You can donate again from today"), for showing FCM messages while the app is in the foreground (section 21.5), and for progress or status (a finished upload).

```bash
flutter pub add flutter_local_notifications
```

Recent major versions of `flutter_local_notifications` use **named parameters** for most methods (for example `initialize(settings: ...)` and `show(id: ..., title: ...)`), and the Android build needs core library desugaring enabled in Gradle. Follow the Android setup section of the README for the exact Gradle lines.

```dart
// lib/notifications/local_notifications.dart
import 'dart:convert';

import 'package:flutter_local_notifications/flutter_local_notifications.dart';

final FlutterLocalNotificationsPlugin localNotifications = FlutterLocalNotificationsPlugin();

const urgentChannel = AndroidNotificationChannel(
  'urgent_requests',                         // id: must match the FCM channelId
  'Urgent blood requests',                   // name shown in system settings
  description: 'Alerts when someone nearby needs your blood group',
  importance: Importance.max,                // pops up on screen with sound
);

Future<void> initLocalNotifications(void Function(String? payload) onTap) async {
  const settings = InitializationSettings(
    android: AndroidInitializationSettings('@drawable/ic_stat_notify'),
    iOS: DarwinInitializationSettings(
      // Do not prompt here; firebase_messaging.requestPermission() asks at a better time.
      requestAlertPermission: false,
      requestBadgePermission: false,
      requestSoundPermission: false,
    ),
  );

  await localNotifications.initialize(
    settings: settings,
    // Called when the user taps a notification while the app is running.
    onDidReceiveNotificationResponse: (response) => onTap(response.payload),
  );

  // Create the Android channel once; later calls with the same id change nothing.
  await localNotifications
      .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
      ?.createNotificationChannel(urgentChannel);
}

// Used by the FCM onMessage listener in section 21.5.
Future<void> showForegroundNotification(
  String? title,
  String? body,
  Map<String, dynamic> data,
) async {
  await localNotifications.show(
    id: DateTime.now().millisecondsSinceEpoch ~/ 1000,  // unique id: does not overwrite
    title: title,
    body: body,
    notificationDetails: NotificationDetails(
      android: AndroidNotificationDetails(
        urgentChannel.id,
        urgentChannel.name,
        channelDescription: urgentChannel.description,
        importance: Importance.max,
        priority: Priority.high,
      ),
      iOS: const DarwinNotificationDetails(),
    ),
    payload: jsonEncode(data),                 // read back in onTap
  );
}
```

If a tap on a local notification **launched** the app, `onDidReceiveNotificationResponse` does not fire. Read it at start-up instead:

```dart
Future<String?> launchPayload() async {
  final details = await localNotifications.getNotificationAppLaunchDetails();
  if (details?.didNotificationLaunchApp ?? false) {
    return details!.notificationResponse?.payload;
  }
  return null;
}
```

### Scheduled reminders

Scheduling uses time-zone-aware dates from the `timezone` package, so "9:00 tomorrow" stays correct across daylight saving changes (Pakistan does not use DST today, but many of your users' countries do).

```bash
flutter pub add timezone flutter_timezone
```

```dart
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_timezone/flutter_timezone.dart';
import 'package:timezone/data/latest_all.dart' as tz;
import 'package:timezone/timezone.dart' as tz;

import 'local_notifications.dart';

Future<void> setupTimeZones() async {
  tz.initializeTimeZones();
  final local = await FlutterTimezone.getLocalTimezone();
  tz.setLocalLocation(tz.getLocation(local.identifier)); // e.g. Asia/Karachi
}

// BloodBridge: remind the donor when the 90-day cooldown ends.
Future<void> scheduleEligibilityReminder(DateTime lastDonation) async {
  final eligible = lastDonation.add(const Duration(days: 90));
  final at = tz.TZDateTime(tz.local, eligible.year, eligible.month, eligible.day, 10);
  if (at.isBefore(tz.TZDateTime.now(tz.local))) return;

  await localNotifications.zonedSchedule(
    id: 9001,                                   // fixed id: rescheduling replaces it
    title: 'You can donate again',
    body: 'Your 90-day rest period is over. Thank you for saving lives.',
    scheduledDate: at,
    notificationDetails: const NotificationDetails(
      android: AndroidNotificationDetails('reminders', 'Reminders'),
    ),
    androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle, // no exact-alarm permission
  );
}
```

> **Note:** The `getLocalTimezone()` return type changed between `flutter_timezone` versions (older ones return a plain `String`). If `.identifier` does not compile, your version returns the name directly.

> **Difference:** **Local notification vs push notification.** A **local** notification is created on the device by your app's own code, works offline, and can be scheduled, but it only knows what the app already knows. A **push** notification comes from your server through FCM and APNs, can reach a phone where the app is not running, and carries new information (a new blood request). Real apps use both: push for new events, local for reminders and for displaying pushes in the foreground.

> **Tip:** Use `AndroidScheduleMode.inexactAllowWhileIdle` unless exact timing truly matters. Exact alarms need the `SCHEDULE_EXACT_ALARM` permission, which recent Android versions deny by default and Google Play restricts to alarm and calendar apps.

> **In one line:** `flutter_local_notifications` creates channels, shows notifications from the app itself, schedules reminders with time zones, and displays FCM messages while the app is open.

## 21.12 Platform channels: calling Kotlin and Swift

Plugins such as `geolocator` and `camera` are Dart code on top of **native** Kotlin/Java and Swift/Objective-C code. When no plugin exists for what you need (a vendor SDK, a special hardware API, a device-admin feature for NOX), you write the bridge yourself with **platform channels**.

### How a method channel works

```text
   Dart (UI isolate)                    Native (Android main thread)
   ─────────────────                    ───────────────────────────
   MethodChannel('nox/device')          MethodChannel(messenger, 'nox/device')
        │                                        ▲
        │ invokeMethod('getBatteryInfo',         │ setMethodCallHandler
        │              {'detailed': true})       │
        ▼                                        │
   encode with StandardMessageCodec ──► bytes ──►┘
                                                 │ result.success(map)
   Future completes with the Map  ◄── bytes ◄────┘ or result.error(...)
```

Messages are **asynchronous** and encoded with `StandardMessageCodec`, which supports `null`, `bool`, `int`, `double`, `String`, typed byte lists, `List` and `Map`. Anything else must be converted first.

| Channel type | Direction | Use it for |
|---|---|---|
| `MethodChannel` | Request and reply, either side can call | "Do something and give me a result" |
| `EventChannel` | Native to Dart, a stream | Sensor readings, connectivity changes |
| `BasicMessageChannel` | Messages both ways with a custom codec | Rare, low-level |

### The Dart side

```dart
import 'package:flutter/services.dart';

class DeviceInfoChannel {
  static const _channel = MethodChannel('com.nox.app/device');

  Future<Map<String, Object?>> batteryInfo() async {
    try {
      final result = await _channel.invokeMapMethod<String, Object?>('getBatteryInfo');
      return result ?? {};
    } on PlatformException catch (e) {
      // Thrown when native code calls result.error(...)
      throw StateError('Native error ${e.code}: ${e.message}');
    } on MissingPluginException {
      // No handler on this platform (for example, running on web or desktop)
      return {};
    }
  }
}
```

### The Android side (Kotlin)

`android/app/src/main/kotlin/com/nox/app/MainActivity.kt`:

```text
package com.nox.app

import android.content.Context
import android.os.BatteryManager
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private val channelName = "com.nox.app/device"

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(
            flutterEngine.dartExecutor.binaryMessenger, channelName
        ).setMethodCallHandler { call, result ->
            // Runs on the Android main (UI) thread.
            when (call.method) {
                "getBatteryInfo" -> {
                    val bm = getSystemService(Context.BATTERY_SERVICE)
                        as BatteryManager
                    val level = bm.getIntProperty(
                        BatteryManager.BATTERY_PROPERTY_CAPACITY
                    )
                    if (level >= 0) {
                        result.success(mapOf(
                            "level" to level,
                            "charging" to bm.isCharging
                        ))
                    } else {
                        result.error("UNAVAILABLE", "No battery info", null)
                    }
                }
                else -> result.notImplemented()
            }
        }
    }
}
```

### The iOS side (Swift)

With the UIScene lifecycle (the default for new projects since Flutter 3.41), the window is not ready in `didFinishLaunchingWithOptions`, so channels are created in `didInitializeImplicitFlutterEngine`. In `ios/Runner/AppDelegate.swift`:

```text
import Flutter
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {

  func didInitializeImplicitFlutterEngine(
    _ engineBridge: FlutterImplicitEngineBridge
  ) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)

    let channel = FlutterMethodChannel(
      name: "com.nox.app/device",
      binaryMessenger: engineBridge.applicationRegistrar.messenger()
    )
    channel.setMethodCallHandler { call, result in
      guard call.method == "getBatteryInfo" else {
        result(FlutterMethodNotImplemented)
        return
      }
      let device = UIDevice.current
      device.isBatteryMonitoringEnabled = true
      if device.batteryState == .unknown {
        result(FlutterError(code: "UNAVAILABLE",
                            message: "No battery info", details: nil))
      } else {
        result(["level": Int(device.batteryLevel * 100),
                "charging": device.batteryState == .charging])
      }
    }
  }
}
```

If your project still uses the older lifecycle, the equivalent code goes in `application(_:didFinishLaunchingWithOptions:)` using `window?.rootViewController as! FlutterViewController` and its `binaryMessenger`. Check which one your generated `AppDelegate.swift` uses before editing it.

### Event channels for streams

```dart
import 'package:flutter/services.dart';

// Native code pushes events; Dart sees an ordinary Stream.
const _powerEvents = EventChannel('com.nox.app/power');

Stream<bool> chargingChanges() =>
    _powerEvents.receiveBroadcastStream().map((event) => event as bool);
```

On the native side you implement a `StreamHandler` with `onListen` (start sending events through an `EventSink`) and `onCancel` (stop).

> **Tip:** For anything beyond two or three methods, use **Pigeon**, the official code generator. You describe the API once in a Dart file, and Pigeon generates type-safe Dart, Kotlin and Swift code, so channel names and argument types can never get out of sync.

> **Common mistake:** A typo in the channel name or method name on one side. The call fails with `MissingPluginException` or `notImplemented`, often only on one platform. Keep names in one constant per side, test on both platforms, or let Pigeon generate them.

> **Difference:** **Platform channel vs writing a plugin vs FFI.** A **platform channel inside your app** is the quickest way to call native code for one app. A **plugin package** (`flutter create --template=plugin`) packages the same channel code so several apps can reuse it and publish it on pub.dev. **FFI** (`dart:ffi`) calls C functions directly and synchronously, without messages, which suits C libraries such as SQLite or image codecs but not Android or iOS framework APIs.

> **In one line:** Platform channels send asynchronous, encoded messages between Dart and native code: `MethodChannel` for calls, `EventChannel` for streams, and Pigeon to generate both sides safely.

## 21.13 Testing Flutter apps

Chapter 10 introduced the testing pyramid. Flutter has a tool for every level, all run with `flutter test`.

| Level | What it tests | Speed | Runs on | Tool |
|---|---|---|---|---|
| **Unit** | A function or class (eligibility rules, a repository with a fake API) | Milliseconds | Your computer (Dart VM) | `flutter_test` (`test`, `expect`) |
| **Widget** | One widget or screen: renders, taps, text input | Milliseconds to seconds | Your computer, fake rendering | `testWidgets`, `WidgetTester` |
| **Golden** | A widget's pixels compared with a saved PNG | Seconds | Your computer | `matchesGoldenFile` |
| **Integration** | The whole app on a device, real plugins | Minutes | Emulator or phone | `integration_test` package |

```text
  test/
  ├── unit/
  │   └── eligibility_test.dart
  ├── widget/
  │   └── donor_card_test.dart
  └── golden/
      ├── donor_card_golden_test.dart
      └── goldens/
          └── donor_card.png        the approved image, committed to Git
  integration_test/
  └── app_flow_test.dart            runs on a device
```

### Unit tests

```dart
// lib/domain/eligibility.dart
bool canDonate(DateTime? lastDonation, DateTime now) {
  if (lastDonation == null) return true;
  return now.difference(lastDonation).inDays >= 90;     // BloodBridge's 90-day rule
}
```

```dart
// test/unit/eligibility_test.dart
import 'package:bloodbridge_app/domain/eligibility.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  final now = DateTime(2026, 11, 7);

  group('canDonate', () {
    test('first-time donor can donate', () {
      expect(canDonate(null, now), isTrue);
    });
    test('89 days after the last donation is too early', () {
      expect(canDonate(now.subtract(const Duration(days: 89)), now), isFalse);
    });
    test('exactly 90 days is allowed', () {
      expect(canDonate(now.subtract(const Duration(days: 90)), now), isTrue);
    });
  });
}
```

Pass `now` as a parameter instead of calling `DateTime.now()` inside the function. Code that depends on the clock, the network or a plugin is hard to test; code that receives them is easy.

### Mocking with `mocktail`

```bash
flutter pub add dev:mocktail
```

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

abstract class DonorApi {
  Future<List<String>> nearbyDonorIds(double lat, double lng);
}

class DonorRepository {
  DonorRepository(this._api);
  final DonorApi _api;
  Future<int> countNearby(double lat, double lng) async =>
      (await _api.nearbyDonorIds(lat, lng)).length;
}

class MockDonorApi extends Mock implements DonorApi {}

void main() {
  test('counts donors returned by the API', () async {
    final api = MockDonorApi();
    when(() => api.nearbyDonorIds(any(), any())).thenAnswer((_) async => ['a', 'b', 'c']);

    final repo = DonorRepository(api);
    expect(await repo.countNearby(30.15, 71.52), 3);
    verify(() => api.nearbyDonorIds(30.15, 71.52)).called(1);
  });
}
```

> **Tip:** Never call real Firebase, GPS or your production API in unit and widget tests. Hide each behind a small interface (as `DonorApi` above, or `PushService` in section 21.5), and inject a fake. With Riverpod, override providers in the test's `ProviderScope` (Chapter 20).

### Widget tests

```dart
// lib/widgets/donor_card.dart
import 'package:flutter/material.dart';

class DonorCard extends StatelessWidget {
  const DonorCard({super.key, required this.name, required this.group, required this.onContact});
  final String name;
  final String group;
  final VoidCallback onContact;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        leading: CircleAvatar(child: Text(group)),
        title: Text(name),
        trailing: FilledButton(onPressed: onContact, child: const Text('Contact')),
      ),
    );
  }
}
```

```dart
// test/widget/donor_card_test.dart
import 'package:bloodbridge_app/widgets/donor_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('shows the donor and reacts to Contact', (WidgetTester tester) async {
    var tapped = false;

    // pumpWidget builds the widget once inside a test environment.
    await tester.pumpWidget(MaterialApp(
      home: Scaffold(
        body: DonorCard(name: 'Ayesha', group: 'O-', onContact: () => tapped = true),
      ),
    ));

    expect(find.text('Ayesha'), findsOneWidget);
    expect(find.text('O-'), findsOneWidget);

    await tester.tap(find.text('Contact'));
    await tester.pump();             // rebuild after the tap

    expect(tapped, isTrue);
  });
}
```

| `WidgetTester` method | What it does |
|---|---|
| `pumpWidget(w)` | Build `w` as the root |
| `pump([duration])` | Run one frame (optionally advance fake time) |
| `pumpAndSettle()` | Keep pumping until animations finish (fails if they never do) |
| `tap(finder)`, `longPress`, `drag` | Simulate gestures |
| `enterText(finder, 'text')` | Type into a `TextField` |
| `find.text`, `find.byType`, `find.byKey`, `find.byIcon` | Locate widgets |

> **Difference:** **`pump()` vs `pumpAndSettle()`.** `pump()` renders exactly one frame, which is right after a tap that changes state. `pumpAndSettle()` repeats until no more frames are scheduled, which is right after starting a navigation or an animation. A screen with an endless animation (a `CircularProgressIndicator`) never settles, so `pumpAndSettle()` times out; use `pump(const Duration(seconds: 1))` there instead.

### Golden tests

A **golden test** renders a widget and compares it, pixel by pixel, with an approved PNG file. It catches visual regressions: a padding change, a wrong colour, a clipped text.

```dart
// test/golden/donor_card_golden_test.dart
import 'package:bloodbridge_app/widgets/donor_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('DonorCard matches the approved design', (tester) async {
    await tester.binding.setSurfaceSize(const Size(400, 120));  // fixed size: stable images
    await tester.pumpWidget(MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorSchemeSeed: Colors.red),
      home: Scaffold(body: DonorCard(name: 'Ayesha', group: 'O-', onContact: () {})),
    ));

    await expectLater(find.byType(DonorCard), matchesGoldenFile('goldens/donor_card.png'));
  });
}
```

```bash
flutter test --update-goldens test/golden    # create or approve the images
flutter test test/golden                     # compare; fails with a diff image on change
```

> **Common mistake:** Golden tests pass on your laptop and fail in CI. Font rendering and anti-aliasing differ between macOS, Windows and Linux. Generate and check goldens on **one** platform only, usually the Linux CI runner. Also note that tests use a placeholder test font by default, so text appears as boxes unless you load real fonts in the test setup.

### Integration tests

Integration tests run the **real app** on an emulator or phone, with real plugins.

```yaml
# pubspec.yaml
dev_dependencies:
  flutter_test:
    sdk: flutter
  integration_test:
    sdk: flutter
```

```dart
// integration_test/app_flow_test.dart
import 'package:bloodbridge_app/main.dart' as app;
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('donor can search and open a request', (tester) async {
    app.main();                        // start the real app
    await tester.pumpAndSettle();

    await tester.enterText(find.byKey(const Key('search-field')), 'O-');
    await tester.tap(find.byKey(const Key('search-button')));
    await tester.pumpAndSettle(const Duration(seconds: 3));

    expect(find.byType(ListTile), findsWidgets);
  });
}
```

```bash
flutter devices                                    # list emulators and phones
flutter test integration_test -d emulator-5554     # run on one device
```

> **Note:** System dialogs (permission prompts, the notification shade) are outside your app, so `integration_test` cannot tap them. Grant permissions beforehand (`adb shell pm grant com.bloodbridge.app android.permission.ACCESS_FINE_LOCATION`) or use a tool built for native UI automation, such as Patrol or Maestro.

> **In one line:** Unit tests check logic, widget tests check one screen without a device, golden tests check pixels, and integration tests check the whole app on a device; inject fakes for Firebase, GPS and the network.

## 21.14 App icons and splash screens

### Launcher icons

Each platform needs many icon sizes: Android `mipmap` folders for several screen densities plus **adaptive icons** (a foreground layer over a background that the launcher can mask into a circle or squircle), and iOS an `AppIcon` set. The `flutter_launcher_icons` package generates them all from one 1024 × 1024 PNG.

```bash
flutter pub add dev:flutter_launcher_icons
```

```yaml
# pubspec.yaml (top level, not under flutter:)
flutter_launcher_icons:
  image_path: "assets/branding/icon.png"             # 1024x1024, no transparency for iOS
  android: true
  ios: true
  adaptive_icon_background: "#B71C1C"                # BloodBridge red
  adaptive_icon_foreground: "assets/branding/icon_foreground.png"
  remove_alpha_ios: true                             # App Store rejects transparent icons
```

```bash
dart run flutter_launcher_icons
```

> **Tip:** For an adaptive icon foreground, keep the logo inside the central two-thirds of the image. Launchers crop the edges differently, and a logo that touches the border gets cut off on some phones.

### Splash screens

The **native splash screen** is what users see while the Flutter engine starts, before your first frame. Android 12 and later always show a system splash (your icon on a background colour) and allow little customisation. `flutter_native_splash` configures both platforms from `pubspec.yaml`.

```bash
flutter pub add flutter_native_splash
```

```yaml
flutter_native_splash:
  color: "#FFFFFF"
  image: assets/branding/splash_logo.png
  color_dark: "#121212"
  image_dark: assets/branding/splash_logo_dark.png
  android_12:                                    # Android 12+ uses its own rules
    color: "#FFFFFF"
    image: assets/branding/splash_icon_android12.png
```

```bash
dart run flutter_native_splash:create
```

You can keep the native splash on screen while the app initialises, then remove it:

```dart
import 'package:flutter/material.dart';
import 'package:flutter_native_splash/flutter_native_splash.dart';

Future<void> main() async {
  final binding = WidgetsFlutterBinding.ensureInitialized();
  FlutterNativeSplash.preserve(widgetsBinding: binding);  // keep the splash visible

  // ... Firebase.initializeApp, load the saved session, etc.

  runApp(const MaterialApp(home: Scaffold()));
  FlutterNativeSplash.remove();                           // first frame is ready
}
```

> **Common mistake:** Building a second "splash page" in Flutter with a 3-second `Future.delayed` to show the logo. It makes every launch slower and annoys users. Keep start-up work small, run it in parallel, and remove the native splash as soon as the first real screen can be shown.

> **In one line:** Generate icons with `flutter_launcher_icons` and native splash screens with `flutter_native_splash`, both configured in `pubspec.yaml`, and keep the splash only as long as start-up really takes.

## 21.15 Flavors and environments

A **flavor** is a build variant of the same code: for example `dev`, `staging` and `prod`. Each can have its own app name, application ID (so all three install side by side), icon, API URL and Firebase project.

> **Difference:** **Flavor vs build mode.** A **build mode** (`debug`, `profile`, `release`) controls **how** the code is compiled: debug has hot reload and assertions, release is optimised AOT code. A **flavor** controls **which configuration** the app uses. They combine: you can run `dev` in debug mode, and build `prod` in release mode for the store, or `staging` in release mode for testers.

### Android: product flavors

```text
// android/app/build.gradle.kts
android {
    flavorDimensions += "env"
    productFlavors {
        create("dev") {
            dimension = "env"
            applicationIdSuffix = ".dev"           // com.bloodbridge.app.dev
            versionNameSuffix = "-dev"
            resValue("string", "app_name", "BloodBridge Dev")
        }
        create("prod") {
            dimension = "env"
            resValue("string", "app_name", "BloodBridge")
        }
    }
}
```

In `AndroidManifest.xml`, use `android:label="@string/app_name"` so each flavor shows its own name. Per-flavor files such as `google-services.json` go in `android/app/src/dev/` and `android/app/src/prod/`.

### iOS: schemes and configurations

On iOS, a flavor is an Xcode **scheme** (named exactly like the flavor, `dev` or `prod`) plus build configurations such as `Debug-dev` and `Release-prod`. You create them in Xcode (Product, Scheme, Manage Schemes, and Project, Info, Configurations). The Flutter documentation on flavors walks through the screens; it takes about fifteen minutes the first time.

### Dart: choosing configuration

```bash
flutter run --flavor dev --dart-define=API_URL=https://dev-api.bloodbridge.pk
flutter build appbundle --flavor prod --dart-define=API_URL=https://api.bloodbridge.pk
```

```dart
// lib/config/env.dart
import 'package:flutter/services.dart' show appFlavor;

class Env {
  // Compile-time constants from --dart-define (Chapter 20).
  static const apiUrl = String.fromEnvironment('API_URL', defaultValue: 'http://10.0.2.2:3000');
  // appFlavor holds the value passed to --flavor (null when no flavor was given).
  static String get flavor => appFlavor ?? 'dev';
  static bool get isProd => flavor == 'prod';
}
```

For several values, put them in a JSON file per flavor and use `--dart-define-from-file=config/prod.json`.

### Firebase per flavor

Run the FlutterFire CLI once per flavor, pointing to a different Firebase project and output file each time:

```bash
flutterfire configure \
  --project=bloodbridge-dev \
  --out=lib/firebase_options_dev.dart \
  --android-package-name=com.bloodbridge.app.dev \
  --ios-bundle-id=com.bloodbridge.app.dev
```

```dart
import 'package:firebase_core/firebase_core.dart';

import 'config/env.dart';
import 'firebase_options_dev.dart' as dev;
import 'firebase_options_prod.dart' as prod;

Future<void> initFirebase() => Firebase.initializeApp(
      options: Env.isProd
          ? prod.DefaultFirebaseOptions.currentPlatform
          : dev.DefaultFirebaseOptions.currentPlatform,
    );
```

> **Warning:** `--dart-define` values are compiled into the app and can be read by anyone who unpacks it. Use them for URLs, flavor names and public keys only. Never put a server secret, a database password or an OpenAI API key in a mobile app in any form; call your own backend instead (Volume 2, Chapter 6).

> **Real-world example:** **NOX** has three flavors. `dev` points at a local NestJS server, uses the `nox-dev` Firebase project and shows an orange icon. `staging` points at the staging API and goes to testers through Firebase App Distribution. `prod` is the only flavor uploaded to Google Play. Because the application IDs differ, a tester can keep the real NOX app and the staging build on the same phone without mixing data.

> **In one line:** Flavors are build variants with their own ID, name, icon, API URL and Firebase project, selected with `--flavor` and `--dart-define` and combined with debug, profile or release mode.

## 21.16 Versioning: `version: 1.2.0+5`

Every store upload needs a version. In Flutter, one line in `pubspec.yaml` controls both platforms:

```yaml
version: 1.2.0+5
```

```text
        1.2.0      +      5
        ─┬───             ┬
         │                └── build number: an integer that must go UP
         │                    with every upload to a store
         │                      Android: versionCode
         │                      iOS:     CFBundleVersion
         └── version name: what users see (semantic versioning)
               Android: versionName
               iOS:     CFBundleShortVersionString
```

| Part | Shown to users | Rule |
|---|---|---|
| **Version name** `1.2.0` | Yes, in the store and settings | Semantic versioning (Chapter 32): MAJOR.MINOR.PATCH |
| **Build number** `5` | No | Google Play: must be higher than every previous upload, up to 2,100,000,000. App Store: must be higher than previous builds of the same version |

The Android Gradle file reads these values automatically (`versionCode = flutter.versionCode`, `versionName = flutter.versionName`). You can override them for one build without editing the file:

```bash
flutter build appbundle --build-name=1.2.1 --build-number=6
```

> **Common mistake:** Uploading a new build with the same build number after fixing a bug. Play Console rejects it: "Version code 5 has already been used." Increase the build number for **every** upload, even to internal testing. In CI, use the pipeline run number (`--build-number=$GITHUB_RUN_NUMBER`) so it always rises.

> **Difference:** **Version name vs build number.** The **version name** is for people: release notes, support tickets ("I am on 1.2.0"). The **build number** is for machines: stores use it to decide which build is newer. Several builds (`1.2.0+5`, `1.2.0+6`) can share a version name while you test; only the build number must always increase.

> **In one line:** `version: 1.2.0+5` sets the user-visible version name and the build number on both platforms, and the build number must rise with every store upload.

## 21.17 Signing Android apps and building APK and AAB files

### Why apps are signed

> **The problem it solved:** Without signatures, anyone could build a fake "BloodBridge" app and publish it as an "update" to the real one, stealing logins and data. Android therefore requires every app to be **signed** with a private key. The OS only installs an update if it is signed by the **same key** as the installed version. Since August 2021, Google Play requires new apps to use the **Android App Bundle** format and **Play App Signing**, where Google holds the final signing key and you sign uploads with a separate **upload key**.

```text
  You                                Google Play                 Phone
  ───                                ───────────                 ─────
  build AAB ──► sign with            verify upload key
                UPLOAD KEY ─────────►  │
                (your keystore)        ▼
                                     build optimised APKs per
                                     device (ABI, screen, language)
                                       │
                                     sign with APP SIGNING KEY
                                     (kept by Google) ──────────► install
                                                                  or update
```

> **Difference:** **Upload key vs app signing key.** The **upload key** is yours, in a `.jks` keystore file; it proves an upload comes from you. If you lose it, Google can reset it after you prove your identity. The **app signing key** is the one users' phones see. With Play App Signing, Google stores it safely, so you cannot lose it. Without Play App Signing (for example, distributing APKs on your own website), the key you sign with *is* the app signing key, and losing it means you can never update that app again.

> **Difference:** **Debug key vs release key.** `flutter run` signs debug builds automatically with a shared **debug keystore** (`~/.android/debug.keystore`) that every Android developer has. It is fine for development and useless for release: Play rejects debug-signed uploads. Release builds need **your** key.

### Step 1: create an upload keystore (once per app)

```bash
keytool -genkey -v \
  -keystore ~/keys/bloodbridge-upload.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias upload
# It asks for a keystore password, your name and organisation, and a key password.
```

`keytool` comes with Java; Android Studio bundles a JDK (run `flutter doctor -v` to see where).

### Step 2: reference it from `key.properties`

Create `android/key.properties` (never commit it):

```ini
storePassword=the-keystore-password
keyPassword=the-key-password
keyAlias=upload
storeFile=/home/willaye/keys/bloodbridge-upload.jks
```

```bash
# Keep both the properties file and keystores out of Git.
echo "android/key.properties" >> .gitignore
echo "*.jks" >> .gitignore
echo "*.keystore" >> .gitignore
```

### Step 3: configure Gradle

```text
// android/app/build.gradle.kts
import java.io.FileInputStream
import java.util.Properties

val keystoreProperties = Properties()
val keystorePropertiesFile = rootProject.file("key.properties")
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(FileInputStream(keystorePropertiesFile))
}

android {
    // ... namespace, compileSdk, defaultConfig ...

    signingConfigs {
        create("release") {
            keyAlias = keystoreProperties["keyAlias"] as String
            keyPassword = keystoreProperties["keyPassword"] as String
            storeFile = keystoreProperties["storeFile"]?.let { file(it) }
            storePassword = keystoreProperties["storePassword"] as String
        }
    }

    buildTypes {
        release {
            // Replace the template's signingConfigs.getByName("debug")
            signingConfig = signingConfigs.getByName("release")
        }
    }
}
```

> **Warning:** Back up the keystore file **and** both passwords in at least two safe places (a password manager and an encrypted offline copy). Losing them blocks all updates until Google resets the upload key, which takes days; for apps without Play App Signing it is permanent. Committing the keystore to a public repository lets anyone sign uploads as you; if that happens, ask Google for an upload key reset immediately.

### Step 4: build

```bash
flutter clean                                 # optional: start from a clean build
flutter build appbundle --release             # AAB for Google Play
# output: build/app/outputs/bundle/release/app-release.aab

flutter build apk --release                   # one "fat" APK with all CPU architectures
flutter build apk --release --split-per-abi   # one smaller APK per architecture
# output: build/app/outputs/flutter-apk/app-arm64-v8a-release.apk, ...

# With flavors:
flutter build appbundle --release --flavor prod --dart-define-from-file=config/prod.json
```

> **Difference:** **APK vs AAB.** An **APK** (Android Package) is the installable file itself; you can send it to a phone and install it directly. An **AAB** (Android App Bundle) is a publishing format containing all code and resources; Google Play turns it into optimised APKs for each device, so users download only their CPU architecture, screen density and language. Play requires AAB for new apps. Use APKs for direct installs: testers, clients, or stores other than Play.

> **Tip:** Install and test the exact release build before uploading: `flutter install --release` (or `adb install build/app/outputs/flutter-apk/app-arm64-v8a-release.apk`). Some bugs appear only in release mode: missing `@pragma('vm:entry-point')`, code removed by R8 shrinking, or an HTTP (not HTTPS) URL that Android blocks by default.

### Target SDK and other Play technical rules

- **Target API level.** Since **31 August 2026**, new apps and updates on Google Play must target **Android 16 (API level 36)** or higher (Wear OS and Android Automotive apps have slightly lower requirements). Google raises this every year, usually with an August deadline. Flutter's template uses `targetSdk = flutter.targetSdkVersion`; check the value in the built manifest after upgrading Flutter, and set it explicitly if it is lower than Play requires.
- **16 KB memory pages.** Apps that target Android 15 or higher must support devices with 16 KB memory pages. Recent Flutter versions build compatible native libraries; old plugins with their own native `.so` files may need updates.
- **Developer verification.** Google is rolling out mandatory **Android developer verification**: from September 2026, apps installed on certified Android devices in a first set of countries must be registered to a verified developer, with a global rollout planned afterwards. Apps on Play are registered through Play Console, but you must complete identity verification on your account.

> **In one line:** Sign releases with your own upload key (kept out of Git and backed up), let Google hold the app signing key, build an AAB for Play and APKs for direct installs, and meet Play's current target API level.

> **From the past:** In July 2013 the mobile security company **Bluebox Security** revealed a flaw in Android that it called the "Master Key" bug. An APK is a ZIP file, and Android checked the signature against one copy of a file inside it but could install a different copy with the same name. An attacker could therefore change the code inside a real, signed app without breaking its signature, so the change looked like a genuine update. The flaw affected most Android devices of the time, and Google patched it and added checks to Google Play. The lesson for you: signing only protects users if the checking code is correct, which is one reason newer APK signature schemes sign the whole file. Keep your build tools updated and let Gradle use the current signature schemes.

## 21.18 iOS signing basics and builds

iOS signing has more moving parts than Android, but Xcode's **automatic signing** handles most of them once you understand the vocabulary.

| Term | What it is |
|---|---|
| **Apple Developer Program** | The paid membership (99 US dollars per year) needed to put apps on the App Store, use push notifications and TestFlight |
| **Team ID** | Your developer account's identifier |
| **Bundle ID** | The app's unique ID, such as `com.bloodbridge.app` (the iOS equivalent of the Android application ID) |
| **Signing certificate** | Proves the build was made by your team (Development or Distribution) |
| **Provisioning profile** | Combines bundle ID, certificate, allowed capabilities (push, background modes) and, for development, allowed devices |
| **Capabilities / entitlements** | Features the app is allowed to use: Push Notifications, Background Modes, Sign in with Apple |
| **App Store Connect** | The website where you create the app listing, manage TestFlight and submit for review |

### The steps

```bash
open ios/Runner.xcworkspace     # always the workspace, not the .xcodeproj (macOS only)
```

1. In Xcode, select **Runner**, then **Signing & Capabilities**, tick **Automatically manage signing** and choose your Team. Xcode creates certificates and profiles for you.
2. Set the **Bundle Identifier** and add the capabilities you use (Push Notifications, Background Modes).
3. In **App Store Connect**, create a new app with the same bundle ID.
4. Build an archive and upload it:

```bash
flutter build ipa --release
# output: build/ios/archive/Runner.xcarchive and build/ios/ipa/*.ipa
# Upload with Apple's Transporter app, or open the archive in Xcode:
# Window, Organizer, Distribute App, App Store Connect
```

5. The build appears in App Store Connect after processing. Send it to **TestFlight** testers, then submit it for review.

> **Note:** iOS apps can only be built on macOS with Xcode. Without a Mac, use a cloud CI service with macOS runners (GitHub Actions has them, as do Codemagic and Bitrise). Apple also raises the minimum Xcode and SDK version for uploads regularly; since 28 April 2026, uploads must be built with Xcode 26 or later using the iOS 26 SDK, so keep CI images up to date.

> **Common mistake:** Push notifications work in a development build but not in TestFlight. Development builds use the APNs **sandbox** and TestFlight/App Store builds use **production** APNs. A single APNs **auth key** (`.p8`) in Firebase works for both, which is why it is preferred over the older per-environment certificates. Also check that the Push Notifications capability is in the release provisioning profile.

> **In one line:** iOS needs a paid developer account, a bundle ID, a certificate and a provisioning profile with the right capabilities; let Xcode manage signing automatically, then `flutter build ipa` and upload to App Store Connect.

> **From the past:** In September 2015 security researchers found malware called **XcodeGhost** inside apps on Apple's App Store, including a version of the very popular chat app **WeChat**. The developers had not written it. They had downloaded copies of Xcode from fast local file-sharing sites in China instead of from Apple, and those copies had been modified to add hidden code to every app they built. The apps were then signed correctly by their own developers and passed App Store review. Apple removed the affected apps and made official Xcode downloads easier to get in China. The lesson for you: code signing proves who built an app, not that the build tools were clean. Download Xcode, Android Studio and the Flutter SDK only from their official sources.

## 21.19 Publishing to Google Play

### The account

- Register at the **Play Console** with a one-time fee of 25 US dollars and complete **identity verification** (an ID document; organisations also need a D-U-N-S number).
- Choose **personal** or **organisation** account. Organisation accounts suit a business such as a studio publishing client apps.
- **New personal accounts** (created after 13 November 2023) must run a **closed test with at least 12 testers who stay opted in for at least 14 consecutive days** before they can apply for production access. Plan this into the launch schedule: it adds at least two weeks.

### Creating the app and the store listing

| Item | Requirement |
|---|---|
| App name | Up to 30 characters |
| Short description | Up to 80 characters |
| Full description | Up to 4,000 characters |
| App icon | 512 × 512 PNG |
| Feature graphic | 1024 × 500 PNG or JPEG |
| Phone screenshots | At least 2, real screens of the app |
| Privacy policy URL | Required for almost every app; must be a live web page |
| Category and contact email | Required |

### App content declarations

Under **Policy and programs**, **App content**, Play requires several forms before any release:

- **Privacy policy**, and **Data safety**: what data you collect (location, photos, crash logs, identifiers), why, whether it is shared, encrypted in transit, and whether users can request deletion. Include what Firebase SDKs collect (Analytics, Crashlytics, FCM tokens).
- **App access**: if parts of the app need a login, give reviewers working test credentials.
- **Ads**: whether the app contains ads.
- **Content rating**: a questionnaire that produces age ratings.
- **Target audience**: age groups; apps for children have extra rules.
- **Sensitive permissions**: background location, foreground service types, exact alarms and similar each need a declaration, often with a short video showing the feature.
- **Account deletion**: if users can create an account, they must be able to request deletion inside the app **and** through a web link you provide.

### Testing tracks and release

```text
  Internal testing ─► Closed testing ─► Open testing ─► Production
  (up to 100 people,  (invited lists or  (anyone can     (staged rollout:
   available in        Google Groups;     join from the    5% ► 20% ► 50%
   minutes)            the 12-tester      store page)      ► 100%)
                       requirement)
```

1. **Test and release**, choose a track, **Create new release**, upload the AAB.
2. Write release notes per language ("What's new").
3. Review the **pre-launch report**: Google installs the app on real devices and reports crashes, accessibility and security warnings.
4. Roll out. Reviews take from a few hours to several days; new apps and sensitive permissions take longer.
5. For production, use a **staged rollout**, watch Crashlytics and Android vitals (crash rate, ANR rate), and halt the rollout if something breaks.

> **Common mistake:** Getting rejected because the listing, the Data safety form and the app disagree, for example declaring "no location data collected" while the app requests location. Reviewers compare all three. List every SDK's data collection, and make the in-app permission explanations match the declarations.

> **Real-world example:** For **BloodBridge**, the Data safety form declares: approximate and precise location (app functionality: finding nearby requests), name and phone number (account management), health info (blood group, for app functionality), crash logs and diagnostics (Crashlytics), device IDs (FCM tokens and Analytics). All data is encrypted in transit, and users can delete their account from the profile screen or via `bloodbridge.pk/delete-account`.

> **In one line:** Publishing on Play needs a verified account, a complete listing, honest content declarations, a signed AAB on a testing track, and for new personal accounts a 14-day closed test with 12 testers before production.

> **Looking ahead:** In 2025 Google announced that certified Android devices will only install apps from developers who have verified their identity with Google, including apps installed from outside the Play Store, rolled out in stages by country. Expect identity checks, organisation verification and closed testing rules to become a normal part of releasing any Android app. Expect the details and timelines to change as Google responds to feedback from developers and regulators. What to learn now: set up your developer account with accurate details early, keep your signing keys and package names under your control, and read Play Console policy emails carefully.

## 21.20 Publishing to the App Store

The App Store process happens in **App Store Connect**:

1. **Create the app** with the bundle ID, name, primary language and SKU (your own reference code).
2. **App information**: subtitle, category, age rating questionnaire, privacy policy URL.
3. **App Privacy** ("privacy nutrition labels"): declare each data type collected and whether it is linked to the user or used for tracking. If you track users across other companies' apps or websites, you must ask permission with the **App Tracking Transparency** prompt.
4. **Privacy manifest**: apps and many SDKs include a `PrivacyInfo.xcprivacy` file declaring data use and "required reason" APIs. Firebase and current Flutter plugins ship their own; keep them updated.
5. **Screenshots** for the required iPhone sizes (and iPad if you support it), a description, keywords and a support URL.
6. **TestFlight**: internal testers (your team) get builds immediately; external testers (up to 10,000) need a short beta review first.
7. **Submit for review** with notes for the reviewer: a demo account, and an explanation of background location or other unusual features.

Common App Review rejections for apps like yours:

| Guideline area | Typical reason | Fix |
|---|---|---|
| Incomplete information | Reviewer cannot log in | Provide a working demo account in the review notes |
| Purpose strings | "We need your location" is too vague | Explain the concrete benefit in `Info.plist` |
| Background location | No clear user-facing reason | Show the feature and indicator; explain in review notes |
| Account deletion | App lets users sign up but not delete their account | Add in-app account deletion |
| Sign in with Apple | Offers Google or Facebook sign-in but no privacy-friendly equivalent | Add Sign in with Apple or another option meeting Apple's login rules |
| Minimum functionality | The app is just a website in a wrapper | Use native features and offline behaviour |

> **Difference:** **Google Play review vs App Store review.** Play's review is largely automated with human checks for sensitive cases; updates often go live within hours, and policy problems may be flagged after publishing. Apple reviews every build by a human before release, usually within a day or two, and rejects more often on design and guideline grounds. Both enforce privacy declarations and permission justifications.

> **In one line:** On the App Store you create the app in App Store Connect, fill in privacy labels and listing, test with TestFlight, and pass a human review with a demo account and clear explanations.

> **Looking ahead:** Under the European Union's Digital Markets Act, Apple began allowing alternative app marketplaces and some outside payment options for iPhone users in the EU in 2024, and courts and regulators in other countries have pushed for similar changes. Expect app distribution to slowly become less tied to one store per platform, with different rules in different regions. Expect Apple's review and signing to remain in place even for apps sold outside the App Store. What to learn now: master the standard App Store process first, and follow the rules for each country your app targets, because they are likely to keep changing.

## 21.21 CI for Flutter

A CI pipeline (covered fully in Chapter 34) runs analysis and tests on every pull request and builds signed releases on tags, so nobody ships a build that only works on one laptop.

```yaml
# .github/workflows/flutter.yml
name: Flutter CI

on:
  pull_request:
  push:
    tags: ['v*']                 # v1.2.0 tags build a release

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: subosito/flutter-action@v2
        with:
          channel: stable
          cache: true
      - run: flutter pub get
      - run: dart format --output=none --set-exit-if-changed .
      - run: flutter analyze
      - run: flutter test --coverage

  android-release:
    if: startsWith(github.ref, 'refs/tags/v')
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'
      - uses: subosito/flutter-action@v2
        with:
          channel: stable
          cache: true

      # Recreate the keystore and key.properties from encrypted repository secrets.
      - name: Restore signing key
        env:
          KEYSTORE_BASE64: ${{ secrets.ANDROID_KEYSTORE_BASE64 }}
          KEY_PROPERTIES: ${{ secrets.ANDROID_KEY_PROPERTIES }}
        run: |
          echo "$KEYSTORE_BASE64" | base64 --decode > android/app/upload.jks
          echo "$KEY_PROPERTIES" > android/key.properties

      - name: Build AAB
        env:
          MAPS_API_KEY: ${{ secrets.MAPS_API_KEY }}
        run: >
          flutter build appbundle --release --flavor prod
          --build-number=${{ github.run_number }}
          --obfuscate --split-debug-info=build/symbols

      - uses: actions/upload-artifact@v4
        with:
          name: app-release-aab
          path: build/app/outputs/bundle/prodRelease/app-prod-release.aab
```

Prepare the secrets once:

```bash
base64 -w 0 ~/keys/bloodbridge-upload.jks      # paste output into ANDROID_KEYSTORE_BASE64
# ANDROID_KEY_PROPERTIES holds the four lines of key.properties, with
# storeFile=upload.jks (resolved relative to android/app/)
```

From there, the pipeline can upload to Play's internal track (with a Play service account and an action such as `r0adkll/upload-google-play`, or with **fastlane**), upload Crashlytics symbols, and send staging builds to testers with Firebase App Distribution. iOS release jobs need a `macos-latest` runner, plus the signing certificate and profile stored as secrets (fastlane `match` is the common tool).

> **Tip:** Keep the CI Flutter version pinned to the version the team uses (`flutter-version: 3.x.y` in the action) so a new Flutter release does not suddenly change behaviour during a release week. Upgrade deliberately in its own pull request.

> **In one line:** CI runs `format`, `analyze` and `test` on every change and builds signed, numbered, obfuscated releases from tags, using secrets for the keystore and API keys.

## 21.22 App performance and size

### Measure in the right mode

> **Difference:** **Debug vs profile vs release mode.** **Debug** uses a JIT compiler with hot reload and many checks, so it is slow; never judge performance in debug. **Profile** is compiled like release but keeps enough tooling for **Flutter DevTools** to measure frames, CPU and memory. **Release** is fully optimised with no debugging. Measure in profile mode, on a **real, low-end Android phone**, because that is where your users' problems appear.

```bash
flutter run --profile             # then open DevTools from the link in the terminal
```

### Common performance problems and fixes

| Symptom | Likely cause | Fix |
|---|---|---|
| Janky scrolling | Building every item of a long list at once | `ListView.builder`, fixed `itemExtent` when possible |
| Whole screen rebuilds on every change | State held too high in the tree | Split widgets, use `const`, watch narrower Riverpod providers (Chapter 20) |
| Slow first screen | Heavy work in `main()` before `runApp` | Initialise only what the first screen needs; load the rest after |
| Memory grows over time | Undisposed controllers, streams, map controllers | Cancel subscriptions and dispose controllers in `dispose()` |
| UI freezes while parsing | Large JSON parsed on the UI isolate | `Isolate.run` / `compute` (Chapter 18) |
| Images use too much memory | Decoding full-size images for small thumbnails | `cacheWidth` / `cacheHeight` on `Image`, resized thumbnails from the server |
| Battery complaints | GPS stream left running, frequent wake-ups | Cancel streams, use distance filters, batch network calls |

Flutter's **Impeller** renderer, now the default on iOS and Android, compiles shaders ahead of time and removed most of the first-run "shader jank" that older Flutter apps had.

### App size

```bash
flutter build appbundle --analyze-size          # writes a size report you can open in DevTools
flutter build apk --release --split-per-abi     # per-architecture APKs for direct installs
```

Ways to keep the download small:

- **Ship an AAB**, so Play delivers only one architecture and the needed resources.
- **Obfuscate and split debug info**: `--obfuscate --split-debug-info=build/symbols` removes symbol names from the binary (keep the symbols to decode crashes).
- **Shrink assets**: WebP instead of PNG, no unused fonts, vector icons; icon fonts are tree-shaken automatically in release builds.
- **Audit dependencies**: each plugin can bring native libraries; remove packages you no longer use.
- **Deferred components** (Android) load rarely used features on demand.

> **Real-world example:** Imagine the first **ScamShield AI** release APK comes out at around 50 MB because it bundles three font families in every weight, full-resolution PNG illustrations and a PDF plugin nobody uses any more. Shipping an AAB, keeping two font weights, converting images to WebP and removing the unused plugin can cut the Play download for a typical arm64 phone to a fraction of that. Run `--analyze-size` before and after each change to see the real numbers, because download size matters a great deal to users on prepaid mobile data.

> **In one line:** Measure in profile mode on a cheap real phone, fix rebuilds, lists, isolates and disposal, and keep downloads small with AABs, obfuscation, compressed assets and fewer dependencies.

## 21.23 Putting it all together: shipping a BloodBridge feature

This section walks through one realistic feature from first line of code to a phone in a donor's hand. The feature: when a hospital creates an urgent request in **BloodBridge**, matching donors within 10 km who are past their 90-day cooldown get a push notification. Tapping it opens the request on a map with directions. Every step uses something from this chapter, and the section numbers tell you where to look again.

### The flow across the layers

```text
Donor's phone (Flutter)                 Your backend (NestJS + PostgreSQL)
-----------------------                 ----------------------------------
1. Sign in (Firebase Auth, 21.3)
   gets a Firebase ID token
2. Ask notification permission (21.5)
   gets an FCM token
3. POST /devices  { fcmToken } -------> verify ID token (firebase-admin)
   Authorization: Bearer <ID token>     save token in device_tokens table
4. Ask location "while in use" (21.7)
   geolocator position (21.8)
   PATCH /donors/me/location ---------> store latitude and longitude

                                        Hospital creates urgent request
                                        5. SQL: donors within 10 km,
                                           last donation > 90 days ago
                                        6. sendToTokens(...) (21.5)
                                           data: { requestId: "r_812" }
                                                 |
                       Firebase Cloud Messaging  |
                       <-------------------------+
7. Notification shown by the OS
   (or by local notifications in
   the foreground, 21.11)
8. Tap: onMessageOpenedApp or
   getInitialMessage gives requestId
9. GET /requests/r_812 --------------> return hospital, blood group,
10. Show GoogleMap with hospital          coordinates
    marker and a 10 km circle (21.9)
11. Errors go to Crashlytics; "accepted
    request" goes to Analytics (21.6)
```

Notice where the line sits. Firebase handles identity, delivery of the push and crash reports. Your NestJS API and PostgreSQL decide **who** gets the push, because the matching rules (blood group, distance, cooldown) are business logic that belongs in your own database (section 21.1).

### Step 1: write the feature in the app

The tap handler is the glue between push and navigation. The `PushService` from section 21.5 already exposes the tapped message; the router (Chapter 20) does the rest:

```dart
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:go_router/go_router.dart';

/// Opens the request screen when the user taps a push, in any app state.
Future<void> wirePushNavigation(GoRouter router) async {
  // Terminated: the app was launched by tapping the notification.
  final initial = await FirebaseMessaging.instance.getInitialMessage();
  if (initial != null) _open(router, initial);

  // Background: the app was in memory and is brought to the front.
  FirebaseMessaging.onMessageOpenedApp.listen((m) => _open(router, m));
}

void _open(GoRouter router, RemoteMessage message) {
  final id = message.data['requestId'];      // data payload, always strings
  if (id is String && id.isNotEmpty) {
    router.push('/requests/$id');
  }
}
```

### Step 2: test it at the right levels

- **Unit test** (21.13): the cooldown rule `isEligible(lastDonation, today)` with dates 89, 90 and 91 days apart.
- **Widget test**: the request screen shows "B+ needed at Nishtar Hospital" when the repository is mocked with `mocktail`.
- **Golden test**: the request card in light and dark theme, so a styling change is noticed.
- **Integration test** on a real device or emulator: sign in with a test account, open `/requests/test_1` and check the map widget is present.

```bash
flutter analyze
flutter test                                   # unit, widget and golden tests
flutter test integration_test --flavor dev     # on a connected device
```

### Step 3: try it end to end on the dev flavor

```bash
flutter run --flavor dev --dart-define=API_URL=https://dev-api.bloodbridge.pk
```

Copy the FCM token printed in debug mode, then send a test push from the dev NestJS server (or the Firebase console) with `requestId` in the data. Check all three app states by hand: app open, app in the background, and app swiped away. This is the test most teams skip and most bug reports come from.

### Step 4: version, build and sign

The current release is `1.3.0+11`. A new feature is a minor change, so bump the version name and always bump the build number (21.16):

```yaml
# pubspec.yaml
version: 1.4.0+12
```

```bash
flutter build appbundle --release --flavor prod \
  --dart-define=API_URL=https://api.bloodbridge.pk \
  --obfuscate --split-debug-info=build/symbols
# Upload build/symbols to Crashlytics so obfuscated stack traces stay readable (21.6).
```

The build is signed with the upload key from `key.properties` (21.17). In CI (21.21), the same commands run from a tag such as `v1.4.0`, with the keystore and properties restored from encrypted secrets.

### Step 5: release gradually

1. Upload the AAB to the **internal testing** track and install it from Play on two real phones (21.19).
2. Promote to **closed testing** for a small group of volunteer donors.
3. Promote to **production** with a **staged rollout** of 10%.
4. Watch Crashlytics for new issues and the crash-free users percentage for a day or two.
5. Raise the rollout to 50%, then 100%. If a serious crash appears, **halt the rollout**, fix it, and ship `1.4.1+13`.

For iOS, run `flutter build ipa --flavor prod`, upload to App Store Connect, test through **TestFlight**, then submit for review with phased release turned on (21.20).

> **Common mistake:** Testing only the debug build on your own phone and then shipping. Release builds remove assertions, use obfuscation and run with different timing, and your phone has every permission already granted. Always install the actual release build from the internal testing track on a phone with a fresh install, deny a permission once, and check the app still behaves.

### A release checklist

| Check | Where |
|---|---|
| Build number higher than any build ever uploaded | `pubspec.yaml` (21.16) |
| Correct flavor, API URL and Firebase project | `--flavor`, `--dart-define` (21.15) |
| Permission strings explain *why* (iOS `Info.plist`, Play declarations) | 21.7, 21.8 |
| Push works in foreground, background and terminated states | 21.5 |
| Tests and `flutter analyze` pass in CI | 21.13, 21.21 |
| Debug symbols uploaded for Crashlytics | 21.6, 21.22 |
| Upload keystore and passwords backed up outside the laptop | 21.17 |
| Store listing, privacy policy and data safety form up to date | 21.19, 21.20 |
| Staged rollout started, not 100% on day one | 21.19 |

> **Real-world example:** The same pipeline works for **NOX**, with one extra step. Before each NOX release, someone runs the prod build on a low-end phone for a full working day with background tracking on, then checks battery use in the phone's settings and the gaps in the GPS track on the dashboard. A tracking app can pass every automated test and still fail in the field because a phone maker's battery saver killed the foreground service.

> **In one line:** A mobile feature is finished only when it is tested in every app state, versioned, signed, built for the right flavor, rolled out in stages and watched in Crashlytics.

## Flutter release cheat sheet

| Goal | Command or code |
|---|---|
| Connect Firebase | `flutterfire configure` |
| Add a Firebase plugin | `flutter pub add firebase_messaging` then `flutterfire configure` |
| Initialise Firebase | `await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);` |
| Get the FCM token | `await FirebaseMessaging.instance.getToken()` |
| Push opened app from terminated | `FirebaseMessaging.instance.getInitialMessage()` |
| Push tapped from background | `FirebaseMessaging.onMessageOpenedApp.listen(...)` |
| Push while app is open | `FirebaseMessaging.onMessage.listen(...)` |
| Ask a permission | `await Permission.location.request()` |
| Current position | `await Geolocator.getCurrentPosition()` |
| Distance in metres | `Geolocator.distanceBetween(lat1, lng1, lat2, lng2)` |
| Pick a photo | `ImagePicker().pickImage(source: ImageSource.camera, imageQuality: 80)` |
| Run all tests | `flutter test` |
| Update golden files | `flutter test --update-goldens` |
| Integration tests | `flutter test integration_test` |
| Generate launcher icons | `dart run flutter_launcher_icons` |
| Generate splash screen | `dart run flutter_native_splash:create` |
| Run a flavor | `flutter run --flavor dev --dart-define=API_URL=...` |
| Profile performance | `flutter run --profile` |
| Create an upload keystore | `keytool -genkey -v -keystore ~/upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload` |
| Build for Google Play | `flutter build appbundle --release` |
| Build APKs per CPU | `flutter build apk --release --split-per-abi` |
| Build for the App Store | `flutter build ipa --release` |
| Obfuscate | `--obfuscate --split-debug-info=build/symbols` |
| Size report | `flutter build appbundle --analyze-size` |

## Chapter summary

- **Firebase** is a set of Google backend services for apps. Use it beside your own NestJS + PostgreSQL backend for identity, push delivery, crash reports and analytics, and keep business data and rules in your own database.
- The **FlutterFire CLI** (`flutterfire configure`) registers your Android and iOS apps in a Firebase project and generates `firebase_options.dart`. Initialise with `Firebase.initializeApp` before `runApp`, and use one Firebase project per environment.
- **Firebase Authentication** signs users in with email, Google or phone. The app sends the Firebase **ID token** to NestJS, which verifies it with `firebase-admin` and maps the Firebase UID to a user row in PostgreSQL.
- **Cloud Firestore** stores documents in collections, supports real-time listeners and is protected by **security rules**. It suits simple real-time data; relational data with joins and transactions belongs in PostgreSQL.
- **Firebase Cloud Messaging** delivers pushes to an **FCM registration token**. Tokens change, so save them on the server and refresh them with `onTokenRefresh`. **Notification messages** are shown by the OS when the app is not in front; **data messages** are handled by your code.
- Handle pushes in all three app states: `onMessage` (foreground), `onMessageOpenedApp` (background tap), `getInitialMessage` (terminated launch), plus a top-level `onBackgroundMessage` handler.
- Send pushes from NestJS with `firebase-admin`, to tokens or **topics**, and delete tokens that FCM reports as unregistered.
- **Crashlytics** reports crashes with stack traces; **Analytics** counts events and screens. Upload debug symbols when you obfuscate.
- **Permissions** are declared in `AndroidManifest.xml` and `Info.plist`, then requested at runtime with `permission_handler` at the moment the user understands why. Handle "permanently denied" by sending users to settings.
- **geolocator** gives one position or a stream of positions. Background location (NOX) needs a foreground service on Android, the right iOS mode, strong store justification and care for battery.
- **google_maps_flutter** shows maps with markers, circles and polylines, controlled through a `GoogleMapController`. API keys must be restricted to your app.
- **image_picker** takes or chooses photos; compress them before uploading as multipart to NestJS. **flutter_local_notifications** shows and schedules notifications made by the app itself.
- **Platform channels** (`MethodChannel`, `EventChannel`) call Kotlin and Swift code when no plugin exists.
- Test at four levels: **unit**, **widget**, **golden** and **integration** tests, with `mocktail` for fakes.
- Generate **icons** and **splash screens** from `pubspec.yaml`. **Flavors** (`dev`, `staging`, `prod`) give separate IDs, names, API URLs and Firebase projects.
- `version: 1.2.0+5` is the version name (`1.2.0`, shown to users) plus the build number (`5`, must always increase).
- Android release builds are signed with an **upload key** in a keystore; Play App Signing holds the app signing key. Ship **AAB** files to Google Play. iOS needs certificates, provisioning profiles and `flutter build ipa`.
- Release through testing tracks and TestFlight, then a **staged rollout**. Automate analyse, test and build in **CI**.
- Measure performance in **profile mode** on a cheap real phone, and keep the app small with AABs, obfuscation, compressed assets and fewer dependencies.

## Key terms

| Term | Simple meaning |
|---|---|
| Firebase | Google's set of hosted backend services for mobile and web apps |
| FlutterFire CLI | The command-line tool that connects a Flutter app to a Firebase project |
| `firebase_options.dart` | Generated file holding the Firebase settings for each platform |
| ID token | A short-lived signed token proving which Firebase user is signed in |
| `firebase-admin` | Google's server SDK used in NestJS to verify tokens and send pushes |
| Firestore | Firebase's hosted document database with real-time listeners |
| Security rules | Firebase rules that decide who may read or write which data |
| FCM | Firebase Cloud Messaging, Google's service for delivering push notifications |
| Registration token | The address of one app install on one device for FCM |
| Notification message | A push the OS displays itself when the app is not in front |
| Data message | A push with only key-value data, handled by your Dart code |
| Topic | A named group of devices that can all receive one push |
| APNs | Apple Push Notification service, which FCM uses to reach iPhones |
| Notification channel | An Android category of notifications with its own importance and sound |
| Crashlytics | Firebase's crash reporting tool |
| Analytics | Firebase's tool for counting events, screens and users |
| Runtime permission | Access the user must grant while the app is running, such as camera or location |
| Foreground service | An Android service with a visible notification that keeps work running |
| Geolocator | Flutter plugin for reading GPS position and distance |
| Polyline | A line drawn on a map through a list of points |
| Method channel | A named bridge for calling native Kotlin or Swift code from Dart |
| Event channel | A bridge for receiving a stream of events from native code |
| Golden test | A test that compares a widget's rendered image with a saved reference image |
| Integration test | A test that runs the whole app on a real device or emulator |
| Flavor | A build variant with its own app ID, name and configuration |
| Build number | The integer after `+` in the version, which must increase on every upload |
| Keystore | A file holding the private key used to sign an Android app |
| Upload key | The key you sign with before uploading to Google Play |
| Play App Signing | Google's service that keeps your app signing key and signs the final APKs |
| AAB | Android App Bundle, the publishing format Google Play requires |
| Provisioning profile | An Apple file linking an app ID, certificate and devices for signing |
| TestFlight | Apple's service for distributing test builds to testers |
| Staged rollout | Releasing an update to a percentage of users first |
| Profile mode | A compiled build mode that still allows performance measurement in DevTools |
| Obfuscation | Replacing symbol names in the compiled app to make it harder to read |

## Exercises

1. Create a new Flutter app, a Firebase project called `practice-dev`, and run `flutterfire configure`. List every file that was created or changed and write one sentence on what each does.
2. Add email and password sign-up and sign-in with Firebase Auth. Show a friendly message for `wrong-password`, `user-not-found` and `email-already-in-use`, and switch screens using `authStateChanges()`.
3. Build a small "notes" screen backed by Firestore with a real-time listener. Write security rules so each user can read and write only their own notes, and test them in the Firebase console's rules playground.
4. Add Firebase Cloud Messaging. Print the token, send a notification message from the Firebase console, and record what happens in the foreground, background and terminated states.
5. Make foreground pushes visible by showing them with `flutter_local_notifications` on a custom Android notification channel called `urgent_requests`.
6. In a NestJS project, install `firebase-admin`, add an endpoint that saves a device token for the signed-in user, and a second endpoint that sends a data message with a `requestId`. Make the Flutter app open `/requests/<id>` when the push is tapped from the terminated state.
7. Write a permission flow for location: explain first, request, handle "denied" and "permanently denied" (with a button to open settings), and test each path on a real phone.
8. Show your current position on a `GoogleMap` with a marker and a 10 km circle. Add three fake pharmacy markers and print the distance to each with `Geolocator.distanceBetween`.
9. Let the user take a photo with `image_picker`, compress it to quality 70, and upload it as multipart to a NestJS endpoint that saves the file.
10. Write a method channel that returns the battery level from Kotlin (and Swift if you have a Mac). Handle the case where the platform does not support it.
11. Write one unit test, one widget test with a `mocktail` mock, one golden test and one integration test for any screen of your app. Run them all from the terminal.
12. Add `dev` and `prod` flavors with different app names and application IDs. Install both on one phone at the same time.
13. Create an upload keystore, configure signing in Gradle without committing any secret, build an AAB with obfuscation, and run `--analyze-size`. Write down the three largest contributors to the size and one way to shrink each.
14. Write a GitHub Actions workflow that runs `flutter analyze` and `flutter test` on every pull request and builds a signed AAB when you push a tag starting with `v`.

## Interview questions

> **Interview:** When would you use Firebase, and when your own NestJS + PostgreSQL backend?

I use Firebase for the services that are hard and boring to build well: authentication, push delivery through FCM, crash reporting and analytics. I keep business data and business rules in my own NestJS + PostgreSQL backend, because relational data needs joins, constraints, transactions and complex queries, and I want control over cost and data location. In BloodBridge, for example, Firebase Auth identifies the donor and FCM delivers the alert, but PostgreSQL decides which donors are within 10 km and past the 90-day cooldown. Firestore is a good choice for small real-time features or prototypes without a backend team.

> **Interview:** What is the difference between FCM notification messages and data messages?

A notification message has a `notification` block with a title and body. When the app is in the background or terminated, the operating system displays it itself, without running your code; when the app is in the foreground, it arrives in `onMessage` and you decide whether to show it. A data message has only a `data` map of string key-value pairs and is always delivered to your code, which then decides what to do, for example update local data or show a local notification. In practice you often combine them: a notification block for display and a data block with an ID for navigation.

> **Interview:** How do you handle a push notification tap in the foreground, background and terminated states?

In the foreground, `FirebaseMessaging.onMessage` fires and the OS does not show anything, so I show a local notification or an in-app banner. In the background, the OS shows the notification and a tap fires `onMessageOpenedApp`. When the app was terminated, the tap launches the app and `getInitialMessage()` returns the message once at start-up. In both tap cases I read an ID from the data payload and navigate. Separately, a top-level function registered with `onBackgroundMessage` runs for data messages while the app is not in front.

> **Interview:** How would you verify a Firebase-authenticated user in a NestJS API?

The Flutter app gets the ID token with `user.getIdToken()` and sends it as `Authorization: Bearer <token>`. A NestJS guard extracts the token and calls `admin.auth().verifyIdToken(token)` from `firebase-admin`, which checks the signature, expiry, audience and issuer. If it passes, the guard loads or creates the user in PostgreSQL by the Firebase UID and attaches it to the request, so controllers never trust a user ID sent in the body.

> **Interview:** What is the difference between the upload key and the app signing key on Android, and why does it matter?

With Play App Signing, Google holds the app signing key, which signs the APKs users actually install, and the developer keeps an upload key used only to prove that uploads come from them. If the upload key is lost or leaked, the developer can ask Google to reset it, and the app's identity is safe. Without Play App Signing, losing the only signing key means you can never publish an update to that app again. Either way, the keystore and passwords must be kept out of Git and backed up securely.

> **Interview:** What does `version: 1.2.0+5` mean in `pubspec.yaml`?

`1.2.0` is the version name that users see in the store, usually following semantic versioning: major, minor, patch. `5` is the build number, which becomes `versionCode` on Android and `CFBundleVersion` on iOS. The stores use the build number to tell builds apart, so it must increase with every upload, even if the version name stays the same.

> **Interview:** What are the main considerations for background location in an app like NOX?

On Android, continuous tracking needs a foreground service with a visible notification, the background location permission requested separately after "while in use", and a Google Play declaration with a video explaining the feature. On iOS, it needs the "always" permission, the location background mode and clear usage strings, and Apple reviews it closely. Battery is the other concern, so I use distance filters, sensible accuracy, batched uploads and stop the stream when tracking is not needed. I also test on real low-end phones, because some manufacturers kill background work aggressively.

> **Interview:** What is a platform channel and when would you use one?

A platform channel is a named message bridge between Dart and native code. A `MethodChannel` lets Dart call a native Kotlin or Swift method and await a result, and an `EventChannel` streams events from native code to Dart. Arguments and results are encoded with a standard codec, so they must be simple types like strings, numbers, lists and maps. I use one when no plugin covers the native API I need, such as a device-specific function in NOX, and I check pub.dev for a maintained plugin first.

> **Interview:** How do you test a Flutter app, and what is a golden test?

I use unit tests for pure Dart logic such as eligibility rules, widget tests to build one widget with mocked dependencies and check what it shows and how it reacts to taps, and integration tests with `integration_test` to run the real app on a device for key journeys. A golden test renders a widget to an image and compares it with a saved reference image, so any unintended visual change fails the test. Goldens should be generated and checked on the same platform, usually in CI, because font rendering differs between operating systems.

> **Interview:** How would you investigate a slow, janky Flutter screen?

First I reproduce it in profile mode on a real low-end device, never in debug mode. In DevTools I look at the performance view to see whether frames are slow on the UI thread or the raster thread, and use the rebuild tracking to find widgets rebuilding too often. Typical fixes are `ListView.builder` for long lists, `const` widgets, narrower state so less of the tree rebuilds, moving heavy parsing to an isolate, and resizing images with `cacheWidth`. After each fix I measure again to confirm the improvement.
