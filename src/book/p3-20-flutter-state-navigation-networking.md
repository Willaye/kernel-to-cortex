# Chapter 20: Flutter State, Navigation and Networking

In Chapter 19 you learned to build screens: widgets, layout, themes, forms and a little local state with `setState`. A real app is more than a set of screens. BloodBridge must remember who is logged in, fetch donors from a NestJS API, show a spinner while it waits, show a friendly message when the network drops, open the right screen when a user taps a link in an SMS, keep the access token safe, refresh it when it expires, and update the list the moment a new blood request arrives over Socket.IO. None of that lives inside a single widget.

Three questions decide whether a Flutter app stays pleasant to work on after month three: **where does the data live** (state management), **how does the user move between screens** (navigation), and **how does the app talk to the outside world** (networking and storage). Get these right and adding a feature means adding a few files in a predictable place. Get them wrong and every change breaks two other screens.

This chapter answers all three with the tools most professional Flutter teams use today: **Riverpod** for state, **GoRouter** for navigation and **Dio** for HTTP, plus `freezed` models, local storage, `socket_io_client` and a clean folder structure. We start with the question "what is state?" and finish by building the BloodBridge donor search feature end to end, from the API call to the screen, with tests.

**What you will learn in this chapter**

- What state is, the difference between ephemeral and app state, and why `setState` stops being enough
- The main state management options (setState, InheritedWidget, Provider, Riverpod, Bloc, GetX) and how to choose
- Riverpod in depth: `ProviderScope`, `Provider`, `NotifierProvider`, `FutureProvider`, `StreamProvider`, `AsyncNotifierProvider`, `ref.watch`/`read`/`listen`, `family`, `autoDispose`, code generation and testing
- Navigation with GoRouter: routes, nested routes, path and query parameters, `ShellRoute` and `StatefulShellRoute`, auth redirects and deep links
- Networking with Dio: `BaseOptions`, interceptors for tokens and refresh, logging, errors, cancellation, timeouts, uploads and download progress
- JSON models with `json_serializable` and `freezed`
- The repository pattern, offline caching and local storage choices
- Real-time updates with `socket_io_client`
- A clean architecture folder structure (presentation, application, domain, data)
- Environment configuration with `--dart-define` and flavors
- The full BloodBridge donor search feature, built step by step

> **Analogy:** Throughout this chapter, think of your app as a **hospital**. Widgets are the **wards** where patients (users) are seen. State is the **patient records**: if every ward kept its own paper copy, they would soon disagree. Riverpod is the **records office**: one place that holds each record, and tells every ward when a record changes. GoRouter is the **signposting and reception desk**: it decides which ward you go to, and sends you to registration first if you have no wristband (not logged in). Dio is the **ambulance service** that fetches things from outside, with rules for every trip (timeouts, paperwork, what to do on a breakdown). Local storage is the **filing cabinet** in the basement that survives a power cut.

## 20.1 What state is, and why it becomes a problem

**State** is any data that can change while the app is running and that affects what the user sees. The text inside a search field is state. The selected tab is state. The logged-in user, the list of donors returned by the API, whether a request is loading, the last error message: all state.

Flutter's core rule, from Chapter 19, is:

```text
UI = f(state)

  the screen you see  =  build()  applied to the current data
```

You never change the screen directly. You change the state, and Flutter calls `build` again to produce the new screen. State management is simply the answer to: **where is that data kept, who is allowed to change it, and how do the widgets that depend on it find out it changed?**

### Ephemeral state vs app state

The Flutter documentation splits state into two kinds.

| Kind | Meaning | Examples | Where to keep it |
|---|---|---|---|
| **Ephemeral** (local, UI) state | Belongs to one widget; nobody else cares | Is this password visible? Current page of a `PageView`, an animation's progress, a text field's controller | `StatefulWidget` + `setState` |
| **App** (shared) state | Needed by many widgets or must survive leaving a screen | Logged-in user, auth token, donor search results, cart, settings, unread alert count | A state management solution (Riverpod in this book) |

> **Difference:** **ephemeral state vs app state.** Ephemeral state lives and dies with one widget: when the widget is removed, losing that state is fine. App state is shared or long-lived: several screens read it, it must not reset when you navigate away, and it is often loaded from the network or disk. A good test: "If I deleted this widget, should the data disappear too?" If yes, it is ephemeral. If no, it is app state.

### Where `setState` breaks down

Here is a tiny BloodBridge example. The home screen shows the user's name in the app bar, and the profile screen, two levels deeper, lets her edit it.

```text
MaterialApp
└── HomeScreen          ← needs user.name (app bar)
    ├── DonorList
    │   └── DonorCard   ← needs user.bloodGroup (to highlight matches)
    └── ProfileTab
        └── EditProfile ← changes user.name
```

With only `setState`, the user must be stored in the **closest common ancestor**, `HomeScreen`, and then passed down through every constructor in between, along with a callback to change it.

```dart
// Without a state solution: "prop drilling" in Flutter.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  User _user = const User(name: 'Ayesha', bloodGroup: 'O+');

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Hi ${_user.name}')),
      body: ProfileTab(
        user: _user, // passed down...
        onUserChanged: (u) => setState(() => _user = u), // ...and a callback passed down
      ),
    );
  }
}
```

This works for one value and two levels. In a real app it causes four problems:

1. **Prop drilling.** Widgets in the middle receive data they do not use, only to pass it on.
2. **Too many rebuilds.** `setState` in `HomeScreen` rebuilds the whole subtree, including widgets that do not care.
3. **Lost state.** When the user navigates to another route, data kept in a screen's `State` object can be disposed.
4. **Logic mixed with UI.** Fetching, validating and caching end up inside widget classes, which are hard to test.

> **The problem it solved:** Flutter's first public releases (2017 to 2018) shipped only `setState` and a low-level tool called `InheritedWidget`. As apps grew, the community tried many patterns: scoped_model, Redux ports, BLoC (presented by Google engineers at DartConf in 2018), and then **Provider**, written by **Remi Rousselet**, which Google recommended in 2019. Provider made `InheritedWidget` easy, but it was still tied to the widget tree and `BuildContext`, so it could throw runtime "provider not found" errors and could not easily hold two providers of the same type. Rousselet then wrote **Riverpod** (an anagram of "Provider"), first released in 2020, which keeps state **outside** the widget tree, checks more at compile time, and handles async data, caching and disposal for you. Riverpod 3.0, released in September 2025, simplified the API further.

> **In one line:** State is data that changes over time; state management decides where it lives, who changes it and how the UI hears about it.

## 20.2 The state management options

You will meet all of these in job adverts, tutorials and old codebases. You do not need to master them all, but you must know what each one is and why a team might pick it.

### setState

Built in. Perfect for ephemeral state. Covered in Chapter 19.

### InheritedWidget

The low-level mechanism that `Theme.of(context)` and `MediaQuery.of(context)` use. An `InheritedWidget` sits high in the tree; any descendant can look it up in constant time and is **registered as a dependent**, so it rebuilds when the inherited widget changes.

```dart
// A minimal InheritedWidget that exposes the current user to descendants.
class UserScope extends InheritedWidget {
  const UserScope({super.key, required this.user, required super.child});

  final User user;

  // The conventional static "of" method.
  static User of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<UserScope>();
    assert(scope != null, 'No UserScope found above this widget');
    return scope!.user;
  }

  // Called when the widget is rebuilt with new data: should dependents rebuild?
  @override
  bool updateShouldNotify(UserScope oldWidget) => user != oldWidget.user;
}
```

It solves prop drilling but not changing the data: you still need a `StatefulWidget` above it to hold and update the user. Almost nobody writes these by hand for app state; libraries wrap them.

### Provider

A wrapper around `InheritedWidget` plus `ChangeNotifier`. You put a `ChangeNotifierProvider` above the tree and read it with `context.watch<T>()` or `context.read<T>()`. Still maintained and still found in many apps, but its own author recommends Riverpod for new projects.

### Riverpod

State lives in **providers**, which are global, immutable *declarations*. The actual values live in a `ProviderContainer` (inside `ProviderScope`). Widgets and other providers subscribe with a `ref`. No `BuildContext` needed to read state, async loading and errors are built in, and everything is easy to override in tests. This is the main tool in this chapter.

### Bloc (and Cubit)

From the `flutter_bloc` package (by Felix Angelov). Business logic lives in classes that receive **events** and emit **states** as a stream. A **Cubit** is the simpler version: you call methods and it emits states. Very explicit and traceable; popular in large teams and banks because every change is an event you can log. More boilerplate than Riverpod.

```dart
// A Cubit: call methods, emit new states.
class CounterCubit extends Cubit<int> {
  CounterCubit() : super(0); // initial state
  void increment() => emit(state + 1);
}
// In the UI: BlocBuilder<CounterCubit, int>(builder: (context, count) => Text('$count'))
```

### GetX

An all-in-one package (state, routing, dependency injection, snackbars) with very short syntax. Popular in tutorials because it is quick. Many experienced teams avoid it: it hides a lot of global "magic", mixes concerns, and makes testing and reasoning about lifecycles harder.

### Comparison

| | setState | InheritedWidget | Provider | Riverpod | Bloc/Cubit | GetX |
|---|---|---|---|---|---|---|
| Built in | Yes | Yes | No | No | No | No |
| Best for | Local UI state | Library authors | Small/medium apps, legacy code | Most apps, any size | Large teams wanting strict event flow | Quick prototypes |
| Needs `BuildContext` to read | n/a | Yes | Yes | No (uses `ref`) | Yes (to find the bloc) | No |
| Async loading/error built in | No | No | No | Yes (`AsyncValue`) | You model it in states | Partly |
| Compile-time safety | n/a | Low | Medium | High | High | Low |
| Testability | Widget tests only | Medium | Good | Excellent (overrides) | Excellent (`bloc_test`) | Weak |
| Boilerplate | None | High | Low | Low (lower with codegen) | Medium to high | Very low |
| Also does DI | No | Partly | Yes | Yes | With `RepositoryProvider` | Yes |

> **Difference:** **Riverpod vs Bloc.** Both separate logic from UI and both test well. **Bloc** is event-driven: the UI sends `SearchDonorsRequested(bloodGroup)`, the bloc maps it to states, and every transition is explicit; you write more classes but get a clear audit trail. **Riverpod** is reactive and declarative: a provider describes how to compute a value from other providers, and the framework caches, refreshes and disposes it; you write less code and get async handling for free. Pick Bloc if your team already uses it or wants strict event logs. Pick Riverpod for most new apps, which is why this book uses it.

> **Difference:** **Provider vs Riverpod.** Provider stores state **in the widget tree**, so reading it needs a `BuildContext` below the provider, and a missing provider is a runtime error. Riverpod stores state **in a container outside the tree**; providers are global declarations, reading needs only a `ref`, and a typo is a compile error. Riverpod also supports several providers of the same type, combining providers, async values, families and auto-disposal, which Provider does not.

> **Real-world example:** In **NOX**, the live location of 200 devices, the selected device, the alert list and the socket connection status are all app state shared by the map screen, the device list and the alert badge. Keeping them in `setState` inside the map screen would reset everything when the operator opens a device's detail page. Riverpod keeps each piece in its own provider, so the map, list and badge each rebuild only when their own piece changes.

> **In one line:** Use `setState` for state that belongs to one widget, and Riverpod (or Bloc) for everything shared, long-lived or loaded from outside.

> **Looking ahead:** New state tools keep appearing in Flutter, including packages based on **signals**, a fine-grained reactive model that JavaScript frameworks such as Solid, Preact and Angular have adopted. At the same time Riverpod and Bloc have become more stable and widely taught. Expect the main ideas to converge: state held outside widgets, derived values computed automatically, and rebuilds limited to the widgets that read a value. Expect the names of the packages to matter less than those ideas. What to learn now: learn one tool deeply, and learn the concepts of dependency, derived state and disposal well enough to pick up the next one quickly.

## 20.3 Riverpod basics

### Installing

Riverpod has three packages. For a Flutter app you install `flutter_riverpod` (it includes the core `riverpod` package).

```bash
flutter create bloodbridge_app
cd bloodbridge_app
flutter pub add flutter_riverpod     # Riverpod for Flutter widgets
flutter pub add material_ui          # Material widgets (see the note below)
```

| Package | Use |
|---|---|
| `riverpod` | Pure Dart (no Flutter), for CLI tools or shared packages |
| `flutter_riverpod` | Riverpod plus Flutter widgets (`ProviderScope`, `ConsumerWidget`) |
| `hooks_riverpod` | Same, plus integration with `flutter_hooks` |

> **Note:** Since Flutter 3.47 (August 2026), the Material and Cupertino widgets are published as standalone packages, `material_ui` and `cupertino_ui`, and the in-SDK `package:flutter/material.dart` is frozen and scheduled for deprecation. Current packages such as `go_router` 18 already use `material_ui`. This chapter therefore imports `package:material_ui/material_ui.dart`. Every widget name is identical to the old import, so if your project still uses `package:flutter/material.dart`, the code works the same; run `dart fix --apply --code=migrate_design_widgets` after `flutter pub add material_ui` to migrate. Do not mix both imports in one file.

### Step 1: wrap the app in `ProviderScope`

`ProviderScope` creates the **container** that stores the value of every provider. It must sit at the very top of the app.

```dart
// lib/main.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  runApp(
    // Every provider's state is stored inside this scope.
    const ProviderScope(child: BloodBridgeApp()),
  );
}

class BloodBridgeApp extends StatelessWidget {
  const BloodBridgeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(home: HomeScreen());
  }
}
```

### Step 2: declare a provider

A **provider** is a recipe for a value. You declare it once, as a top-level `final` variable. Declaring it does not create the value; the value is created **lazily**, the first time something reads it.

```dart
// lib/providers.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';

// The simplest provider: computes a value that never changes on its own.
final appNameProvider = Provider<String>((ref) => 'BloodBridge');

// A provider can create objects other code needs, such as a service.
// This is how Riverpod does dependency injection.
final eligibilityServiceProvider = Provider<EligibilityService>((ref) {
  return EligibilityService(cooldownDays: 90);
});

class EligibilityService {
  EligibilityService({required this.cooldownDays});
  final int cooldownDays;

  bool canDonate(DateTime? lastDonation, DateTime now) {
    if (lastDonation == null) return true;
    return now.difference(lastDonation).inDays >= cooldownDays;
  }
}
```

> **Key idea:** A provider variable is **not** the state. It is an immutable key plus a recipe. The state lives in the `ProviderContainer`. That is why it is safe for providers to be global: two `ProviderScope`s (for example two tests) hold two separate copies of every value.

### Step 3: read it in a widget

Replace `StatelessWidget` with **`ConsumerWidget`**. Its `build` method receives a second parameter, `WidgetRef ref`.

```dart
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // watch: read the value AND rebuild this widget when it changes.
    final name = ref.watch(appNameProvider);
    return Scaffold(appBar: AppBar(title: Text(name)));
  }
}
```

There are three ways to get a `ref` in the UI:

| Widget type | When to use |
|---|---|
| `ConsumerWidget` | Replaces `StatelessWidget` |
| `ConsumerStatefulWidget` + `ConsumerState` | Replaces `StatefulWidget`; `ref` is a property available in `initState`, `build` and callbacks |
| `Consumer(builder: (context, ref, child) {...})` | Inside a normal widget, to rebuild only a small part of the tree |

```dart
// ConsumerStatefulWidget: for widgets that also need controllers or initState.
class DonorSearchScreen extends ConsumerStatefulWidget {
  const DonorSearchScreen({super.key});
  @override
  ConsumerState<DonorSearchScreen> createState() => _DonorSearchScreenState();
}

class _DonorSearchScreenState extends ConsumerState<DonorSearchScreen> {
  final _controller = TextEditingController(); // ephemeral state stays local

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final appName = ref.watch(appNameProvider); // `ref` is a field here
    return Scaffold(
      appBar: AppBar(title: Text(appName)),
      body: TextField(controller: _controller),
    );
  }
}
```

### `ref.watch`, `ref.read` and `ref.listen`

These three methods are the heart of Riverpod. Learn exactly when to use each.

| Method | What it does | Use it in | Typical use |
|---|---|---|---|
| `ref.watch(p)` | Returns the value and **subscribes**: rebuilds the widget (or recomputes the provider) when it changes | `build` methods, provider bodies | Showing data |
| `ref.read(p)` | Returns the current value **once**, no subscription | Callbacks: `onPressed`, `onSubmitted` | Calling a method on a notifier |
| `ref.listen(p, (prev, next) {...})` | Runs a callback when the value changes; does not rebuild | `build` (widgets) or provider bodies | Side effects: show a SnackBar, navigate, log |

```dart
class LoginButton extends ConsumerWidget {
  const LoginButton({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // listen: react to a change with a side effect (no rebuild).
    ref.listen(authErrorProvider, (previous, next) {
      if (next != null) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(next)));
      }
    });

    return FilledButton(
      // read: inside a callback, we only need the value at the moment of the tap.
      onPressed: () => ref.read(authControllerProvider.notifier).login(),
      child: const Text('Log in'),
    );
  }
}
```

> **Difference:** **ref.watch vs ref.read.** `watch` creates a subscription: whenever the provider's value changes, the widget rebuilds. `read` takes a snapshot and forgets. Use `watch` in `build` so the UI is always up to date. Use `read` in event handlers, where you want the value "right now" and rebuilding makes no sense. Using `read` in `build` is a bug: the UI shows stale data and never updates.

> **Common mistake:** Calling `ref.watch` inside `onPressed` or another callback. The subscription is created at an unpredictable moment and may cause extra rebuilds or errors. Inside callbacks, always use `ref.read`. A simple rule: `watch` in `build`, `read` in callbacks, `listen` for side effects.

> **Difference:** **ref.watch vs ref.listen.** `watch` gives you a value to **draw**; the widget rebuilds. `listen` gives you a moment to **act**; nothing rebuilds. Navigating to another screen or showing a dialog inside `build` because of a watched value is wrong (it runs on every rebuild); put it in `ref.listen`, which fires once per change.

### Providers can depend on providers

A provider's body also receives a `ref`, so providers can watch other providers. When a dependency changes, the dependent provider is recomputed automatically.

```dart
final cooldownDaysProvider = Provider<int>((ref) => 90);

final eligibilityServiceProvider = Provider<EligibilityService>((ref) {
  // If cooldownDaysProvider ever changes (for example in a test override),
  // this service is rebuilt with the new value.
  final days = ref.watch(cooldownDaysProvider);
  return EligibilityService(cooldownDays: days);
});
```

This is a **dependency graph**. Riverpod tracks it for you, which is why it is also a dependency injection system (Chapter 5 introduced DI; NestJS does the same on the server in Chapter 23).

```text
cooldownDaysProvider
        │ watched by
        ▼
eligibilityServiceProvider
        │ watched by
        ▼
donorEligibleProvider  ──watched by──▶  DonorCard widget
```

> **In one line:** Declare providers globally, wrap the app in `ProviderScope`, and use `ref.watch` to show, `ref.read` to act and `ref.listen` to react.

## 20.4 State that changes: `Notifier` and `NotifierProvider`

A plain `Provider` computes a value but offers no way to change it from the UI. For state the user changes, Riverpod uses a **Notifier**: a class that holds a `state` value and exposes methods that replace it.

```dart
// lib/features/donor_search/application/search_filter_controller.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';

// 1. The state: an immutable value object.
class SearchFilter {
  const SearchFilter({this.bloodGroup = 'O+', this.radiusKm = 10, this.onlyEligible = true});

  final String bloodGroup;
  final int radiusKm;
  final bool onlyEligible;

  // Immutability: never modify; create a changed copy (Chapter 5).
  SearchFilter copyWith({String? bloodGroup, int? radiusKm, bool? onlyEligible}) {
    return SearchFilter(
      bloodGroup: bloodGroup ?? this.bloodGroup,
      radiusKm: radiusKm ?? this.radiusKm,
      onlyEligible: onlyEligible ?? this.onlyEligible,
    );
  }
}

// 2. The notifier: owns the state and the methods that change it.
class SearchFilterController extends Notifier<SearchFilter> {
  // build() returns the INITIAL state. It runs when the provider is first read.
  @override
  SearchFilter build() => const SearchFilter();

  void setBloodGroup(String group) => state = state.copyWith(bloodGroup: group);

  void setRadius(int km) {
    if (km < 1 || km > 50) return; // business rule lives here, not in the widget
    state = state.copyWith(radiusKm: km);
  }

  void toggleEligible() => state = state.copyWith(onlyEligible: !state.onlyEligible);
}

// 3. The provider: connects the notifier class to Riverpod.
final searchFilterProvider =
    NotifierProvider<SearchFilterController, SearchFilter>(SearchFilterController.new);
```

Using it in the UI:

```dart
class RadiusSlider extends ConsumerWidget {
  const RadiusSlider({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // Watch the STATE (a SearchFilter) to draw.
    final filter = ref.watch(searchFilterProvider);

    return Slider(
      value: filter.radiusKm.toDouble(),
      min: 1,
      max: 50,
      divisions: 49,
      label: '${filter.radiusKm} km',
      // Read the NOTIFIER (the controller object) to act.
      onChanged: (v) => ref.read(searchFilterProvider.notifier).setRadius(v.round()),
    );
  }
}
```

> **Difference:** **`ref.watch(provider)` vs `ref.read(provider.notifier)`.** `searchFilterProvider` gives you the **state** (`SearchFilter`). `searchFilterProvider.notifier` gives you the **notifier object** (`SearchFilterController`) so you can call its methods. You watch the state to draw, and read the notifier to change it.

### Why assignment, not mutation

Riverpod notifies listeners when you **assign** a new value to `state`. Since Riverpod 3, all providers compare the old and new value with `==` and skip the update if they are equal.

```dart
class AlertsController extends Notifier<List<String>> {
  @override
  List<String> build() => [];

  void addWrong(String alert) {
    state.add(alert); // BUG: same list object; nobody is notified
  }

  void addRight(String alert) {
    state = [...state, alert]; // new list: listeners rebuild
  }
}
```

> **Common mistake:** Mutating state in place (`state.add(x)`, `state.name = 'x'`) and wondering why the screen does not update. Riverpod only knows something changed when `state` is **assigned** a new object that is not `==` to the old one. Use immutable models with `copyWith` (or `freezed`, section 20.17) and spread operators for lists and maps.

> **Note:** You may see `StateProvider`, `StateNotifierProvider` and `ChangeNotifierProvider` in older tutorials. In Riverpod 3 they still exist but are **legacy**: they moved to `package:flutter_riverpod/legacy.dart`. Use `Notifier`/`NotifierProvider` for new code; it covers all their use cases.

> **In one line:** A `Notifier` owns a piece of state, `build()` creates the initial value, and its methods assign new immutable values to `state`.

> **From the past:** In 2015 **Dan Abramov** and **Andrew Clark** released **Redux**, a small JavaScript library that keeps all app state in one store and only changes it by replacing the old state with a new one. At the React Europe conference that summer, Abramov showed "time-travel debugging": because every old state still existed untouched, he could step backwards and forwards through an app's history and watch the screen change. That trick only works when state is never mutated in place. Redux spread quickly through the React world and later inspired ports to Flutter. The lesson for you: immutable state is not just tidiness. It makes changes easy to detect, compare, log and undo, which is exactly why Riverpod notifiers assign a new value to `state` instead of editing the old one.

## 20.5 Async state: `FutureProvider`, `StreamProvider` and `AsyncNotifier`

Most real state comes from somewhere slow: an API, a database, a socket. While you wait, the UI must show loading; if it fails, an error. Riverpod models this with **`AsyncValue<T>`**, a sealed type with exactly three cases.

```text
AsyncValue<T>
├── AsyncLoading<T>   still waiting (may still hold the previous value)
├── AsyncData<T>      success: has .value
└── AsyncError<T>     failure: has .error and .stackTrace
```

### FutureProvider

For a value loaded **once** by a `Future`, with no methods to change it.

```dart
// Loads the blood groups list from the API once, then caches it.
final bloodGroupsProvider = FutureProvider<List<String>>((ref) async {
  final api = ref.watch(donorApiProvider); // a Dio-based API client (section 20.13)
  return api.fetchBloodGroups();
});
```

In the widget, `ref.watch` returns `AsyncValue<List<String>>`. Use a Dart 3 `switch` to handle all three cases; the compiler forces you to cover them.

```dart
class BloodGroupPicker extends ConsumerWidget {
  const BloodGroupPicker({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final groups = ref.watch(bloodGroupsProvider);

    return switch (groups) {
      AsyncData(:final value) => Wrap(
          spacing: 8,
          children: [for (final g in value) ChoiceChip(label: Text(g), selected: false)],
        ),
      AsyncError(:final error) => Text('Could not load blood groups: $error'),
      _ => const CircularProgressIndicator(), // AsyncLoading
    };
  }
}
```

The older `.when` method still works and reads well too:

```dart
return groups.when(
  data: (value) => Text('${value.length} groups'),
  error: (error, stack) => Text('Error: $error'),
  loading: () => const CircularProgressIndicator(),
);
```

Useful `AsyncValue` members:

| Member | Meaning |
|---|---|
| `.value` | The data, or `null` while loading or on error (Riverpod 3 removed `valueOrNull`; `.value` now behaves like it) |
| `.requireValue` | The data, or throws if there is none |
| `.isLoading`, `.hasValue`, `.hasError` | Booleans for quick checks |
| `.error`, `.stackTrace` | The failure details |
| `.isRefreshing` | Loading again while still holding the old data (pull-to-refresh) |
| `AsyncValue.guard(() async {...})` | Runs a future and turns success or exception into `AsyncData`/`AsyncError` |

### StreamProvider

For values that arrive **over time**: Socket.IO events, Firestore snapshots, GPS positions, connectivity changes.

```dart
// Emits the device's online status whenever it changes.
final socketStatusProvider = StreamProvider<bool>((ref) {
  final socket = ref.watch(socketServiceProvider); // section 20.20
  return socket.connectionChanges; // Stream<bool>
});
```

The widget code is identical to `FutureProvider`: you get an `AsyncValue<bool>` that is loading until the first event arrives, then data for each new event.

> **Difference:** **FutureProvider vs StreamProvider.** A `FutureProvider` resolves **once** (load a profile). A `StreamProvider` can emit **many** values over its life (live alerts, location). Both expose `AsyncValue`, so the UI code looks the same. Riverpod 3 pauses a `StreamProvider`'s subscription when nothing is listening and, like all providers, skips events that are `==` to the previous one.

### AsyncNotifier: async state with methods

`FutureProvider` cannot be changed from the UI. When you need to **load** data asynchronously **and** offer actions (refresh, add, delete, load next page), use an **`AsyncNotifier`**. Its `build` method returns a `Future`.

```dart
class MyDonationsController extends AsyncNotifier<List<Donation>> {
  // Initial load. While this future runs, state is AsyncLoading.
  @override
  Future<List<Donation>> build() async {
    final repo = ref.watch(donationRepositoryProvider);
    return repo.fetchMine();
  }

  Future<void> addDonation(Donation d) async {
    final repo = ref.read(donationRepositoryProvider);
    state = const AsyncLoading(); // show loading
    // guard: runs the future; success becomes AsyncData, an exception AsyncError.
    state = await AsyncValue.guard(() async {
      await repo.create(d);
      return repo.fetchMine();
    });
  }

  Future<void> refresh() async {
    ref.invalidateSelf(); // throw away the current value and run build() again
    await future;          // wait for the new value
  }
}

final myDonationsProvider =
    AsyncNotifierProvider<MyDonationsController, List<Donation>>(MyDonationsController.new);
```

> **Tip:** When a provider reloads (through `invalidate`, `refresh` or a changed dependency), Riverpod keeps the previous data inside the loading state. So `asyncValue.value` still returns the old list while `isLoading` is true. Show the old list with a thin progress bar on top instead of replacing everything with a spinner; the screen feels much faster.

### `StreamNotifier`

The same idea for streams: `StreamNotifierProvider` with a `build` that returns a `Stream<T>`, plus methods. Useful for a NOX "live device" provider that listens to a socket stream and also exposes `lock()` and `unlock()` commands.

### Which provider do I choose?

```text
Is the value async (API, DB, socket)?
├── No
│   ├── Never changes by itself / computed ...... Provider
│   └── User or code changes it with methods .... NotifierProvider
└── Yes
    ├── Single Future, no methods ............... FutureProvider
    ├── Future + methods (refresh, paginate) .... AsyncNotifierProvider
    ├── Stream, no methods ...................... StreamProvider
    └── Stream + methods ........................ StreamNotifierProvider
```

> **Common mistake:** Using a `FutureProvider` and then trying to "set" its value from a button, or storing a loading boolean and an error string in a separate `Notifier` next to it. As soon as you need an action, convert it to an `AsyncNotifier`; it already has loading, data and error in one `state`.

> **Real-world example:** **ScamShield AI** sends a message to the FastAPI backend, which calls the OpenAI API and returns a verdict. The check screen uses an `AsyncNotifier<Verdict?>`: `build()` returns `null` (nothing checked yet), and `check(String text)` sets `AsyncLoading`, calls the API through `AsyncValue.guard`, and ends in `AsyncData(verdict)` or `AsyncError`. The UI is a single `switch` over the state: spinner, red/green verdict card, or a retry message.

> **In one line:** `AsyncValue` gives every async provider the same three states, and `AsyncNotifier` adds methods so the UI can trigger reloads and changes.

## 20.6 family, autoDispose, caching and lifecycles

### `.family`: one provider, many parameters

Often a value depends on an input: a donor **by id**, a blood request **by id**, search results **for a filter**. A **family** creates a separate provider instance (with its own cached state) for each distinct argument.

```dart
// One FutureProvider per donor id.
final donorByIdProvider = FutureProvider.family<Donor, String>((ref, id) async {
  final repo = ref.watch(donorRepositoryProvider);
  return repo.getById(id);
});

// Usage: the argument is passed with call syntax.
final donor = ref.watch(donorByIdProvider('d_123'));
```

For a notifier family, Riverpod 3 passes the argument to the notifier's **constructor**:

```dart
final requestDetailProvider =
    AsyncNotifierProvider.family<RequestDetailController, BloodRequest, String>(
  RequestDetailController.new,
);

class RequestDetailController extends AsyncNotifier<BloodRequest> {
  RequestDetailController(this.requestId); // the family argument
  final String requestId;

  @override
  Future<BloodRequest> build() => ref.watch(requestRepositoryProvider).getById(requestId);

  Future<void> markFulfilled() async {
    await ref.read(requestRepositoryProvider).fulfil(requestId);
    ref.invalidateSelf();
  }
}
```

> **Common mistake:** Using a family argument that has no proper equality, such as a plain class without `==`/`hashCode` or a new `List` each time. Riverpod uses `==` to find the instance, so `ref.watch(searchProvider(SearchFilter(...)))` with a class lacking `==` creates a **new provider on every rebuild** and triggers an endless network loop. Use primitives (`String`, `int`), Dart **records** like `(bloodGroup: 'O+', radiusKm: 10)`, or `freezed` classes, which all implement `==`.

> **Note:** If you are reading Riverpod 2 code, you will see `FamilyNotifier` and `build(String arg)`. Riverpod 3 removed those classes: extend the normal `Notifier`/`AsyncNotifier` and take the argument in the constructor, as above.

### `autoDispose`: free memory when nobody listens

By default, a manually declared provider keeps its value for the life of the app once created. That is right for the logged-in user, wrong for "the donor detail page I opened once 20 minutes ago". Add **`.autoDispose`** to destroy the state when the last listener goes away (for example, when the user leaves the screen).

```dart
final donorByIdProvider =
    FutureProvider.autoDispose.family<Donor, String>((ref, id) async {
  final repo = ref.watch(donorRepositoryProvider);

  // Cancel the HTTP request if the user leaves before it finishes (section 20.15).
  final cancelToken = CancelToken();
  ref.onDispose(cancelToken.cancel);

  return repo.getById(id, cancelToken: cancelToken);
});
```

You can keep an auto-dispose provider alive deliberately with `ref.keepAlive()`, which returns a link you can close later. A common pattern is "cache for 5 minutes after the last listener leaves":

```dart
final bloodGroupsProvider = FutureProvider.autoDispose<List<String>>((ref) async {
  final link = ref.keepAlive(); // do not dispose yet
  Timer? timer;
  ref.onCancel(() => timer = Timer(const Duration(minutes: 5), link.close)); // last listener left
  ref.onResume(() => timer?.cancel()); // someone listens again
  ref.onDispose(() => timer?.cancel());
  return ref.watch(donorApiProvider).fetchBloodGroups();
});
```

(`Timer` comes from `dart:async`.)

### Lifecycle hooks on `ref`

| Hook | Runs when |
|---|---|
| `ref.onDispose(cb)` | The state is destroyed (auto-dispose, invalidation, or a dependency changed and the provider rebuilds) |
| `ref.onCancel(cb)` | The last listener stopped listening |
| `ref.onResume(cb)` | A listener came back after `onCancel` |
| `ref.onAddListener` / `ref.onRemoveListener` | Any listener is added or removed |
| `ref.mounted` | `true` while this provider instance is still alive (check after an `await`) |

> **Warning:** In Riverpod 3, using a `ref` after its provider was disposed **throws** an `UnmountedRefException`. This often happens after an `await`: the user left the screen while the request was running. Check `if (!ref.mounted) return;` after awaits before touching `ref` or `state` again.

### Refreshing and invalidating

```dart
ref.invalidate(donorByIdProvider('d_123')); // mark stale; recomputed when next read
ref.invalidate(donorByIdProvider);          // invalidate EVERY instance of the family
final fresh = ref.refresh(bloodGroupsProvider); // invalidate AND read immediately
```

Pull-to-refresh becomes one line:

```dart
RefreshIndicator(
  // .future gives a Future that completes when the new value is ready.
  onRefresh: () => ref.refresh(myDonationsProvider.future),
  child: const DonationList(),
)
```

> **Difference:** **invalidate vs refresh.** `ref.invalidate(p)` only marks the provider as out of date; it is rebuilt lazily the next time someone reads it (immediately, if a widget is watching). `ref.refresh(p)` invalidates and then reads straight away, returning the new value (or its future). Use `invalidate` after a mutation ("the list changed"), `refresh` when you need the new value right now, as in `RefreshIndicator`.

### `select`: rebuild only when part of the state changes

```dart
// Rebuilds only when radiusKm changes, not when bloodGroup or onlyEligible change.
final radius = ref.watch(searchFilterProvider.select((f) => f.radiusKm));
```

### Automatic retry and paused providers

Two Riverpod 3 behaviours surprise people:

- **Automatic retry.** A provider that throws is retried with an increasing delay. Good for flaky mobile networks, confusing for a 401 error that will never succeed. Turn it off globally with `ProviderScope(retry: (retryCount, error) => null, child: ...)`, or per provider with the `retry:` parameter. A selective rule is better:

```dart
// Retry only network failures, at most 3 times, with backoff.
Duration? networkOnlyRetry(int retryCount, Object error) {
  if (retryCount >= 3) return null;              // give up
  if (error is! NetworkFailure) return null;     // do not retry 401/404/validation errors
  return Duration(milliseconds: 200 * (1 << retryCount)); // 200, 400, 800 ms
}

void main() => runApp(ProviderScope(retry: networkOnlyRetry, child: const BloodBridgeApp()));
```

- **Pausing.** Listeners inside widgets that are not visible (for example a route under the current one) are paused, so off-screen providers stop doing work.

> **Real-world example:** In **BloodBridge**, the request detail screen uses `requestDetailProvider` as an `autoDispose` family keyed by request id. Opening ten requests creates ten cached instances; leaving each screen disposes it and cancels its HTTP call. When a donor taps "I can donate", the notifier posts to `POST /requests/:id/responses` and calls `ref.invalidate(nearbyRequestsProvider)` so the feed reloads with the updated count.

> **In one line:** `family` gives each argument its own state, `autoDispose` frees it when unused, and `invalidate`/`refresh` reload it on demand.

> **Looking ahead:** Riverpod 3 added an experimental way to save provider state to local storage and restore it when the app starts again. Today most apps write that caching code by hand in repositories. Expect state libraries to take on more of this work, so offline-first behaviour becomes an option you switch on per provider. Expect the experimental API to change before it settles. What to learn now: understand `family`, `autoDispose` and invalidation well, because persistence builds on the same rules about when state is created, kept and thrown away.

## 20.7 Code generation with `riverpod_generator`

Writing `NotifierProvider<SearchFilterController, SearchFilter>(SearchFilterController.new)` by hand gets repetitive, and choosing between a dozen provider classes is a decision you can hand to a tool. **`riverpod_generator`** lets you write a normal function or class with an `@riverpod` annotation and generates the provider for you. The Riverpod documentation uses code generation in most examples, so you should be able to read both styles.

### Setup

```bash
flutter pub add flutter_riverpod riverpod_annotation
flutter pub add --dev build_runner riverpod_generator
```

The relevant part of `pubspec.yaml` then looks like this (version numbers will be whatever is current when you run the commands; these were current in November 2026):

```yaml
dependencies:
  flutter:
    sdk: flutter
  flutter_riverpod: ^3.5.0       # runtime: ProviderScope, ConsumerWidget, Ref...
  riverpod_annotation: ^4.0.8    # the @riverpod annotation (pure annotations, tiny)

dev_dependencies:
  build_runner: ^2.17.1          # runs code generators
  riverpod_generator: ^4.0.10    # writes the *.g.dart files
```

`riverpod_lint` adds Riverpod-specific warnings (missing `ProviderScope`, bad family parameters, `ref` used in `dispose`). It now runs as an **analyzer plugin**, so it is enabled in `analysis_options.yaml` rather than in `pubspec.yaml`:

```yaml
# analysis_options.yaml
include: package:flutter_lints/flutter.yaml

plugins:
  riverpod_lint: ^3.2.0     # warnings appear in the IDE and in `dart analyze`
```

> **Tip:** Never type these version numbers by hand. `flutter pub add` picks compatible versions for you. If `pub get` reports a version conflict between `riverpod_generator`, `freezed` and `json_serializable`, run `flutter pub upgrade --major-versions` and check each package's changelog.

### Functional providers

```dart
// lib/features/donor_search/data/donor_providers.dart
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'donor_providers.g.dart'; // the generated file lives next to this one

// Generates `donorRepositoryProvider`. Generated providers are autoDispose by default.
@riverpod
DonorRepository donorRepository(Ref ref) {
  return DonorRepository(ref.watch(dioProvider));
}

// keepAlive: true = never auto-dispose (like a manual provider without .autoDispose).
@Riverpod(keepAlive: true)
AppConfig appConfig(Ref ref) => AppConfig.fromEnvironment();

// Returning a Future makes it a FutureProvider. Extra parameters make it a family.
// Usage: ref.watch(donorByIdProvider('d_123'))
@riverpod
Future<Donor> donorById(Ref ref, String id) {
  return ref.watch(donorRepositoryProvider).getById(id);
}
```

### Class-based providers (notifiers)

```dart
@riverpod
class SearchFilterController extends _$SearchFilterController {
  @override
  SearchFilter build() => const SearchFilter();

  void setRadius(int km) => state = state.copyWith(radiusKm: km);
}
// Generated: searchFilterControllerProvider
```

If `build` returns a `Future`, the generator creates an `AsyncNotifierProvider`; a `Stream`, a `StreamNotifierProvider`. Parameters on `build` make it a family:

```dart
@riverpod
class DonorSearchController extends _$DonorSearchController {
  // With code generation, family arguments stay on build(); they are also available
  // as generated fields (here: `filter`) inside other methods.
  @override
  Future<List<Donor>> build(SearchFilter filter) {
    return ref.watch(donorRepositoryProvider).search(filter);
  }
}
// Usage: ref.watch(donorSearchControllerProvider(filter))
```

> **Difference:** **manual providers vs generated providers.** Manual providers (`final p = NotifierProvider...`) need no build step and make every type explicit, which is good for learning. Generated providers (`@riverpod`) choose the right provider type from your return type, name it for you, make families easy, default to `autoDispose`, and support generic providers. The cost is a build step and `.g.dart` files. Teams usually pick one style per project and stick to it.

### Running the generator

```bash
dart run build_runner build -d   # generate once (-d = --delete-conflicting-outputs)
dart run build_runner watch -d   # keep running; regenerate on every save
```

| Naming rule | You write | Generated provider |
|---|---|---|
| Function | `donorRepository(Ref ref)` | `donorRepositoryProvider` |
| Class | `class SearchFilterController` | `searchFilterControllerProvider` |
| Family | `donorById(Ref ref, String id)` | `donorByIdProvider(id)` |

> **Common mistake:** Forgetting the `part 'file_name.g.dart';` line, or naming it differently from the file. The generator writes `donor_providers.g.dart` only for a file called `donor_providers.dart` that declares that `part`. Errors such as "Undefined name 'donorRepositoryProvider'" or "Classes can only extend other classes" (for `_$SearchFilterController`) almost always mean the generator has not run or the `part` line is wrong.

> **Tip:** Commit the generated `.g.dart` and `.freezed.dart` files, or regenerate them in CI; pick one rule for the team. Committing them makes builds simpler and code reviews show what changed. Add `**/*.g.dart` and `**/*.freezed.dart` to the analyzer's `exclude` list in `analysis_options.yaml` if their warnings bother you.

> **In one line:** `@riverpod` turns a plain function or class into the correct provider, and `build_runner` writes the boilerplate into `.g.dart` files.

## 20.8 Testing providers

Riverpod's design makes testing easy: because state lives in a container, a test creates its **own** container, overrides the providers that touch the outside world, and checks the results. No device, no network.

### Unit tests with `ProviderContainer.test`

```dart
// test/features/donor_search/search_filter_controller_test.dart
import 'package:bloodbridge_app/features/donor_search/application/search_filter_controller.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('radius is clamped to 1..50 km', () {
    // ProviderContainer.test creates a container and disposes it after the test.
    final container = ProviderContainer.test();

    final controller = container.read(searchFilterProvider.notifier);
    controller.setRadius(25);
    expect(container.read(searchFilterProvider).radiusKm, 25);

    controller.setRadius(500); // invalid: ignored
    expect(container.read(searchFilterProvider).radiusKm, 25);
  });
}
```

### Overriding a dependency with a fake

The real `DonorRepository` calls the API. In tests, replace it with a fake.

```dart
// A hand-written fake: simplest and clearest.
class FakeDonorRepository implements DonorRepository {
  FakeDonorRepository(this.donors);
  final List<Donor> donors;
  int searchCalls = 0;

  @override
  Future<List<Donor>> search(SearchFilter filter, {CancelToken? cancelToken}) async {
    searchCalls++;
    return donors.where((d) => d.bloodGroup == filter.bloodGroup).toList();
  }

  @override
  Future<Donor> getById(String id, {CancelToken? cancelToken}) async =>
      donors.firstWhere((d) => d.id == id);
}

void main() {
  test('search returns only matching blood group', () async {
    final container = ProviderContainer.test(
      overrides: [
        // Every provider that reads donorRepositoryProvider now gets the fake.
        donorRepositoryProvider.overrideWithValue(
          FakeDonorRepository([
            Donor(id: '1', name: 'Ali', bloodGroup: 'O+', distanceKm: 2.1),
            Donor(id: '2', name: 'Sara', bloodGroup: 'A-', distanceKm: 4.0),
          ]),
        ),
      ],
    );

    // .future waits for the AsyncNotifier's build() to finish.
    final result = await container.read(
      donorSearchControllerProvider(const SearchFilter(bloodGroup: 'O+')).future,
    );

    expect(result.map((d) => d.name), ['Ali']);
  });
}
```

Override methods you will use:

| Override | Use |
|---|---|
| `provider.overrideWithValue(value)` | Replace a `Provider` (or a `FutureProvider`/`StreamProvider`) with a fixed value |
| `provider.overrideWith((ref) => ...)` | Replace the provider's body with your own function |
| `notifierProvider.overrideWith(FakeNotifier.new)` | Replace a notifier class with a subclass |
| `notifierProvider.overrideWithBuild((ref, notifier) => ...)` | Replace only `build()` (the initial state) and keep the real methods |

> **Tip:** Override the **lowest** layer you can: the repository, the Dio client or the storage, not the notifier under test. Then the test exercises your real logic. The Riverpod docs also discourage mocking notifiers for this reason.

> **Warning:** Do not use `container.read` on an `autoDispose` provider and then `await` something: with no listener, the provider may be disposed in the middle of the test. Use `final sub = container.listen(provider, (_, _) {});` and `sub.read()` to keep it alive while you check it.

### Recording every state change

```dart
test('addDonation goes loading -> data', () async {
  final container = ProviderContainer.test(
    overrides: [donationRepositoryProvider.overrideWithValue(FakeDonationRepository())],
  );

  final states = <AsyncValue<List<Donation>>>[];
  container.listen(myDonationsProvider, (_, next) => states.add(next), fireImmediately: true);

  await container.read(myDonationsProvider.future); // initial load
  await container.read(myDonationsProvider.notifier).addDonation(Donation.sample());

  expect(states.first, isA<AsyncLoading<List<Donation>>>());
  expect(states.last, isA<AsyncData<List<Donation>>>());
});
```

### Widget tests

Wrap the widget in a `ProviderScope` with the same overrides.

```dart
testWidgets('shows donors from the repository', (tester) async {
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        donorRepositoryProvider.overrideWithValue(
          FakeDonorRepository([Donor(id: '1', name: 'Ali', bloodGroup: 'O+', distanceKm: 2.1)]),
        ),
      ],
      child: const MaterialApp(home: DonorSearchScreen()),
    ),
  );

  expect(find.byType(CircularProgressIndicator), findsOneWidget); // loading first
  await tester.pumpAndSettle();                                   // let the future finish
  expect(find.text('Ali'), findsOneWidget);

  // Need the container inside a widget test? Riverpod 3 adds tester.container().
  final container = tester.container();
  expect(container.read(searchFilterProvider).bloodGroup, 'O+');
});
```

Run tests with:

```bash
flutter test                                   # all tests
flutter test test/features/donor_search        # one folder
flutter test --coverage                        # writes coverage/lcov.info
```

> **Difference:** **unit test vs widget test with Riverpod.** A unit test uses `ProviderContainer.test()` and checks provider values directly; it is fast and needs no widgets. A widget test pumps real widgets under a `ProviderScope` and checks what appears on screen. Test business logic in unit tests and use a few widget tests for loading, error and data rendering.

> **In one line:** Give each test its own container, override the outside world (repositories, Dio, storage), and assert on provider values or on the screen.

## 20.9 Navigation: from `Navigator` to GoRouter

**Navigation** (or **routing**) is how the user moves between screens, and how the app decides which screen matches a given **location** such as `/requests/42`.

### Navigator 1.0: imperative push and pop

Flutter's original API treats screens as a **stack** of routes. You push a new screen on top and pop it to go back.

```dart
// Push a new screen; await the value it returns when popped.
final confirmed = await Navigator.of(context).push<bool>(
  MaterialPageRoute(builder: (_) => const ConfirmDonationScreen()),
);

// Inside ConfirmDonationScreen: go back and return a result.
Navigator.of(context).pop(true);
```

```text
 push(B)          push(C)          pop()
┌─────┐          ┌─────┐          ┌─────┐
│     │          │  C  │ ← top    │     │
│  B  │ ← top    │  B  │          │  B  │ ← top
│  A  │          │  A  │          │  A  │
└─────┘          └─────┘          └─────┘
```

This is simple and still fine for dialogs and small flows. It struggles with three things every production app needs: **deep links** (open `/requests/42` straight from a notification), **the web** (the browser URL bar and back button must match the screen), and **auth guards** (redirect to login whenever the user is logged out, from anywhere).

> **The problem it solved:** In 2020 Flutter added **Navigator 2.0** (the `Router` API): instead of pushing screens, you describe the whole stack as data, and Flutter syncs it with the platform (URL bar, Android back button, deep links). It was powerful but notoriously verbose: a simple app needed a `RouterDelegate`, a `RouteInformationParser` and dozens of lines. **GoRouter** was created by Chris Sells in 2021 to wrap Navigator 2.0 in a simple, URL-based API, and the Flutter team took over its maintenance as an official package (`flutter.dev` publisher). It is now the router used in most Flutter documentation.

> **Difference:** **imperative vs declarative navigation.** Imperative (Navigator 1.0) means you give commands: "push this screen, pop that one". Declarative (Navigator 2.0, GoRouter) means you describe **which URL maps to which stack of screens**, then just say "go to `/requests/42`" and the router builds the correct stack, including the parent screens underneath. Declarative routing is what makes deep links, web URLs and redirects reliable.

### Installing GoRouter

```bash
flutter pub add go_router
```

> **Note:** `go_router` 18 needs Flutter 3.44 or newer and uses the `material_ui` package internally, so use the `material_ui` import in your app as described in section 20.3.

## 20.10 GoRouter routes, parameters and navigation methods

### A first router

```dart
// lib/app/router.dart
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

final router = GoRouter(
  initialLocation: '/',          // the first location when the app starts
  debugLogDiagnostics: true,     // prints every navigation and redirect in debug mode
  routes: [
    GoRoute(
      path: '/',
      name: 'home',              // a name lets you navigate without hard-coding paths
      builder: (context, state) => const HomeScreen(),
      routes: [
        // Nested (child) route: full path is /requests/:id (no leading slash here).
        GoRoute(
          path: 'requests/:id',
          name: 'requestDetail',
          builder: (context, state) {
            final id = state.pathParameters['id']!; // path parameter, always a String
            return RequestDetailScreen(requestId: id);
          },
        ),
      ],
    ),
    GoRoute(
      path: '/search',
      name: 'search',
      builder: (context, state) {
        // Query parameters: /search?bloodGroup=O%2B&radius=10
        final group = state.uri.queryParameters['bloodGroup'] ?? 'O+';
        final radius = int.tryParse(state.uri.queryParameters['radius'] ?? '') ?? 10;
        return DonorSearchScreen(initialGroup: group, initialRadius: radius);
      },
    ),
  ],
  // Shown for unknown locations such as /does-not-exist.
  errorBuilder: (context, state) => NotFoundScreen(message: state.error?.toString()),
);
```

Connect it to the app with `MaterialApp.router`:

```dart
class BloodBridgeApp extends StatelessWidget {
  const BloodBridgeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'BloodBridge',
      routerConfig: router, // replaces `home:` and `routes:`
    );
  }
}
```

### How nested routes build a stack

When you go to `/requests/42`, GoRouter matches the parent `/` **and** the child `requests/:id`, and builds both pages. That is why the back button on the detail screen returns to Home even if the app was opened directly from a link.

```text
location: /requests/42

routes tree                  page stack built
───────────                  ────────────────
/  (home)            ──▶     ┌────────────────────────┐
└── requests/:id     ──▶     │ RequestDetail (id=42)  │ ← visible
                             │ HomeScreen             │
                             └────────────────────────┘
```

### Path parameters, query parameters and `extra`

| Data | Where it lives | Read with | Survives deep links and web refresh? | Use for |
|---|---|---|---|---|
| Path parameter | `/requests/:id` | `state.pathParameters['id']` | Yes | Identity of the resource (ids) |
| Query parameter | `/search?bloodGroup=O%2B` | `state.uri.queryParameters['bloodGroup']` | Yes | Optional filters, sort, page |
| `extra` | Passed in memory | `state.extra as Donor?` | **No** | Passing an already-loaded object to avoid a refetch |

> **Difference:** **path parameters vs query parameters.** A path parameter is part of **which** resource you are looking at (`/donors/17`); without it the route does not match. A query parameter **modifies** how you view it (`?radius=20&sort=distance`) and is optional. The same rule applies to the NestJS API (Chapter 23): `GET /donors/:id` vs `GET /donors?bloodGroup=O+`.

> **Common mistake:** Passing a whole object through `extra` and relying on it. It works when you tap inside the app, but a deep link, a web refresh or Android restoring the app after it was killed gives you `extra == null`, and `state.extra as Donor` crashes. Always put the **id** in the path, treat `extra` as an optional speed-up, and load by id when it is missing.

### Navigation methods

```dart
context.go('/requests/42');      // GO: replace the stack with the one for this location
context.push('/requests/42');    // PUSH: put this page on top of the current stack
context.pop();                   // go back one page
context.pop(true);               // go back and return a result to `await push`
context.replace('/login');       // replace the top page only

// Named routes: safer than strings when paths change.
context.goNamed(
  'requestDetail',
  pathParameters: {'id': '42'},
  queryParameters: {'from': 'notification'},
);

// Await a result from a pushed page.
final accepted = await context.push<bool>('/requests/42/confirm');
if (accepted == true) { /* show a thank-you SnackBar */ }
```

> **Difference:** **`context.go` vs `context.push`.** `go` navigates to a **location**: GoRouter throws away the current stack and builds the stack that location describes (its parents included). It is right for tab switches, menu items and redirects. `push` **adds** one page on top of whatever is there, keeping the history, and can return a result. It is right for "open details" or "pick something and come back". If the back button takes the user somewhere surprising, you probably used `go` where you meant `push`, or the reverse.

> **Common mistake:** Using `Navigator.of(context).push(MaterialPageRoute(...))` inside a GoRouter app for normal screens. Those pages have no URL, deep links cannot reach them, and redirects ignore them. Use `context.push('/path')` for screens; reserve `Navigator`/`showDialog`/`showModalBottomSheet` for dialogs and sheets.

### Type-safe routes (optional)

Strings like `'/requests/$id'` can drift out of sync with route definitions. The `go_router_builder` package generates route classes, so you write `RequestDetailRoute(id: '42').go(context)` and the compiler checks the parameters. It is worth adopting in large apps; this chapter uses names and paths to keep the examples short.

> **In one line:** GoRouter maps URLs to page stacks: path parameters identify, query parameters filter, `go` jumps to a location and `push` stacks a page on top.

## 20.11 Shell routes: persistent bottom navigation

Most apps have a bottom navigation bar (BloodBridge: **Requests**, **Search**, **Profile**) that stays on screen while the pages above it change. GoRouter models this with **shell routes**: a route that wraps its child routes in a shared "shell" widget.

### `ShellRoute`: one shared scaffold

```dart
ShellRoute(
  // `child` is the page for the currently matched sub-route.
  builder: (context, state, child) => AppScaffold(child: child),
  routes: [
    GoRoute(path: '/requests', builder: (_, _) => const RequestsScreen()),
    GoRoute(path: '/search', builder: (_, _) => const DonorSearchScreen()),
    GoRoute(path: '/profile', builder: (_, _) => const ProfileScreen()),
  ],
)
```

The problem: every tab shares **one** navigator. Switching tabs replaces the page, so the Search tab forgets its scroll position and any page you had pushed inside it.

### `StatefulShellRoute`: each tab keeps its own stack

`StatefulShellRoute.indexedStack` gives each **branch** (tab) its own navigator and keeps all branches alive in an `IndexedStack`. Switch to Profile and back, and Search is exactly where you left it, including a pushed donor detail page.

```dart
// lib/app/router.dart (routes section)
StatefulShellRoute.indexedStack(
  builder: (context, state, navigationShell) {
    return ScaffoldWithNavBar(navigationShell: navigationShell);
  },
  branches: [
    StatefulShellBranch(routes: [
      GoRoute(
        path: '/requests',
        builder: (_, _) => const RequestsScreen(),
        routes: [
          GoRoute(
            path: ':id', // /requests/:id stays inside the Requests tab
            builder: (_, state) => RequestDetailScreen(requestId: state.pathParameters['id']!),
          ),
        ],
      ),
    ]),
    StatefulShellBranch(routes: [
      GoRoute(path: '/search', builder: (_, _) => const DonorSearchScreen()),
    ]),
    StatefulShellBranch(routes: [
      GoRoute(path: '/profile', builder: (_, _) => const ProfileScreen()),
    ]),
  ],
),
```

The shell widget draws the bar and switches branches:

```dart
// lib/app/scaffold_with_nav_bar.dart
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

class ScaffoldWithNavBar extends StatelessWidget {
  const ScaffoldWithNavBar({super.key, required this.navigationShell});

  final StatefulNavigationShell navigationShell; // holds the branches' navigators

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: navigationShell, // the current branch's page stack
      bottomNavigationBar: NavigationBar(
        selectedIndex: navigationShell.currentIndex,
        onDestinationSelected: (index) => navigationShell.goBranch(
          index,
          // Tapping the tab you are already on pops back to its first page.
          initialLocation: index == navigationShell.currentIndex,
        ),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.bloodtype_outlined), label: 'Requests'),
          NavigationDestination(icon: Icon(Icons.search), label: 'Search'),
          NavigationDestination(icon: Icon(Icons.person_outline), label: 'Profile'),
        ],
      ),
    );
  }
}
```

> **Difference:** **ShellRoute vs StatefulShellRoute.** `ShellRoute` wraps sub-routes in a common widget but has a single navigator, so switching tabs loses each tab's history and state. `StatefulShellRoute` gives every branch its own navigator and keeps them alive, so each tab remembers its stack and scroll position. Use `ShellRoute` for a shared layout without tabs (for example a side menu on web); use `StatefulShellRoute.indexedStack` for bottom navigation bars.

> **Tip:** To open a page **over** the bottom bar (a full-screen "Create request" form), put that route outside the shell, or give it `parentNavigatorKey: rootNavigatorKey`, where `rootNavigatorKey` is a `GlobalKey<NavigatorState>` you pass to `GoRouter(navigatorKey: rootNavigatorKey, ...)`.

## 20.12 Redirects for authentication, and deep links

### Redirects

A **redirect** is a function GoRouter calls before every navigation. It returns `null` ("carry on") or a new location ("go here instead"). This is where auth guards live, in one place, instead of an `if (!loggedIn)` in every screen.

```dart
redirect: (BuildContext context, GoRouterState state) {
  final loggedIn = /* read auth state */ false;
  final goingToLogin = state.matchedLocation == '/login';

  if (!loggedIn && !goingToLogin) {
    // Remember where the user wanted to go, then send them to log in.
    return '/login?from=${Uri.encodeComponent(state.uri.toString())}';
  }
  if (loggedIn && goingToLogin) {
    return state.uri.queryParameters['from'] ?? '/requests';
  }
  return null; // no redirect
},
```

The redirect runs on every navigation, but it must also run when **auth changes** (the token expires while the user is on a page). GoRouter re-evaluates redirects whenever its `refreshListenable` notifies.

### Connecting GoRouter to Riverpod

Put the router itself in a provider. It listens to the auth provider and pokes the router when auth changes.

```dart
// lib/app/router.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

final rootNavigatorKey = GlobalKey<NavigatorState>();

final routerProvider = Provider<GoRouter>((ref) {
  // A Listenable that GoRouter can watch. We update it from Riverpod.
  final authState = ValueNotifier<AsyncValue<AppUser?>>(const AsyncLoading());
  ref.listen(
    authControllerProvider,
    (_, next) => authState.value = next,
    fireImmediately: true, // also copy the current value right now
  );

  final router = GoRouter(
    navigatorKey: rootNavigatorKey,
    initialLocation: '/requests',
    refreshListenable: authState, // re-run redirect when auth changes
    redirect: (context, state) {
      final auth = authState.value;
      final location = state.matchedLocation;

      // 1. Still checking the stored token: show the splash screen.
      if (auth.isLoading && !auth.hasValue) return location == '/splash' ? null : '/splash';

      final loggedIn = auth.value != null;
      final onAuthPage = location == '/login' || location == '/register';

      // 2. Not logged in: only auth pages are allowed.
      if (!loggedIn) return onAuthPage ? null : '/login';

      // 3. Logged in but on splash/login: go to the app.
      if (onAuthPage || location == '/splash') return '/requests';

      return null;
    },
    routes: appRoutes, // the list from sections 20.10 and 20.11
  );

  ref.onDispose(() {
    authState.dispose();
    router.dispose();
  });
  return router;
});
```

```dart
// lib/app/app.dart
class BloodBridgeApp extends ConsumerWidget {
  const BloodBridgeApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);
    return MaterialApp.router(routerConfig: router, title: 'BloodBridge');
  }
}
```

> **Common mistake:** Calling `ref.watch(authControllerProvider)` inside `routerProvider`. Every login or logout would then **recreate the whole GoRouter**, resetting the navigation stack and losing tab state. Use `ref.listen` plus `refreshListenable`, as above, so the same router simply re-runs its redirect.

> **Common mistake:** A redirect loop: the redirect sends `/login` to `/login?from=/login`, or two rules send the user back and forth. GoRouter stops after a limit (`redirectLimit`, default 5) and shows an error. Always check "am I already on the target page?" before returning a location, and test redirects with `debugLogDiagnostics: true`.

> **Warning:** Redirects are a **user-experience** feature, not security. A modified app can still call your API without a token. Every protected NestJS endpoint must check the JWT and the user's permissions on the server (Chapter 24). The client redirect only stops honest users from seeing empty screens.

GoRouter also has per-route `redirect:` (for example to send `/requests/:id` to `/requests` when the id is invalid), `onExit:` to confirm leaving a page with unsaved changes, and, since version 16.3, a top-level `onEnter` callback that can block navigation completely. The top-level `redirect` above covers most auth needs.

### Deep links

A **deep link** opens a specific screen of the app from outside: an SMS, an email, a push notification or a web page. There are two kinds.

| Kind | Looks like | Opens the app if installed | If not installed | Setup |
|---|---|---|---|---|
| **Custom scheme** | `bloodbridge://requests/42` | Yes | Fails | Easy: declare the scheme |
| **App Links** (Android) / **Universal Links** (iOS) | `https://bloodbridge.app/requests/42` | Yes, verified | Opens the website | Host a verification file on your domain |

> **Difference:** **custom scheme vs App Links/Universal Links.** Any app can claim `bloodbridge://`, so custom schemes are not verified and show a "choose an app" prompt or fail when the app is missing. App Links and Universal Links use normal `https://` URLs that your **domain** proves it owns through a file on the server; the OS opens your app directly, and falls back to the web page if the app is not installed. Use https links for anything you send to users.

Because GoRouter routes by URL, deep links need no extra Dart code: the path `/requests/42` from the link is matched like any other location, the redirect runs (so a logged-out user goes to login first), and the parent stack is built.

**Android** (`android/app/src/main/AndroidManifest.xml`, inside the main `<activity>`):

```text
<intent-filter android:autoVerify="true">
  <action android:name="android.intent.action.VIEW" />
  <category android:name="android.intent.category.DEFAULT" />
  <category android:name="android.intent.category.BROWSABLE" />
  <data android:scheme="https" android:host="bloodbridge.app" />
</intent-filter>
```

Then host `https://bloodbridge.app/.well-known/assetlinks.json` with your package name and signing certificate's SHA-256 fingerprint.

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "app.bloodbridge",
      "sha256_cert_fingerprints": ["AB:CD:...:EF"]
    }
  }
]
```

**iOS**: in Xcode, add the **Associated Domains** capability with `applinks:bloodbridge.app`, and host `https://bloodbridge.app/.well-known/apple-app-site-association` (JSON, no file extension) listing your Team ID and bundle id. Chapter 21 covers signing, where the fingerprints and Team ID come from.

Test without sending real messages:

```bash
# Android emulator or device
adb shell am start -a android.intent.action.VIEW \
  -d "https://bloodbridge.app/requests/42" app.bloodbridge

# iOS simulator
xcrun simctl openurl booted "https://bloodbridge.app/requests/42"
```

> **Real-world example:** When a hospital in Lahore posts an urgent O- request, the **BloodBridge** NestJS API sends an FCM push (Chapter 21) whose data includes `link: "/requests/8812"`. Tapping it calls `router.go('/requests/8812')`. If the donor's session expired, the redirect sends her to `/login?from=/requests/8812`, and after login she lands on the request, with the Requests tab's list underneath so Back works naturally. The same URL in an SMS opens the app through App Links, or the website if the app is not installed.

> **In one line:** A single top-level redirect, refreshed by auth changes, guards every route, and URL-based routes make deep links work for free once the platform files are in place.

> **From the past:** For years many Flutter apps used **Firebase Dynamic Links** for deep links: one short link that opened the app if it was installed, or sent the user to the store and then into the right screen after install. In 2023 Google announced that the service would be shut down, and it stopped working in August 2025. Apps that had printed these links on posters, in emails and in shared messages had to replace them, and old links stopped leading anywhere. The lesson for you: a link is a long-term promise, so build deep links on a domain you own. Android App Links and iOS Universal Links on your own website keep working whichever link service you use behind them.

> **Looking ahead:** With Dynamic Links gone, expect more apps to handle deep links directly through verified App Links and Universal Links on their own domains, with a small web page as the fallback. Expect the platforms to keep tightening verification, so a misconfigured `assetlinks.json` or `apple-app-site-association` file will simply open the browser instead of the app. Expect paid link services to fill the gap for marketing features such as tracking installs. What to learn now: practise hosting both verification files, testing links with the platform tools, and routing every URL through GoRouter.

## 20.13 Networking with Dio

Your Flutter app talks to the NestJS API over HTTP and JSON, exactly like the Next.js app in Chapter 17. Chapter 2 explained HTTP itself (methods, status codes, headers); here we focus on doing it well from Dart.

### `http` vs Dio

Dart has a small official package, `http`, which covers simple GET and POST calls. Real apps need more: a base URL, default headers, a token on every request, automatic token refresh, logging, timeouts, cancellation, upload and download progress, and consistent errors. **Dio** provides all of these.

> **The problem it solved:** With the plain `http` package, every call site repeats the same code: build the full URL, add `Authorization` and `Content-Type` headers, call `jsonDecode`, check `statusCode`, wrap errors. When the token format changes, you edit fifty files. **Dio**, first published by the Chinese open-source community (the `flutterchina` organisation, now `cfug`) around 2018, introduced a configurable client with **interceptors**, a middleware chain every request and response passes through, similar to Express middleware (Chapter 22) and NestJS interceptors (Chapter 23). Cross-cutting concerns are written once.

> **Difference:** **`http` vs `dio`.** `http` is a minimal, official, dependency-light client: you get a `Response` with a body string and handle everything else yourself. `dio` is a full client: base options, interceptors, `FormData` uploads, progress callbacks, `CancelToken`, typed `DioException` errors and automatic JSON decoding. Use `http` for scripts and tiny apps; use `dio` for any app with authentication and more than a handful of endpoints.

```bash
flutter pub add dio
```

### One configured client

Create **one** `Dio` instance for the whole app, configured with `BaseOptions`, and share it through a provider.

```dart
// lib/core/network/dio_provider.dart
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

final dioProvider = Provider<Dio>((ref) {
  final config = ref.watch(appConfigProvider); // API URL from --dart-define (section 20.22)

  final dio = Dio(
    BaseOptions(
      baseUrl: config.apiBaseUrl,                 // e.g. https://api.bloodbridge.app/api/v1
      connectTimeout: const Duration(seconds: 10), // time allowed to open the connection
      sendTimeout: const Duration(seconds: 20),    // time allowed to send the request body
      receiveTimeout: const Duration(seconds: 20), // max gap while receiving the response
      headers: {'Accept': 'application/json'},
      contentType: Headers.jsonContentType,        // send bodies as JSON by default
      responseType: ResponseType.json,             // decode JSON responses automatically
    ),
  );

  dio.interceptors.addAll([
    ref.watch(authInterceptorProvider), // section 20.14
    if (config.logNetwork) LogInterceptor(requestBody: true, responseBody: true),
  ]);

  ref.onDispose(dio.close); // close sockets when the provider is destroyed
  return dio;
});
```

`BaseOptions` fields you will use:

| Field | Meaning |
|---|---|
| `baseUrl` | Prefix for every relative path; `dio.get('/donors')` calls `baseUrl + /donors` |
| `connectTimeout` | How long to wait for the TCP/TLS connection |
| `sendTimeout` | How long uploading the body may take (not used on the web) |
| `receiveTimeout` | Longest allowed gap between received chunks of the response |
| `headers` | Default headers for every request |
| `queryParameters` | Default query parameters added to every request |
| `contentType` | How the request body is encoded (`application/json`, form, multipart) |
| `responseType` | `json` (decoded `Map`/`List`), `plain` (String), `bytes`, `stream` |
| `validateStatus` | Which status codes count as success; default is 200 to 299 |

### Making requests

```dart
final dio = ref.read(dioProvider);

// GET with query parameters: /donors/search?bloodGroup=O%2B&lat=..&lng=..&radiusKm=10
final response = await dio.get<Map<String, dynamic>>(
  '/donors/search',
  queryParameters: {'bloodGroup': 'O+', 'lat': 31.52, 'lng': 74.35, 'radiusKm': 10},
);
print(response.statusCode); // 200
print(response.data);       // already decoded: Map<String, dynamic>

// POST with a JSON body
await dio.post<void>('/requests', data: {'bloodGroup': 'O-', 'units': 2, 'hospitalId': 'h_9'});

// PATCH and DELETE
await dio.patch<void>('/donors/me', data: {'available': false});
await dio.delete<void>('/requests/8812');
```

The `Response<T>` object has `data` (the decoded body), `statusCode`, `headers`, `requestOptions` (what was sent) and `extra`.

> **Tip:** Dio encodes query parameter values for you (`O+` becomes `O%2B`). Never build URLs by string concatenation such as `'/search?bloodGroup=$group'`: a `+` in a blood group would be read by the server as a space, and user input could inject extra parameters.

> **Common mistake:** Using `http://localhost:3000` as the base URL and then testing on the Android emulator. On the emulator, `localhost` is the emulator itself, not your laptop. Use `http://10.0.2.2:3000` for the Android emulator, `http://localhost:3000` for the iOS simulator, and your laptop's LAN IP (for example `http://192.168.1.20:3000`) for a real phone on the same Wi-Fi. Android also blocks plain `http://` by default in release builds; production must use HTTPS.

> **Looking ahead:** Dart's built-in HTTP client is written in Dart and does not use the network stack of the phone it runs on. The Dart team now publishes `cupertino_http` for Apple platforms and `cronet_http` for Android, which use the operating system's own HTTP code, with features such as HTTP/2, HTTP/3, system proxies and VPN rules. Expect more apps to plug these native clients in under `http` or Dio, especially where network speed and system settings matter. Expect your Dio code and interceptors to stay the same, because the client underneath can be swapped. What to learn now: keep all networking behind one configured client so you can change the engine in one place.

## 20.14 Interceptors: tokens, refresh and logging

An **interceptor** is an object with three optional hooks. Every request passes through `onRequest` of each interceptor in order, then goes to the network; the response passes through `onResponse`, or the error through `onError`.

```text
dio.get('/donors')
      │
      ▼
┌─────────────────────┐  onRequest: add Authorization header
│  AuthInterceptor    │
└─────────┬───────────┘
          ▼
┌─────────────────────┐  onRequest: print method + URL
│  LogInterceptor     │
└─────────┬───────────┘
          ▼
      network ──────▶ NestJS API
          │
          ▼  response or error comes back up through
┌─────────────────────┐  onResponse / onError
│  LogInterceptor     │
└─────────┬───────────┘
          ▼
┌─────────────────────┐  onError: on 401, refresh token and retry
│  AuthInterceptor    │
└─────────┬───────────┘
          ▼
   your code gets Response or DioException
```

Each hook receives a **handler** and must call exactly one of its methods:

| Handler call | Effect |
|---|---|
| `handler.next(x)` | Continue to the next interceptor (or the network) |
| `handler.resolve(response)` | Stop here and complete the request successfully with this response |
| `handler.reject(dioException)` | Stop here and fail the request with this error |

> **Common mistake:** An interceptor hook that forgets to call `handler.next`, `resolve` or `reject` on one code path (for example inside an `if`). The request then hangs forever. Every path through every hook must end in exactly one handler call.

### Adding the access token

The tokens themselves are stored in `flutter_secure_storage` (section 20.19). A small wrapper class hides the storage keys:

```dart
// lib/core/auth/token_storage.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class TokenStorage {
  TokenStorage(this._storage);
  final FlutterSecureStorage _storage;

  Future<String?> readAccessToken() => _storage.read(key: 'access_token');
  Future<String?> readRefreshToken() => _storage.read(key: 'refresh_token');

  Future<void> save({required String access, required String refresh}) async {
    await _storage.write(key: 'access_token', value: access);
    await _storage.write(key: 'refresh_token', value: refresh);
  }

  Future<void> clear() => _storage.deleteAll();
}

final tokenStorageProvider =
    Provider<TokenStorage>((ref) => TokenStorage(const FlutterSecureStorage()));
```

### Refreshing an expired token

Chapter 24 builds the server side: a short-lived **access token** (for example 15 minutes) and a long-lived **refresh token** that `POST /auth/refresh` exchanges for a new pair (rotation). On the client, when any request gets **401 Unauthorized**, we want to refresh once, retry the original request, and let the user carry on without noticing.

The tricky part is **concurrency**. When the token expires, the home screen may fire five requests at once, and all five get 401. Without care you send five refresh calls; with rotation, four of them fail because each refresh token works only once, and the user is logged out. Dio's **`QueuedInterceptor`** solves this: it processes its hooks **one at a time**, so the first 401 refreshes and the other four, when their turn comes, see that the token already changed and simply retry.

```dart
// lib/core/network/auth_interceptor.dart
import 'package:dio/dio.dart';

class AuthInterceptor extends QueuedInterceptor {
  AuthInterceptor({
    required this.tokens,
    required this.baseUrl,
    required this.onSessionExpired,
  });

  final TokenStorage tokens;
  final String baseUrl;
  final void Function() onSessionExpired; // e.g. tell the auth notifier to log out

  // A SEPARATE Dio for refresh and retries: it has no AuthInterceptor,
  // so a failing refresh cannot trigger another refresh (an infinite loop).
  late final Dio _plainDio = Dio(BaseOptions(baseUrl: baseUrl));

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) async {
    // Public endpoints (login, register) opt out with extra: {'skipAuth': true}.
    if (options.extra['skipAuth'] == true) return handler.next(options);

    final access = await tokens.readAccessToken();
    if (access != null) options.headers['Authorization'] = 'Bearer $access';
    handler.next(options);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) async {
    final request = err.requestOptions;
    final isUnauthorized = err.response?.statusCode == 401;
    final alreadyRetried = request.extra['retried'] == true;

    if (!isUnauthorized || alreadyRetried || request.extra['skipAuth'] == true) {
      return handler.next(err); // not our business: pass the error on
    }

    // Which token did the failed request use?
    final usedToken = (request.headers['Authorization'] as String?)?.replaceFirst('Bearer ', '');
    var currentToken = await tokens.readAccessToken();

    // If the stored token is still the one that failed, nobody refreshed yet: we do it.
    if (currentToken == null || currentToken == usedToken) {
      final refreshToken = await tokens.readRefreshToken();
      if (refreshToken == null) {
        onSessionExpired();
        return handler.next(err);
      }
      try {
        final res = await _plainDio.post<Map<String, dynamic>>(
          '/auth/refresh',
          data: {'refreshToken': refreshToken},
        );
        currentToken = res.data!['accessToken'] as String;
        await tokens.save(access: currentToken, refresh: res.data!['refreshToken'] as String);
      } on DioException {
        await tokens.clear();
        onSessionExpired(); // refresh token expired or revoked: log out
        return handler.next(err);
      }
    }

    // Retry the original request once with the new token.
    request.headers['Authorization'] = 'Bearer $currentToken';
    request.extra['retried'] = true;
    try {
      final response = await _plainDio.fetch<dynamic>(request);
      handler.resolve(response); // the caller receives this as if nothing happened
    } on DioException catch (e) {
      handler.next(e);
    }
  }
}
```

Provide it with Riverpod, wiring `onSessionExpired` to the auth notifier (which the router's redirect watches, so the user lands on the login page automatically):

```dart
final authInterceptorProvider = Provider<AuthInterceptor>((ref) {
  return AuthInterceptor(
    tokens: ref.watch(tokenStorageProvider),
    baseUrl: ref.watch(appConfigProvider).apiBaseUrl,
    // read (not watch) inside the callback: it runs later, outside build.
    onSessionExpired: () => ref.read(authControllerProvider.notifier).sessionExpired(),
  );
});
```

> **Difference:** **`Interceptor` vs `QueuedInterceptor`.** A normal `Interceptor` runs its hooks for many requests **in parallel**; that is fine for adding headers or logging. A `QueuedInterceptor` runs them **one after another**, so while one request is refreshing the token, the others wait in line. Use `QueuedInterceptor` whenever a hook does async work that must not run twice at the same time, such as refreshing a token.

> **Warning:** Never log tokens, passwords or full request bodies containing personal data in release builds. `LogInterceptor` prints headers by default, including `Authorization`. Enable it only in debug builds (`if (kDebugMode)` from `package:flutter/foundation.dart`, or a config flag as above), or set `requestHeader: false`. BloodBridge handles health data (blood group, donation history), which is sensitive.

### Logging

`LogInterceptor` is built in and prints through `print` by default; pass `logPrint: debugPrint` to avoid truncated lines. The third-party `pretty_dio_logger` prints coloured, boxed output, but it has not been updated since 2024, so check it still works with your Dio version. You can also write your own interceptor that sends timings to your monitoring tool:

```dart
class TimingInterceptor extends Interceptor {
  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    options.extra['startedAt'] = DateTime.now(); // remember when we started
    handler.next(options);
  }

  @override
  void onResponse(Response response, ResponseInterceptorHandler handler) {
    final started = response.requestOptions.extra['startedAt'] as DateTime;
    final ms = DateTime.now().difference(started).inMilliseconds;
    debugPrint('${response.requestOptions.method} ${response.requestOptions.path} ${ms}ms');
    handler.next(response);
  }
}
```

> **In one line:** Interceptors are Dio's middleware: add the token in `onRequest`, refresh and retry on 401 in a `QueuedInterceptor`, and log only in debug builds.

> **From the past:** In October 2012 the IETF published **OAuth 2.0** as RFC 6749. One of its ideas was to split login into two tokens: a short-lived **access token** sent with every request, and a long-lived **refresh token** used only to get a new access token. If an access token leaks from a log or a proxy, it stops working soon. The refresh token is sent rarely and only to one endpoint, so it is easier to protect. Almost every modern mobile login, including Google, Apple and Firebase sign-in, uses this pattern. The lesson for you: the refresh interceptor in this section is not an extra feature. It is how short-lived tokens stay secure without making users log in every hour.

## 20.15 Errors, timeouts, cancellation and retries

### `DioException`

When a request fails, Dio throws a **`DioException`**. Its `type` tells you why.

| `DioExceptionType` | Meaning | Typical cause | What the user should see |
|---|---|---|---|
| `connectionTimeout` | Could not connect in time | Bad signal, server down | "Check your connection" + Retry |
| `sendTimeout` | Uploading took too long | Large photo on slow 3G | "Upload is taking too long" |
| `receiveTimeout` | Response stalled | Slow query on the server | "Server is slow, try again" |
| `badResponse` | Server replied with a non-2xx status | 400 validation, 401, 404, 500 | Depends on status (below) |
| `cancel` | You cancelled it with a `CancelToken` | User left the screen | Nothing |
| `connectionError` | No network at all, DNS failure, refused | Airplane mode | "You are offline" |
| `badCertificate` | TLS certificate rejected | Wrong date on the phone, attack | "Secure connection failed" |
| `unknown` | Anything else | Bugs, parsing problems | Generic message, and log it |

### Turning HTTP errors into app errors

Widgets should never see `DioException`. The data layer converts it into the app's own **failure** types, which the UI can switch over exhaustively (Dart 3 `sealed` classes, Chapter 18).

```dart
// lib/core/errors/failure.dart
import 'package:dio/dio.dart';

sealed class Failure implements Exception {
  const Failure(this.message);
  final String message;
  @override
  String toString() => message;
}

final class NetworkFailure extends Failure {
  const NetworkFailure([super.message = 'You appear to be offline.']);
}
final class TimeoutFailure extends Failure {
  const TimeoutFailure([super.message = 'The server took too long to respond.']);
}
final class UnauthorizedFailure extends Failure {
  const UnauthorizedFailure([super.message = 'Please log in again.']);
}
final class NotFoundFailure extends Failure {
  const NotFoundFailure([super.message = 'Not found.']);
}
final class ValidationFailure extends Failure {
  const ValidationFailure(super.message, {this.details = const []});
  final List<String> details; // one message per invalid field
}
final class ServerFailure extends Failure {
  const ServerFailure(this.statusCode) : super('Something went wrong on our side.');
  final int? statusCode;
}
final class CancelledFailure extends Failure {
  const CancelledFailure() : super('Cancelled.');
}

/// NestJS errors look like:
/// { "statusCode": 400, "message": ["radiusKm must not be greater than 50"],
///   "error": "Bad Request" }
/// `message` is a String or a List of Strings (from ValidationPipe).
Failure mapDioException(DioException e) {
  switch (e.type) {
    case DioExceptionType.connectionTimeout:
    case DioExceptionType.sendTimeout:
    case DioExceptionType.receiveTimeout:
      return const TimeoutFailure();
    case DioExceptionType.connectionError:
      return const NetworkFailure();
    case DioExceptionType.cancel:
      return const CancelledFailure();
    case DioExceptionType.badCertificate:
      return const NetworkFailure('Secure connection failed.');
    case DioExceptionType.badResponse:
      final status = e.response?.statusCode;
      final body = e.response?.data;
      final raw = body is Map<String, dynamic> ? body['message'] : null;
      final messages = switch (raw) {
        final String s => [s],
        final List<dynamic> l => l.map((x) => x.toString()).toList(),
        _ => <String>[],
      };
      return switch (status) {
        400 || 422 => ValidationFailure(
            messages.isEmpty ? 'Invalid request.' : messages.first,
            details: messages,
          ),
        401 => const UnauthorizedFailure(),
        403 => const UnauthorizedFailure('You are not allowed to do that.'),
        404 => const NotFoundFailure(),
        _ => ServerFailure(status),
      };
    case DioExceptionType.unknown:
      return const NetworkFailure('Unexpected network error.');
  }
}
```

In the UI the switch is exhaustive, so a new failure type forces you to handle it:

```dart
String friendly(Object error) => switch (error) {
      NetworkFailure() => 'No internet. Pull down to retry.',
      ValidationFailure(:final message) => message,
      Failure(:final message) => message,
      _ => 'Something unexpected happened.',
    };
```

> **Common mistake:** Showing `e.toString()` from a `DioException` to users ("DioException [bad response]: This exception was thrown because the response has a status code of 500..."). It is confusing and can leak internal details. Map errors to `Failure` types in the data layer, show friendly text, and send the technical details to logs or Crashlytics (Chapter 21).

### Timeouts

Timeouts can be set globally in `BaseOptions` and overridden per request with `Options`:

```dart
// The AI scam check (FastAPI + OpenAI) can take longer than a normal request.
final res = await dio.post<Map<String, dynamic>>(
  '/scam-check',
  data: {'text': message},
  options: Options(receiveTimeout: const Duration(seconds: 60)),
);
```

> **Difference:** **connectTimeout vs receiveTimeout.** `connectTimeout` limits how long it takes to **reach** the server (DNS, TCP, TLS). `receiveTimeout` limits how long the response may **stall** once the request has been sent. A slow AI endpoint needs a longer `receiveTimeout`, not a longer `connectTimeout`; a server that is unreachable should fail fast on `connectTimeout`.

### Cancellation

A **`CancelToken`** lets you abort a request. Use it when the user leaves the screen or types a new search term before the old search finishes, so stale results never overwrite fresh ones.

```dart
final token = CancelToken();
final future = dio.get<List<dynamic>>('/donors/search', cancelToken: token);

token.cancel('User typed a new query'); // future throws DioException(type: cancel)
```

Combine it with Riverpod's `onDispose` (section 20.6) and a short delay to get **debouncing**: wait until the user stops typing for 300 ms before calling the API.

```dart
@riverpod
Future<List<Donor>> donorNameSearch(Ref ref, String query) async {
  if (query.trim().length < 2) return [];

  // Debounce: if the provider is disposed within 300 ms (a new query arrived),
  // stop here without calling the API.
  var disposed = false;
  ref.onDispose(() => disposed = true);
  await Future<void>.delayed(const Duration(milliseconds: 300));
  if (disposed) throw const CancelledFailure();

  final cancelToken = CancelToken();
  ref.onDispose(cancelToken.cancel); // abort the HTTP call if the query changes again
  return ref.watch(donorRepositoryProvider).searchByName(query, cancelToken: cancelToken);
}
```

### Retrying

Riverpod 3 already retries failing providers (section 20.6). For lower-level retries inside Dio, write a small interceptor that retries only **idempotent** requests (GET, PUT, DELETE) on network errors and timeouts, with exponential backoff. Never automatically retry a `POST /donations` that may have succeeded on the server even though the response was lost, unless the API supports an **idempotency key** header (Chapter 24).

> **Warning:** Automatic retries of non-idempotent requests can create duplicate records: two blood requests, two donation entries, or two charges in a payment flow. Retry reads freely; retry writes only when the server can recognise the duplicate.

> **In one line:** Catch `DioException` in the data layer, map it to sealed `Failure` types, cancel stale requests with `CancelToken`, and retry only what is safe to repeat.

> **From the past:** In the 1970s at Xerox PARC, **Bob Metcalfe** and **David Boggs** designed **Ethernet**, where many computers share one cable. When two machines send at the same moment, their signals collide and both must try again. If they both retried at once, they would collide forever. Ethernet's answer was **binary exponential backoff**: after each collision, a machine waits a random time chosen from a range that doubles each time. Busy networks calm down instead of jamming. The same rule protects servers today, which is why good retry code waits longer after each failure and adds randomness, so thousands of phones do not all retry together after an outage.

## 20.16 Uploading files and tracking progress

### Uploading with `FormData`

File uploads use **`multipart/form-data`** (Chapter 2): the body is split into parts, each with its own headers, so text fields and binary files travel together. Dio builds it with `FormData`.

```dart
// Upload a donor's ID card photo with a text field, showing progress.
Future<String> uploadIdCard(Dio dio, String filePath, void Function(double) onProgress) async {
  final form = FormData.fromMap({
    'documentType': 'cnic', // a normal text field
    // The file field name must match the server: FileInterceptor('file') in NestJS.
    'file': await MultipartFile.fromFile(filePath, filename: 'id-card.jpg'),
  });

  final res = await dio.post<Map<String, dynamic>>(
    '/donors/me/documents',
    data: form, // Dio sets Content-Type: multipart/form-data with a boundary
    onSendProgress: (sent, total) {
      if (total > 0) onProgress(sent / total); // 0.0 to 1.0
    },
    options: Options(sendTimeout: const Duration(minutes: 2)),
  );
  return res.data!['url'] as String;
}
```

The matching NestJS handler (Chapter 24) uses `@UseInterceptors(FileInterceptor('file'))` and `@UploadedFile()`, and validates the file type and size on the server.

On the web there is no file path; use `MultipartFile.fromBytes(bytes, filename: 'id-card.jpg')` with the bytes from `image_picker` or `file_picker`.

> **Common mistake:** Setting `contentType: 'multipart/form-data'` manually. The header must also contain the **boundary** string that separates the parts, which only Dio knows. When you pass a `FormData` as `data`, Dio sets the correct header itself; setting it by hand breaks the upload with "Multipart: Boundary not found" on the server.

### Downloading with progress

```dart
import 'package:path_provider/path_provider.dart'; // flutter pub add path_provider

Future<String> downloadCertificate(Dio dio, String donationId, CancelToken token) async {
  final dir = await getApplicationDocumentsDirectory();
  final savePath = '${dir.path}/donation-$donationId.pdf';

  await dio.download(
    '/donations/$donationId/certificate', // streams straight to disk, not into memory
    savePath,
    cancelToken: token,
    onReceiveProgress: (received, total) {
      // total is -1 when the server does not send Content-Length.
      if (total > 0) debugPrint('${(received / total * 100).toStringAsFixed(0)}%');
    },
  );
  return savePath;
}
```

Expose progress to the UI with a `Notifier<double?>` that the callback updates, and draw it with a `LinearProgressIndicator(value: progress)`.

> **Real-world example:** **ScamShield AI** lets users upload a screenshot of a suspicious WhatsApp message. The Flutter app compresses the image, sends it as `FormData` to the FastAPI endpoint (`UploadFile` on the server, Chapter 26), shows upload progress with `onSendProgress`, and uses a 60-second `receiveTimeout` because the vision model can take a while. A `CancelToken` tied to the screen's provider aborts the upload if the user backs out.

> **Difference:** **`onSendProgress` vs `onReceiveProgress`.** `onSendProgress` reports bytes **uploaded** from the phone to the server, so it matters for photos and documents. `onReceiveProgress` reports bytes **downloaded** from the server, so it matters for PDFs, images and large JSON exports. Both give `(count, total)`, and `total` can be `-1` when the size is unknown, so always check it before dividing.

> **In one line:** Send files as `FormData` and let Dio set the multipart header, download large files with `dio.download` straight to disk, and drive a progress bar from the progress callbacks.

## 20.17 JSON models with `json_serializable` and `freezed`

The API sends JSON. Dio decodes it into `Map<String, dynamic>` and `List<dynamic>`. Your widgets should never touch those maps directly: a typo in `donor['bloodGorup']` compiles fine and returns `null` at runtime. A **model** class turns untyped JSON into a typed Dart object once, at the edge of the app, so everything after that point gets autocomplete and compile-time checks.

### Step 1: writing it by hand

Start by hand so you know what the generators produce.

```dart
// A donor as the NestJS API returns it:
// { "id": "d_1", "fullName": "Ali Raza", "bloodGroup": "O+",
//   "distanceKm": 2.4, "lastDonationAt": "2026-08-01T09:30:00.000Z", "isAvailable": true }

class DonorDto {
  const DonorDto({
    required this.id,
    required this.fullName,
    required this.bloodGroup,
    required this.distanceKm,
    required this.isAvailable,
    this.lastDonationAt,
  });

  final String id;
  final String fullName;
  final String bloodGroup;
  final double distanceKm;
  final bool isAvailable;
  final DateTime? lastDonationAt; // null if the donor has never donated

  factory DonorDto.fromJson(Map<String, dynamic> json) {
    return DonorDto(
      id: json['id'] as String,
      fullName: json['fullName'] as String,
      bloodGroup: json['bloodGroup'] as String,
      // JSON has one number type. 3 arrives as int, 2.4 as double: accept both.
      distanceKm: (json['distanceKm'] as num).toDouble(),
      isAvailable: json['isAvailable'] as bool? ?? true, // missing field: sensible default
      lastDonationAt: json['lastDonationAt'] == null
          ? null
          : DateTime.parse(json['lastDonationAt'] as String), // ISO 8601 string to DateTime
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'fullName': fullName,
        'bloodGroup': bloodGroup,
        'distanceKm': distanceKm,
        'isAvailable': isAvailable,
        'lastDonationAt': lastDonationAt?.toIso8601String(),
      };
}
```

This works, but a real app has 30 to 100 such classes. Each one also needs `==`, `hashCode`, `toString` and `copyWith`. That is hundreds of lines of code that nobody reads and everybody gets slightly wrong.

> **Common mistake:** Writing `json['distanceKm'] as double`. JSON does not distinguish integers from decimals, so when the server sends `3` instead of `3.0`, Dart decodes an `int` and the cast throws `type 'int' is not a subtype of type 'double'`. Cast to `num` and call `.toDouble()`, or let `json_serializable` do it for you (it already does).

> **The problem it solved:** Dart deliberately has no runtime reflection in Flutter apps (the `dart:mirrors` library is not available), because reflection prevents tree shaking and makes apps larger. So Dart cannot do what Java's Gson or TypeScript's class-transformer do at runtime. The Dart team's answer was **code generation**: `json_serializable` (published by the Dart team) reads your class at build time and writes the `fromJson`/`toJson` code into a `.g.dart` file. Remi Rousselet, the author of Provider and Riverpod, then created **`freezed`** to generate the rest of a data class: immutability, `==`, `hashCode`, `toString`, `copyWith` and sealed unions.

### Step 2: `json_serializable`

```bash
flutter pub add json_annotation
flutter pub add --dev build_runner json_serializable
```

```dart
// lib/features/donor_search/data/dtos/hospital_dto.dart
import 'package:json_annotation/json_annotation.dart';

part 'hospital_dto.g.dart'; // generated: _$HospitalDtoFromJson and _$HospitalDtoToJson

@JsonSerializable()
class HospitalDto {
  const HospitalDto({required this.id, required this.name, required this.city, this.phone});

  final String id;
  final String name;
  final String city;

  @JsonKey(name: 'contact_phone') // the server uses a different key name
  final String? phone;

  factory HospitalDto.fromJson(Map<String, dynamic> json) => _$HospitalDtoFromJson(json);
  Map<String, dynamic> toJson() => _$HospitalDtoToJson(this);
}
```

The most useful `@JsonKey` options:

| Option | Effect |
|---|---|
| `name: 'contact_phone'` | Read and write a different JSON key |
| `defaultValue: true` | Use this when the key is missing or `null` |
| `includeFromJson: false` / `includeToJson: false` | Ignore the field in one direction |
| `unknownEnumValue: BloodGroup.unknown` | Do not crash when the server adds a new enum value |
| `fromJson: f, toJson: g` | Custom conversion functions for one field |

Project-wide options go in `build.yaml` at the project root, next to `pubspec.yaml`:

```yaml
# build.yaml
targets:
  $default:
    builders:
      json_serializable:
        options:
          field_rename: none        # 'snake' would map lastDonationAt <-> last_donation_at
          explicit_to_json: true    # call toJson() on nested objects too
          include_if_null: false    # leave null fields out of toJson()
```

Enums map by name, or by a custom value with `@JsonValue`:

```dart
enum BloodGroup {
  @JsonValue('A+') aPos,
  @JsonValue('A-') aNeg,
  @JsonValue('B+') bPos,
  @JsonValue('B-') bNeg,
  @JsonValue('AB+') abPos,
  @JsonValue('AB-') abNeg,
  @JsonValue('O+') oPos,
  @JsonValue('O-') oNeg,
  unknown, // used with unknownEnumValue so a new value never crashes old apps
}
```

### Step 3: `freezed`

`freezed` uses `json_serializable` under the hood and adds everything else a model needs.

```bash
flutter pub add freezed_annotation json_annotation
flutter pub add --dev build_runner freezed json_serializable
```

```dart
// lib/features/donor_search/data/dtos/donor_dto.dart
import 'package:freezed_annotation/freezed_annotation.dart';

part 'donor_dto.freezed.dart'; // ==, hashCode, toString, copyWith
part 'donor_dto.g.dart';       // fromJson / toJson (json_serializable)

@freezed
abstract class DonorDto with _$DonorDto {
  const factory DonorDto({
    required String id,
    required String fullName,
    required String bloodGroup,
    required double distanceKm,
    @Default(true) bool isAvailable, // default when missing
    DateTime? lastDonationAt,        // DateTime is parsed from an ISO 8601 string
  }) = _DonorDto;

  factory DonorDto.fromJson(Map<String, dynamic> json) => _$DonorDtoFromJson(json);
}
```

That is the whole file. You now get:

```dart
final a = DonorDto.fromJson(json);
final b = a.copyWith(isAvailable: false);   // new object, a is unchanged
print(a == DonorDto.fromJson(json));        // true: value equality
print(b);                                    // DonorDto(id: d_1, fullName: Ali Raza, ...)
final back = b.toJson();                     // Map<String, dynamic>
```

Since Freezed 3, the class must be marked `abstract` (or `sealed` for unions) and use `with _$DonorDto`. Older tutorials show `class DonorDto with _$DonorDto` without `abstract`; that no longer compiles.

> **Note:** Dart 3.13 made **primary constructors** a stable language feature, and recent Freezed versions accept that shorter syntax as well. The `const factory ... = _DonorDto;` form shown here still works, appears in almost all existing code, and is what you will be asked to read in interviews, so this chapter uses it.

To add a getter or method, give the class a private constructor:

```dart
@freezed
abstract class Donor with _$Donor {
  const Donor._(); // needed for custom members

  const factory Donor({
    required String id,
    required String name,
    required String bloodGroup,
    required double distanceKm,
    @Default(true) bool isAvailable,
    DateTime? lastDonationAt,
  }) = _Donor;

  /// BloodBridge rule: a donor may give blood again 90 days after the last donation.
  bool get isEligible =>
      lastDonationAt == null || DateTime.now().difference(lastDonationAt!).inDays >= 90;
}
```

### Sealed unions: one type, several shapes

Socket.IO events, payment states and API results often come in several **shapes** with a `type` field. Freezed generates a `sealed` class hierarchy and reads `type` to pick the right subclass.

```dart
// lib/core/realtime/realtime_event.dart
import 'package:freezed_annotation/freezed_annotation.dart';

part 'realtime_event.freezed.dart';
part 'realtime_event.g.dart';

@Freezed(unionKey: 'type') // which JSON key decides the subclass (default: 'runtimeType')
sealed class RealtimeEvent with _$RealtimeEvent {
  @FreezedUnionValue('request.created')
  const factory RealtimeEvent.requestCreated({
    required String requestId,
    required String bloodGroup,
    required String hospitalName,
  }) = RequestCreated;

  @FreezedUnionValue('donor.availability')
  const factory RealtimeEvent.donorAvailability({
    required String donorId,
    required bool isAvailable,
  }) = DonorAvailabilityChanged;

  factory RealtimeEvent.fromJson(Map<String, dynamic> json) => _$RealtimeEventFromJson(json);
}

// Dart 3 pattern matching is exhaustive over the sealed subclasses:
String describe(RealtimeEvent e) => switch (e) {
      RequestCreated(:final bloodGroup, :final hospitalName) =>
        'Urgent: $bloodGroup needed at $hospitalName',
      DonorAvailabilityChanged(:final donorId, :final isAvailable) =>
        'Donor $donorId is now ${isAvailable ? 'available' : 'busy'}',
    };
```

The old `when`/`map` methods from Freezed 2 are now legacy; use `switch` with patterns.

Generate the files with the same command as Riverpod (section 20.7):

```bash
dart run build_runner watch -d
```

If you use `@JsonKey` inside a Freezed constructor and see the `invalid_annotation_target` warning, silence it in `analysis_options.yaml`:

```yaml
analyzer:
  errors:
    invalid_annotation_target: ignore
```

> **Difference:** **`json_serializable` vs `freezed`.** `json_serializable` only writes `fromJson` and `toJson` for a class you wrote yourself; you still write fields, constructor, `==` and `copyWith`. `freezed` generates the whole immutable data class (fields, `==`, `hashCode`, `toString`, `copyWith`, sealed unions) and calls `json_serializable` for the JSON part. Use plain `json_serializable` for simple request bodies; use `freezed` for state, entities and anything stored in Riverpod or used as a family argument.

> **Difference:** **DTO vs entity.** A **DTO** (data transfer object) mirrors the JSON of one API exactly: field names, nullable fields, string dates. An **entity** (or domain model) is what your app means: `Donor` with `name`, an `isEligible` rule and no JSON code. Small apps can use one class for both. When the API shape and the app's idea differ, or when two APIs feed the same screen, keep them separate and convert in the repository (section 20.18).

### Large JSON and isolates

Parsing JSON runs on the **UI isolate** (Dart's single thread, Chapter 18). A few kilobytes are fine. Parsing a 5 MB list of 20,000 donors can take long enough to drop frames. Dio's default `BackgroundTransformer` already decodes large response bodies on a background isolate. If you also convert thousands of maps into models, move that work too:

```dart
import 'dart:isolate';

Future<List<DonorDto>> parseDonors(List<dynamic> raw) {
  // Isolate.run copies `raw` to a new isolate, runs the closure, and returns the result.
  return Isolate.run(
    () => raw.map((e) => DonorDto.fromJson(e as Map<String, dynamic>)).toList(),
  );
}
```

The better fix is usually on the server: paginate (Chapter 23) so the phone never receives 20,000 rows.

> **Common mistake:** Making every field `required` and non-nullable because "the API always sends it". One day the server adds a new optional field or omits an old one, and every user on the old app version crashes in `fromJson`. Mobile apps stay installed for months without updating. Make fields nullable or give them `@Default` values unless the app truly cannot work without them, and use `unknownEnumValue` for enums.

> **In one line:** Convert JSON to typed, immutable models once at the edge of the app, generate the boilerplate with `freezed` and `json_serializable`, and be forgiving about missing fields.

## 20.18 The repository pattern

So far, providers have called `ref.watch(donorRepositoryProvider).search(filter)` without saying what a repository is. A **repository** is a class that hides **where data comes from**. The rest of the app asks for donors; the repository decides whether to call the API, read the local cache, or both, and returns clean entities or a `Failure`.

> **The problem it solved:** When widgets call Dio directly, the same screen mixes layout, URLs, JSON keys, error handling and caching rules. Swapping the API version, adding an offline cache or writing a test means editing the widget. The repository idea comes from **Domain-Driven Design** (Eric Evans, 2003) and Martin Fowler's patterns of enterprise application architecture: give the business logic a collection-like interface to its data, and keep storage details behind it. Google's own Flutter architecture guide recommends the same split into a UI layer and a data layer made of repositories and services.

```text
 Widget (DonorSearchScreen)
    │  ref.watch(donorSearchControllerProvider(filter))
    ▼
 Controller / AsyncNotifier            application layer
    │  repo.search(filter)
    ▼
 DonorRepository (interface)           domain layer
    │  implemented by
    ▼
 DonorRepositoryImpl                   data layer
    │            │
    ▼            ▼
 DonorApi     DonorCache
 (Dio)        (sqflite)
    │            │
    ▼            ▼
 NestJS API   on-device database
```

### Data sources

A **data source** talks to exactly one thing: the REST API, the database, secure storage. It knows URLs and JSON, and returns DTOs.

```dart
// lib/features/donor_search/data/donor_api.dart
import 'package:dio/dio.dart';
import 'dtos/donor_dto.dart';

class DonorApi {
  DonorApi(this._dio);
  final Dio _dio;

  Future<List<DonorDto>> search({
    required String bloodGroup,
    required double lat,
    required double lng,
    required int radiusKm,
    required bool onlyEligible,
    CancelToken? cancelToken,
  }) async {
    final res = await _dio.get<Map<String, dynamic>>(
      '/donors/search',
      queryParameters: {
        'bloodGroup': bloodGroup,
        'lat': lat,
        'lng': lng,
        'radiusKm': radiusKm,
        'onlyEligible': onlyEligible,
      },
      cancelToken: cancelToken,
    );
    // NestJS returns { "data": [...], "meta": { "total": 12 } }
    final list = res.data!['data'] as List<dynamic>;
    return list.map((e) => DonorDto.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<DonorDto> getById(String id, {CancelToken? cancelToken}) async {
    final res = await _dio.get<Map<String, dynamic>>('/donors/$id', cancelToken: cancelToken);
    return DonorDto.fromJson(res.data!);
  }
}
```

### The repository interface and implementation

The **interface** says what the app can ask for, in the app's own language. It has no Dio, no JSON, no SQL.

```dart
// lib/features/donor_search/domain/donor_repository.dart
import 'package:dio/dio.dart' show CancelToken;
import 'donor.dart';
import 'search_filter.dart';

abstract interface class DonorRepository {
  /// Throws a [Failure] (section 20.15) on error.
  Future<List<Donor>> search(SearchFilter filter, {CancelToken? cancelToken});
  Future<Donor> getById(String id, {CancelToken? cancelToken});
}
```

`abstract interface class` (Dart 3 class modifiers, Chapter 18) means other libraries can implement it but not extend it, which is exactly what a contract should allow. (Importing only `CancelToken` from Dio is a small, pragmatic leak; strict teams wrap it in their own type.)

The **implementation** combines data sources, maps DTOs to entities and maps errors to failures:

```dart
// lib/features/donor_search/data/donor_repository_impl.dart
import 'package:dio/dio.dart';
import '../../../core/errors/failure.dart';
import '../domain/donor.dart';
import '../domain/donor_repository.dart';
import '../domain/search_filter.dart';
import 'donor_api.dart';
import 'dtos/donor_dto.dart';

class DonorRepositoryImpl implements DonorRepository {
  DonorRepositoryImpl(this._api);
  final DonorApi _api;

  @override
  Future<List<Donor>> search(SearchFilter filter, {CancelToken? cancelToken}) async {
    try {
      final dtos = await _api.search(
        bloodGroup: filter.bloodGroup,
        lat: filter.lat,
        lng: filter.lng,
        radiusKm: filter.radiusKm,
        onlyEligible: filter.onlyEligible,
        cancelToken: cancelToken,
      );
      return dtos.map((d) => d.toEntity()).toList();
    } on DioException catch (e) {
      throw mapDioException(e); // section 20.15: widgets only ever see Failure types
    }
  }

  @override
  Future<Donor> getById(String id, {CancelToken? cancelToken}) async {
    try {
      return (await _api.getById(id, cancelToken: cancelToken)).toEntity();
    } on DioException catch (e) {
      throw mapDioException(e);
    }
  }
}

// The DTO -> entity mapping lives in the data layer, next to the DTO.
extension DonorDtoMapper on DonorDto {
  Donor toEntity() => Donor(
        id: id,
        name: fullName, // the API calls it fullName; the app calls it name
        bloodGroup: bloodGroup,
        distanceKm: distanceKm,
        isAvailable: isAvailable,
        lastDonationAt: lastDonationAt,
      );
}
```

### Wiring with Riverpod

```dart
// lib/features/donor_search/data/donor_providers.dart
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'donor_providers.g.dart';

@riverpod
DonorApi donorApi(Ref ref) => DonorApi(ref.watch(dioProvider));

@riverpod
DonorRepository donorRepository(Ref ref) => DonorRepositoryImpl(ref.watch(donorApiProvider));
```

This replaces the simpler `DonorRepository(ref.watch(dioProvider))` from section 20.7: the provider's **type** is now the interface, so a test can override it with any class that implements `DonorRepository`, exactly as `FakeDonorRepository` did in section 20.8.

> **Difference:** **repository vs data source (service).** A **data source** wraps one external system and speaks its language (URLs, JSON, SQL rows). A **repository** speaks the app's language (`Donor`, `SearchFilter`, `Failure`), may combine several data sources (API plus cache), and owns policies such as "show the cache, then refresh". Widgets and controllers depend on repositories, never on data sources.

> **Common mistake:** A repository that returns `Response`, `Map<String, dynamic>` or throws `DioException`. Then the "hidden" HTTP details leak into every controller, and switching to a cache or GraphQL breaks them all. A repository's method signatures should compile without importing Dio (apart from a cancel token, if you choose).

> **Tip:** Some teams return a `Result<T>` type (`Success(value)` or `Error(failure)`, a sealed class) instead of throwing. Riverpod's `AsyncValue` already captures thrown errors as `AsyncError`, so throwing a `Failure` and letting `AsyncNotifier` catch it is simpler with Riverpod. Pick one approach per project.

> **In one line:** A repository hides where data comes from behind an interface written in the app's own terms, so the UI never knows about Dio, JSON or SQL.

## 20.19 Local storage and offline caching

Phones lose signal in lifts, basements and hospital wards. A good app keeps working: it remembers settings, keeps the user logged in, shows the last known data and tells the user it is offline. All of that needs **local storage**, data saved on the device that survives the app being closed.

> **Analogy:** Back in the hospital, local storage is the basement **filing cabinet**. Some drawers are for sticky notes (settings), one drawer is a locked safe (tokens), and one is a proper indexed archive (a database). You choose the drawer by how sensitive and how structured the paper is.

### The three kinds of local data

| Kind | Examples in BloodBridge | Where it goes |
|---|---|---|
| Small preferences | Theme, last blood group searched, onboarding seen | `shared_preferences` |
| Secrets | Access token, refresh token | `flutter_secure_storage` |
| Structured data | Cached donor lists, my donations, offline outbox | A database: Drift, sqflite, Hive CE, Isar, ObjectBox |

### `shared_preferences`: small key-value settings

`shared_preferences` wraps `NSUserDefaults` on iOS and macOS, DataStore Preferences or `SharedPreferences` on Android, and `localStorage` on the web. It stores `int`, `double`, `bool`, `String` and `List<String>`.

```bash
flutter pub add shared_preferences
```

The package now has three APIs. The original `SharedPreferences` class is legacy and will be deprecated; new code should use **`SharedPreferencesAsync`** (every call goes to the platform) or **`SharedPreferencesWithCache`** (loads once, then synchronous reads).

```dart
// lib/core/storage/preferences.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

// Created in main() before runApp, then injected with an override (below).
final preferencesProvider = Provider<SharedPreferencesWithCache>(
  (ref) => throw UnimplementedError('preferencesProvider must be overridden in main()'),
);

class AppPreferences {
  AppPreferences(this._prefs);
  final SharedPreferencesWithCache _prefs;

  static const keys = {'lastBloodGroup', 'onboardingDone', 'themeMode'};

  String get lastBloodGroup => _prefs.getString('lastBloodGroup') ?? 'O+';
  Future<void> setLastBloodGroup(String g) => _prefs.setString('lastBloodGroup', g);

  bool get onboardingDone => _prefs.getBool('onboardingDone') ?? false;
  Future<void> completeOnboarding() => _prefs.setBool('onboardingDone', true);
}

final appPreferencesProvider =
    Provider<AppPreferences>((ref) => AppPreferences(ref.watch(preferencesProvider)));
```

```dart
// lib/main.dart
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized(); // plugins need the binding before runApp

  final prefs = await SharedPreferencesWithCache.create(
    cacheOptions: const SharedPreferencesWithCacheOptions(allowList: AppPreferences.keys),
  );

  runApp(
    ProviderScope(
      overrides: [preferencesProvider.overrideWithValue(prefs)], // inject the real instance
      child: const BloodBridgeApp(),
    ),
  );
}
```

The "throw, then override in `main`" pattern is the standard Riverpod way to provide something that must be created asynchronously before the first frame. Tests override it with an in-memory fake.

> **Warning:** `shared_preferences` is **not encrypted** and, as its documentation states, a write is not guaranteed to reach disk before the call returns. Never store tokens, passwords, CNIC numbers or health data in it, and never use it as a database for critical data.

### `flutter_secure_storage`: secrets

`flutter_secure_storage` stores values in the **Keychain** on iOS and macOS and in storage encrypted with keys from the **Android Keystore** on Android. On the web it uses the browser's storage with Web Crypto encryption, which is much weaker because any script on the page can reach it.

```bash
flutter pub add flutter_secure_storage
```

You already saw the `TokenStorage` wrapper in section 20.14. The API is just `write`, `read`, `delete`, `deleteAll` and `readAll`, all asynchronous, all `String` values. Store small secrets only: each read is a platform call and can take several milliseconds.

> **Difference:** **`shared_preferences` vs `flutter_secure_storage`.** Both are key-value stores. `shared_preferences` is plain, fast and fine for settings; anyone with access to a rooted phone or a device backup can read it. `flutter_secure_storage` encrypts values with hardware-backed keys; it is slower and only suitable for small strings. Settings go in preferences; tokens and anything that identifies or authenticates the user go in secure storage.

> **Common mistake:** Forgetting that iOS keeps Keychain items **after the app is uninstalled**. A user deletes and reinstalls BloodBridge and is silently logged in with the old refresh token, or worse, sees another family member's account on a shared phone. Store an "installed" flag in `shared_preferences` (which is deleted on uninstall); on first launch, if the flag is missing, call `deleteAll()` on secure storage, then set the flag.

### Choosing a local database

| Option | Type | Query style | Code generation | Notes |
|---|---|---|---|---|
| `sqflite` | SQLite | Raw SQL strings | No | Mature, simple, mobile and macOS only (desktop via `sqflite_common_ffi`) |
| Drift | SQLite | Type-safe Dart or SQL, streams | Yes | Migrations, reactive queries, all platforms including web; the most complete |
| Hive CE | Key-value boxes (NoSQL) | Get/put by key | Optional | Fast and simple; `hive_ce` is the maintained community fork of the original Hive |
| Isar | Embedded NoSQL | Typed query builder | Yes | Fast; the original author stopped maintaining it, a community fork continues |
| ObjectBox | Embedded object database | Typed query builder | Yes | Very fast, has a commercial sync product |

How to choose:

- Relational data, joins, migrations, and you already know SQL from Chapter 28: **Drift**, or **sqflite** for a few simple tables.
- A cache of JSON blobs by key, no queries: **Hive CE** or a single sqflite table.
- Check the package's last release date and open issues before you commit to it. Local databases are hard to replace later because users' data lives in them.

> **Difference:** **SQL databases (Drift, sqflite) vs NoSQL stores (Hive CE, Isar, ObjectBox).** SQLite stores rows in tables with a fixed schema, supports joins and transactions, and needs explicit migrations when the schema changes. NoSQL stores save whole objects by key or collection; they are quicker to start with, but complex queries and relationships are harder. Pick SQL when the data has relationships (donors, donations, hospitals); pick a key-value store for caches and simple objects.

### Caching strategies

A **cache** is a local copy of remote data. The question is when to use the copy and when to ask the server.

| Strategy | How it works | Good for |
|---|---|---|
| Network-first | Try the API; on failure, fall back to the cache | Data that must be fresh: blood requests |
| Cache-first | Use the cache if present and not expired; otherwise the API | Rarely changing data: hospitals, blood group list |
| Stale-while-revalidate | Show the cache **immediately**, fetch in the background, then replace | Lists the user opens often: nearby donors, my donations |
| Cache-only (offline mode) | Never call the API | Airplane mode, and as the final fallback |

```text
Stale-while-revalidate, as the user sees it

  t = 0 ms     open screen ──▶ cache hit ──▶ show 8 donors  (labelled
                                                            "updated 2 h ago")
  t = 0 ms     ...and at the same time ──▶ GET /donors/search
  t = 600 ms   API returns 9 donors ──▶ save to cache ──▶ show 9 donors
  offline?     API fails ──▶ keep the 8 cached donors + "You are offline"
```

### A small cache with sqflite

This cache stores each search result as a JSON string, keyed by the search parameters. It is simple, fast enough for a few hundred entries, and needs no code generation.

```bash
flutter pub add sqflite path
```

```dart
// lib/features/donor_search/data/donor_cache.dart
import 'dart:convert';
import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';
import 'dtos/donor_dto.dart';

class CachedDonors {
  const CachedDonors(this.donors, this.savedAt);
  final List<DonorDto> donors;
  final DateTime savedAt;
}

class DonorCache {
  DonorCache._(this._db);
  final Database _db;

  static Future<DonorCache> open() async {
    final dir = await getDatabasesPath();
    final db = await openDatabase(
      p.join(dir, 'bloodbridge_cache.db'),
      version: 1,
      onCreate: (db, version) => db.execute('''
        CREATE TABLE donor_search_cache (
          cache_key  TEXT PRIMARY KEY,   -- e.g. "O+|31.52|74.35|10|true"
          json       TEXT NOT NULL,      -- the list of donors as JSON
          saved_at   INTEGER NOT NULL    -- milliseconds since epoch
        )
      '''),
      // onUpgrade: (db, oldVersion, newVersion) => ...  // add when version becomes 2
    );
    return DonorCache._(db);
  }

  Future<void> save(String key, List<DonorDto> donors) async {
    await _db.insert(
      'donor_search_cache',
      {
        'cache_key': key,
        'json': jsonEncode(donors.map((d) => d.toJson()).toList()),
        'saved_at': DateTime.now().millisecondsSinceEpoch,
      },
      conflictAlgorithm: ConflictAlgorithm.replace, // upsert: overwrite the old entry
    );
  }

  Future<CachedDonors?> read(String key) async {
    // ? placeholders: sqflite escapes the value. Never interpolate into SQL (Chapter 28).
    final rows = await _db.query(
      'donor_search_cache',
      where: 'cache_key = ?',
      whereArgs: [key],
      limit: 1,
    );
    if (rows.isEmpty) return null;
    final list = jsonDecode(rows.first['json']! as String) as List<dynamic>;
    return CachedDonors(
      list.map((e) => DonorDto.fromJson(e as Map<String, dynamic>)).toList(),
      DateTime.fromMillisecondsSinceEpoch(rows.first['saved_at']! as int),
    );
  }

  Future<void> clear() => _db.delete('donor_search_cache'); // call on logout
}
```

Like the preferences, open it in `main()` and inject it with an override:

```dart
final donorCacheProvider = Provider<DonorCache>((ref) => throw UnimplementedError());

// in main():
final cache = await DonorCache.open();
// ProviderScope(overrides: [donorCacheProvider.overrideWithValue(cache), ...])
```

### Knowing whether you are online

`connectivity_plus` reports the **network type** (Wi-Fi, mobile, none), not whether the internet actually works. A phone on hotel Wi-Fi with a login page reports "wifi" but cannot reach your API.

```bash
flutter pub add connectivity_plus
```

```dart
import 'package:connectivity_plus/connectivity_plus.dart';

// Emits true/false whenever the network type changes.
final networkAvailableProvider = StreamProvider<bool>((ref) {
  return Connectivity().onConnectivityChanged.map(
        (results) => !results.contains(ConnectivityResult.none), // a List since v6
      );
});
```

Use it to show an "offline" banner and to retry when the network returns, but treat the **actual request result** as the truth: a `NetworkFailure` from Dio means offline, whatever `connectivity_plus` says.

> **Common mistake:** Caching personal data and never clearing it. After logout, the next person to use the phone opens BloodBridge and sees the previous user's donation history from the cache. On logout, clear the token storage, the database caches and any user-specific preferences, then `ref.invalidate` the user-scoped providers.

> **Real-world example:** **NOX**, the live monitoring app, is used by field staff who drive through areas with no signal. GPS points are written first to a local Drift table called an **outbox**, each with a unique client-generated id. A background task sends unsent rows in batches when the network returns, and the NestJS API ignores ids it has already stored, so a retry never creates duplicate points. The map screen reads from the local table, so it keeps working offline.

> **In one line:** Settings go in `shared_preferences`, secrets in `flutter_secure_storage`, structured data in a real database, and the repository decides when the cache or the network wins.

> **From the past:** In 2000 **D. Richard Hipp** was writing software for a US Navy ship and needed a database that worked without a separate database server to install and manage. He wrote **SQLite**, a full SQL database stored in one ordinary file and run as a library inside the program. He placed it in the public domain. Android and iOS both include SQLite, and it became one of the most widely deployed pieces of software in the world. The `sqflite` package and the Drift library in this section run on top of it. The lesson for you: offline data on a phone is real SQL, so the database skills from Part V apply on mobile too.

> **Looking ahead:** A group of tools often called **local-first** or **sync engines**, such as PowerSync and ElectricSQL, keep a local SQLite database on the device in sync with a server database such as PostgreSQL. The app reads and writes locally, so screens are instant and work offline, and the tool sends changes in the background. Expect more mobile apps to use this model instead of hand-written cache code, especially apps used in places with weak networks. Expect conflict handling, when two devices change the same row, to remain the hard part. What to learn now: understand the caching strategies in this section and think about which data can be edited offline and how conflicts should be resolved.

## 20.20 Real-time updates with `socket_io_client`

HTTP is request and response: the app asks, the server answers. Some data cannot wait to be asked for. A new urgent O- request at a hospital 3 km away should appear **now**, not when the donor pulls to refresh. Chapter 25 builds the NestJS side with **Socket.IO**: a persistent connection (WebSocket, with fallbacks) over which both sides can send named **events** at any time. On Flutter, the client is the `socket_io_client` package.

> **The problem it solved:** Before WebSockets, apps faked real time with **polling** (ask the server every few seconds), which wastes battery and data and is still late. The WebSocket protocol (standardised in 2011) gave browsers and apps a two-way connection. **Socket.IO**, created by Guillermo Rauch in 2010, added what raw WebSockets lack: automatic reconnection, named events, acknowledgements, rooms and fallbacks. `socket_io_client` is a community port of the official JavaScript client to Dart, so a Flutter app can talk to the same NestJS gateway as the Next.js dashboard.

```bash
flutter pub add socket_io_client
```

Version 3.x of the Dart client works with Socket.IO server versions 3 and 4, which is what current NestJS uses.

### Connecting

```dart
import 'package:socket_io_client/socket_io_client.dart' as io;

final socket = io.io(
  'https://api.bloodbridge.app', // server origin; NOT the /api/v1 REST prefix
  io.OptionBuilder()
      .setTransports(['websocket'])        // required on Flutter mobile and desktop
      .setAuth({'token': accessToken})     // arrives in client.handshake.auth on the server
      .disableAutoConnect()                // we call connect() ourselves
      .enableForceNew()                    // do not reuse a cached socket (see below)
      .enableReconnection()
      .setReconnectionDelay(1000)          // first retry after 1 s, then backs off
      .setReconnectionDelayMax(10000)      // never wait more than 10 s
      .build(),
);

socket.onConnect((_) => print('connected: ${socket.id}'));
socket.onConnectError((err) => print('connect error: $err'));
socket.onDisconnect((reason) => print('disconnected: $reason'));
socket.connect();
```

On the NestJS side (Chapter 25), the gateway reads `client.handshake.auth.token`, verifies the JWT, and disconnects the socket if it is invalid. The client sends the token in the **handshake**, not as a query parameter, so it does not end up in server access logs.

> **Common mistake:** Leaving out `setTransports(['websocket'])`. The Dart client on mobile can only use real WebSockets, not the HTTP long-polling transport the server tries first, so the connection silently never opens. Always set it for Android, iOS and desktop.

> **Common mistake:** Creating the socket again for the same host with a new token and finding that the old token is still used. The Dart client **caches sockets by scheme, host and port** and returns the existing one, ignoring the new options. Use `enableForceNew()` when you create a fresh socket per login, and call `dispose()` on the old one.

### Events, emits and acknowledgements

```dart
// Listen for a named event. `data` is the decoded JSON payload (a Map or a List).
socket.on('request.created', (data) {
  final map = Map<String, dynamic>.from(data as Map);
  final event = RealtimeEvent.fromJson({...map, 'type': 'request.created'});
  print(event);
});

// Send an event.
socket.emit('donor.location', {'lat': 31.52, 'lng': 74.35});

// Send and wait for the server's reply (an acknowledgement).
socket.emitWithAck('requests.join', {'city': 'Lahore'}, ack: (response) {
  print('joined: $response'); // whatever the gateway handler returned
});

// Stop listening (for example when a screen closes).
socket.off('request.created');
```

| Socket.IO concept | Meaning |
|---|---|
| Event | A named message, such as `request.created` |
| `emit` | Send an event |
| Acknowledgement | A reply to one specific emit, like a mini request/response |
| Room | A server-side group of sockets; the server emits to everyone in a room (`city:lahore`, `group:O-`) |
| Namespace | A separate channel on the same connection, such as `/alerts`; created with `io.io('https://host/alerts', ...)` |

The client cannot join a room itself. It asks the server (an emit such as `requests.join`), and the gateway calls `client.join('city:lahore')` after checking the user is allowed.

### A socket service for Riverpod

Widgets should not touch the socket directly. Wrap it in a service that exposes **Dart streams**, so Riverpod's `StreamProvider` and `AsyncNotifier` can use it.

```dart
// lib/core/realtime/socket_service.dart
import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'realtime_event.dart';

class SocketService {
  SocketService({required String url, required String token}) {
    _socket = io.io(
      url,
      io.OptionBuilder()
          .setTransports(['websocket'])
          .setAuth({'token': token})
          .disableAutoConnect()
          .enableForceNew()
          .build(),
    );

    _socket
      ..onConnect((_) => _connection.add(true))
      ..onDisconnect((_) => _connection.add(false))
      ..onConnectError((_) => _connection.add(false));

    // Turn each server event name into a typed RealtimeEvent on one stream.
    for (final name in const ['request.created', 'donor.availability']) {
      _socket.on(name, (data) {
        try {
          final map = Map<String, dynamic>.from(data as Map);
          _events.add(RealtimeEvent.fromJson({...map, 'type': name}));
        } catch (e) {
          // A malformed payload must not crash the app; log it instead.
        }
      });
    }
    _socket.connect();
  }

  late final io.Socket _socket;
  final _events = StreamController<RealtimeEvent>.broadcast(); // many listeners allowed
  final _connection = StreamController<bool>.broadcast();

  Stream<RealtimeEvent> get events => _events.stream;
  Stream<bool> get connectionChanges => _connection.stream;

  void joinCity(String city) => _socket.emit('requests.join', {'city': city});

  void dispose() {
    _socket.dispose(); // disconnect and remove all listeners
    _events.close();
    _connection.close();
  }
}

final socketServiceProvider = Provider<SocketService>((ref) {
  final config = ref.watch(appConfigProvider);
  // Rebuilds (and disposes the old socket) whenever the logged-in user changes.
  final token = ref.watch(authControllerProvider.select((a) => a.value?.accessToken));
  if (token == null) throw const UnauthorizedFailure();

  final service = SocketService(url: config.socketUrl, token: token);
  ref.onDispose(service.dispose); // logout = socket closed
  return service;
});

final realtimeEventsProvider = StreamProvider<RealtimeEvent>((ref) {
  return ref.watch(socketServiceProvider).events;
});
```

This is the `socketServiceProvider` that the `socketStatusProvider` in section 20.5 watched. Because it watches only the access token in the auth state (with `select`, section 20.6), it reconnects when that token changes (login, logout, refresh) and at no other time.

> **Difference:** **`StreamController()` vs `StreamController.broadcast()`.** A normal (single-subscription) stream allows exactly one listener and buffers events until someone listens. A broadcast stream allows many listeners and drops events nobody is listening to. Socket events are shared by several providers and screens, so use broadcast, and accept that events sent while nobody listens are lost (refetch on reconnect to catch up).

### Merging live events into fetched data

The usual pattern: **load** the list over HTTP, then **patch** it with live events. A `ref.listen` inside the notifier's `build` does that.

```dart
@riverpod
class OpenRequests extends _$OpenRequests {
  @override
  Future<List<BloodRequest>> build() async {
    // When a new request arrives over the socket, add it to the top of the list.
    ref.listen(realtimeEventsProvider, (_, next) {
      final event = next.value;
      if (event is RequestCreated && state.hasValue) {
        state = AsyncData([BloodRequest.fromEvent(event), ...state.value!]);
      }
    });
    return ref.watch(requestRepositoryProvider).openRequests(); // the HTTP snapshot
  }
}
```

### Reconnection and the app lifecycle

- Socket.IO reconnects automatically after a network drop. Events sent while the phone was disconnected are **not** replayed, so refetch the HTTP snapshot on every reconnect (listen to `connectionChanges` and call `ref.invalidate`).
- When the app goes to the background, the operating system will soon suspend it and the socket dies anyway. Disconnect deliberately on `AppLifecycleState.paused` and reconnect on `resumed` (Flutter's `AppLifecycleListener` gives you both callbacks). For alerts while the app is closed, use push notifications (Firebase Cloud Messaging, Chapter 21), not sockets.
- If the access token expires during a long session, the server rejects the next reconnection with a `connect_error`. The provider above watches the token held in the auth state, so the clean fix is to have the auth controller update that token whenever the Dio interceptor (section 20.14) saves a refreshed pair. The provider then builds a new socket on its own. Without that link, listen for `connect_error` and call `ref.invalidate(socketServiceProvider)` after refreshing.

> **Difference:** **Socket.IO vs push notifications (FCM).** A socket delivers events instantly, but only while the app is open and connected. FCM delivers through Google's and Apple's push services even when the app is closed, but with no guarantee of timing and only small payloads. BloodBridge uses both: FCM wakes up eligible donors within 10 km about an urgent request, and the socket keeps the open requests screen live while it is on screen.

> **Real-world example:** In **NOX**, the supervisor's Flutter app joins a room per region. Each field device emits `device.location` every few seconds; the NestJS gateway saves it and broadcasts to the region room, and the supervisor's map moves the marker. The "remote lock" command travels the other way with `emitWithAck`, and the button shows "Locked" only when the device acknowledges.

> **In one line:** Wrap `socket_io_client` in a service that exposes typed broadcast streams, rebuild it when the token changes, and patch HTTP data with live events while refetching after every reconnect.

## 20.21 Clean architecture folder structure

You now have many kinds of files: screens, widgets, notifiers, entities, repositories, DTOs, API classes, caches, the router, the Dio client. Without a rule for where each goes, a project ends up with a `utils/` folder of 80 files and a `screens/` folder nobody can navigate. **Clean architecture** is a set of rules for splitting code into **layers** so that each layer has one job and dependencies point in one direction.

> **The problem it solved:** Robert C. Martin ("Uncle Bob") described **Clean Architecture** in 2012, building on older ideas such as Alistair Cockburn's hexagonal architecture (ports and adapters). The goal: business rules should not depend on the UI framework, the database or the network library, so you can change those without rewriting the rules, and test the rules without them. In Flutter, the community version usually has four layers, as popularised by Andrea Bizzotto's Riverpod architecture articles: presentation, application, domain and data.

### The four layers

| Layer | Contains | Knows about | In BloodBridge donor search |
|---|---|---|---|
| **Presentation** | Screens, widgets, UI-only controllers | Application and domain | `DonorSearchScreen`, `DonorTile`, `FilterBar` |
| **Application** | Notifiers that run use cases and hold screen state | Domain (and repository interfaces) | `DonorSearchController`, `SearchFilterController` |
| **Domain** | Entities, value objects, business rules, repository interfaces | Nothing else in the app | `Donor`, `SearchFilter`, `isEligible`, `DonorRepository` |
| **Data** | DTOs, data sources, caches, repository implementations | Domain, plus Dio, sqflite, JSON | `DonorDto`, `DonorApi`, `DonorCache`, `DonorRepositoryImpl` |

The **dependency rule**: arrows point inward, toward the domain.

```text
 presentation ──▶ application ──▶ domain ◀── data
   (widgets)       (notifiers)    (entities,  (DTOs, Dio,
                                   rules,      sqflite,
                                   interfaces) repo impls)

 domain imports nothing from the other layers.
 data implements the interfaces that domain defines.
 Riverpod providers connect data to application at runtime.
```

### Feature-first folders

Group by **feature** first, then by layer inside each feature. Code shared by several features goes in `core/`.

```text
lib/
├── main.dart                      entry point: storage, ProviderScope, runApp
├── app/
│   ├── app.dart                   MaterialApp.router, theme
│   ├── router.dart                GoRouter + redirects (section 20.12)
│   └── config/
│       └── app_config.dart        values from --dart-define (section 20.22)
├── core/                          shared by every feature
│   ├── network/                   dio_provider.dart, auth_interceptor.dart
│   ├── errors/                    failure.dart, mapDioException
│   ├── storage/                   preferences.dart, token_storage.dart
│   ├── realtime/                  socket_service.dart, realtime_event.dart
│   └── widgets/                   ErrorView, LoadingView, OfflineBanner
└── features/
    ├── auth/
    │   ├── presentation/          login_screen.dart, register_screen.dart
    │   ├── application/           auth_controller.dart
    │   ├── domain/                app_user.dart, auth_repository.dart
    │   └── data/                  auth_api.dart, auth_repository_impl.dart
    ├── donor_search/
    │   ├── presentation/          donor_search_screen.dart, widgets/
    │   ├── application/           donor_search_controller.dart
    │   ├── domain/                donor.dart, search_filter.dart,
    │   │                          donor_repository.dart
    │   └── data/                  dtos/, donor_api.dart, donor_cache.dart,
    │                              donor_repository_impl.dart,
    │                              donor_providers.dart
    └── requests/
        └── ...                    same four folders

test/                              mirrors lib/
└── features/donor_search/
    ├── application/donor_search_controller_test.dart
    ├── data/donor_repository_impl_test.dart
    └── presentation/donor_search_screen_test.dart
```

> **Difference:** **feature-first vs layer-first.** Layer-first puts all screens in `lib/screens/`, all models in `lib/models/`, all services in `lib/services/`. It looks tidy for five screens, but one feature change touches four distant folders, and deleting a feature means hunting through all of them. Feature-first keeps everything for "donor search" in one folder, so a feature can be understood, tested, moved or deleted as a unit. Use feature-first for any app that will grow beyond a handful of screens.

### Rules that keep it clean

- Widgets never import `package:dio`, `package:sqflite` or a DTO. If a widget file imports something from `data/`, the layering is broken.
- The domain folder has no Flutter imports at all. `Donor.isEligible` can be tested with plain `dart test`.
- One feature does not reach into another feature's `data/` folder. If `requests` needs donors, it depends on the `DonorRepository` interface from `donor_search/domain`, or the shared piece moves to `core/`.
- Providers live next to what they provide: repository providers in `data/`, controller providers in `application/`.

You can enforce the first rule automatically with a custom lint or a simple CI check:

```bash
# Fail if any presentation file imports Dio or a data-layer file.
! grep -rnE "package:dio|/data/" lib/features/*/presentation/
```

> **Common mistake:** Applying every layer, use-case class and mapper to a three-screen app because a tutorial did. Clean architecture costs files and indirection. For a small feature with one API call, a DTO that doubles as the entity and no separate use-case classes is fine. Add layers when a real need appears: a second data source, shared business rules, or tests that are painful to write.

> **Note:** Some Flutter teams add a **use case** class per action (`SearchDonors`, `RequestBlood`) between application and domain. With Riverpod, a notifier method usually plays that role. Add explicit use cases when the same business action is triggered from several screens.

> **In one line:** Organise by feature, split each feature into presentation, application, domain and data, and let every dependency point toward the domain.

## 20.22 Environment configuration: `--dart-define` and flavors

BloodBridge talks to at least three backends: your laptop during development, a staging server for testers, and production. Each has a different API URL, Socket.IO URL, Firebase project and Google Maps key. Hard-coding them means editing code before every build, and sooner or later someone ships a release pointing at `localhost`.

### `--dart-define`: compile-time values

`--dart-define=NAME=value` passes a value to the Dart compiler. The code reads it with `String.fromEnvironment`, `int.fromEnvironment` or `bool.fromEnvironment`, which must be called as **`const`**.

```dart
// lib/app/config/app_config.dart
import 'package:flutter/foundation.dart' show kDebugMode;

enum AppEnv { dev, staging, prod }

class AppConfig {
  const AppConfig({
    required this.env,
    required this.apiBaseUrl,
    required this.socketUrl,
    required this.logNetwork,
  });

  final AppEnv env;
  final String apiBaseUrl;
  final String socketUrl;
  final bool logNetwork;

  factory AppConfig.fromEnvironment() {
    // `const` is required: the value is baked into the compiled app.
    const env = String.fromEnvironment('APP_ENV', defaultValue: 'dev');
    const api = String.fromEnvironment('API_BASE_URL', defaultValue: 'http://10.0.2.2:3000/api/v1');
    const socket = String.fromEnvironment('SOCKET_URL', defaultValue: 'http://10.0.2.2:3000');
    const log = bool.fromEnvironment('LOG_NETWORK', defaultValue: kDebugMode);

    return AppConfig(
      env: AppEnv.values.byName(env), // throws early if APP_ENV has a typo
      apiBaseUrl: api,
      socketUrl: socket,
      logNetwork: log,
    );
  }
}
```

`appConfigProvider` (section 20.7) simply returns `AppConfig.fromEnvironment()`. Pass the values on the command line:

```bash
flutter run --dart-define=APP_ENV=dev --dart-define=API_BASE_URL=http://192.168.1.20:3000/api/v1
```

Typing that every time is error-prone, so put each environment in a JSON file and use **`--dart-define-from-file`**:

```json
{
  "APP_ENV": "staging",
  "API_BASE_URL": "https://staging-api.bloodbridge.app/api/v1",
  "SOCKET_URL": "https://staging-api.bloodbridge.app",
  "LOG_NETWORK": "true"
}
```

```bash
# config/staging.json, config/prod.json, config/dev.json
flutter run --dart-define-from-file=config/dev.json
flutter build appbundle --release --dart-define-from-file=config/prod.json
```

In VS Code, add the flag to `.vscode/launch.json` so the debugger uses it:

```json
{
  "configurations": [
    {
      "name": "BloodBridge (dev)",
      "request": "launch",
      "type": "dart",
      "args": ["--dart-define-from-file=config/dev.json"]
    }
  ]
}
```

> **Common mistake:** Calling `String.fromEnvironment('API_BASE_URL')` without `const` (for example inside a normal function as `final url = String.fromEnvironment(...)`). Outside a constant context, it is not guaranteed to see the value, and on some platforms it simply returns the default. Always write `const x = String.fromEnvironment(...)`.

> **Warning:** Values passed with `--dart-define` are **compiled into the app** and can be extracted from the APK or IPA with freely available tools. They are configuration, not secrets. A Google Maps key in the app is fine only if you restrict it to your app's package name and signing certificate in the Google Cloud console. An OpenAI key, a database password or a JWT signing secret must **never** go into a mobile app; keep them on the server (ScamShield AI calls OpenAI from FastAPI, never from Flutter).

> **Difference:** **`--dart-define` vs a `.env` file loaded at runtime.** `--dart-define` values are fixed at build time, are tree-shaken (code behind `if (env == prod)` can be removed), and need no package. Packages such as `flutter_dotenv` bundle a `.env` file as an **asset** and parse it at startup; the file sits in plain text inside the app, so it is no more secret, and it adds a startup step. Prefer `--dart-define-from-file`; keep `.env` files for the server (Chapter 22).

### Flavors: different apps from one codebase

`--dart-define` changes **Dart** values. Some things live in the **native** projects: the app id (`app.bloodbridge` vs `app.bloodbridge.dev`), the app name on the home screen, the icon, and the Firebase config files. A **flavor** (Android calls it a **product flavor**, iOS uses a **scheme** plus build configurations) builds a different native app from the same code, so testers can install "BloodBridge Dev" next to the real "BloodBridge".

Android, in `android/app/build.gradle.kts`:

```text
android {
    // ...
    flavorDimensions += "env"
    productFlavors {
        create("dev") {
            dimension = "env"
            applicationIdSuffix = ".dev"            // app.bloodbridge.dev
            resValue("string", "app_name", "BloodBridge Dev")
        }
        create("staging") {
            dimension = "env"
            applicationIdSuffix = ".staging"
            resValue("string", "app_name", "BloodBridge Staging")
        }
        create("prod") {
            dimension = "env"                       // app.bloodbridge
            resValue("string", "app_name", "BloodBridge")
        }
    }
}
```

Then use `android:label="@string/app_name"` in `AndroidManifest.xml`. Each flavor can have its own files in `android/app/src/dev/`, `src/staging/` and `src/prod/`, which is where each Firebase project's `google-services.json` goes, so dev push notifications never reach real donors.

On iOS, you create one **scheme** per flavor in Xcode (named exactly `dev`, `staging`, `prod`) and matching build configurations such as `Debug-dev` and `Release-prod`, each with its own bundle identifier and display name. The Flutter documentation's "Set up flavors for iOS and macOS" page walks through the Xcode steps.

Run and build with both flags together: the flavor picks the native app, the define file picks the Dart config.

```bash
flutter run --flavor dev --dart-define-from-file=config/dev.json
flutter build appbundle --flavor prod --release --dart-define-from-file=config/prod.json
flutter build ipa --flavor prod --release --dart-define-from-file=config/prod.json
```

Dart code can read the current flavor name through `appFlavor` from `package:flutter/services.dart` (it is `null` when no flavor was given), which is handy for showing a "DEV" ribbon:

```dart
import 'package:flutter/services.dart' show appFlavor;

final showDevBanner = appFlavor != null && appFlavor != 'prod';
```

> **Difference:** **flavors vs `--dart-define`.** A flavor changes the **native app**: id, name, icon, signing, native config files such as `google-services.json`. `--dart-define` changes **Dart constants**: URLs, feature flags, log levels. Small apps can live with `--dart-define` only. As soon as you need dev and prod installed side by side, or separate Firebase projects, add flavors and use both.

> **Real-world example:** BloodBridge's CI pipeline (Chapter 34) builds `--flavor staging --dart-define-from-file=config/staging.json` on every merge to `main` and uploads it to Firebase App Distribution for testers, and builds `--flavor prod` with `config/prod.json` only from release tags. Because the dev and staging apps have different ids and Firebase projects, a tester's test blood request can never trigger a push notification to a real donor.

> **In one line:** Use `--dart-define-from-file` for Dart settings per environment, flavors for native differences such as app id and Firebase config, and never put a real secret in either.

## 20.23 Putting it all together: the BloodBridge donor search feature

Now you build the feature the whole chapter has been pointing at. A logged-in user picks a blood group and a radius; the app shows eligible donors nearby, sorted by distance. It shows cached results instantly, refreshes from the API, keeps working offline, updates a donor's availability live over Socket.IO, and opens a donor's profile through GoRouter.

### What happens, end to end

```text
 User taps "O-" and drags radius to 15 km
        │
        ▼
 SearchFilterController.state = SearchFilter(O-, 15 km, lat, lng)
        │  (FilterBar and the result list both watch it)
        ▼
 donorSearchControllerProvider(filter)     one instance per filter
        │  build() returns repo.watchSearch(filter)
        ▼
 DonorRepositoryImpl.watchSearch
        │ 1. read sqflite cache ──▶ yield cached result (instant)
        │ 2. GET /donors/search ──▶ save to cache ──▶ yield fresh
        │ 3. offline? keep cached result; no cache? throw Failure
        ▼
 AsyncValue<DonorSearchResult> ──▶ DonorSearchScreen redraws
        ▲
        │ socket event "donor.availability" patches one donor
 SocketService (Socket.IO) ◀──── NestJS gateway
```

### The API contract

Agree on the contract with the backend first (Chapters 23 and 24 build this endpoint in NestJS, with PostGIS or a distance query in PostgreSQL).

```text
GET /api/v1/donors/search?bloodGroup=O-&lat=31.5204&lng=74.3587
    &radiusKm=15&onlyEligible=true
Authorization: Bearer eyJhbGciOi...

200 OK
Content-Type: application/json

{
  "data": [
    { "id": "d_17", "fullName": "Hina Akhtar", "bloodGroup": "O-",
      "distanceKm": 2.4, "isAvailable": true,
      "lastDonationAt": "2026-05-02T08:00:00.000Z" }
  ],
  "meta": { "total": 1 }
}

400 Bad Request   { "statusCode": 400, "message": ["radiusKm must not be
                    greater than 50"], "error": "Bad Request" }
401 Unauthorized  token missing or expired (the interceptor refreshes)
```

On the server, the query is validated with a DTO such as this one, so a bad radius is rejected before any SQL runs:

```typescript
// NestJS: src/donors/dto/search-donors.dto.ts (Chapter 23)
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsLatitude, IsLongitude, IsOptional, Max, Min } from 'class-validator';

export class SearchDonorsDto {
  @IsIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
  bloodGroup!: string;

  @Type(() => Number) @IsLatitude() lat!: number;
  @Type(() => Number) @IsLongitude() lng!: number;

  @Type(() => Number) @Min(1) @Max(50) radiusKm = 10;

  // Query strings are text: turn "true"/"false" into a real boolean.
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  onlyEligible = true;
}
```

> **Warning:** Do not use `@Type(() => Boolean)` for boolean query parameters. Dio sends `onlyEligible=false` as the text `"false"`, and `Boolean("false")` is `true` in JavaScript because every non-empty string is truthy. The filter would silently stop working, which in BloodBridge means contacting donors who gave blood last week. Compare the string explicitly with `@Transform`, as above.

### The files you will create

```text
lib/features/donor_search/
├── domain/
│   ├── donor.dart                   Donor entity + isEligible (section 20.17)
│   ├── search_filter.dart           SearchFilter (freezed) + cacheKey
│   ├── donor_search_result.dart     donors + fromCache + savedAt
│   └── donor_repository.dart        the interface
├── data/
│   ├── dtos/donor_dto.dart          DonorDto (section 20.17)
│   ├── donor_api.dart               Dio calls (section 20.18)
│   ├── donor_cache.dart             sqflite cache (section 20.19)
│   ├── donor_repository_impl.dart   cache + API + error mapping
│   └── donor_providers.dart         donorApiProvider, donorRepositoryProvider
├── application/
│   ├── search_filter_controller.dart
│   ├── current_position.dart
│   └── donor_search_controller.dart
└── presentation/
    ├── donor_search_screen.dart
    └── widgets/
        ├── filter_bar.dart
        └── donor_tile.dart
```

Install everything the feature needs in one go:

```bash
flutter pub add flutter_riverpod riverpod_annotation dio freezed_annotation json_annotation \
  shared_preferences flutter_secure_storage sqflite path socket_io_client go_router geolocator
flutter pub add --dev build_runner riverpod_generator freezed json_serializable
dart run build_runner watch -d
```

### Step 1: the domain

`Donor` is the Freezed entity from section 20.17. The filter becomes a Freezed class too, which fixes the family-equality problem from section 20.6: two filters with the same values are now `==`, so they share one provider instance and one cached result.

```dart
// lib/features/donor_search/domain/search_filter.dart
import 'package:freezed_annotation/freezed_annotation.dart';

part 'search_filter.freezed.dart';

@freezed
abstract class SearchFilter with _$SearchFilter {
  const SearchFilter._();

  const factory SearchFilter({
    @Default('O+') String bloodGroup,
    @Default(10) int radiusKm,
    @Default(true) bool onlyEligible,
    // Lahore city centre until GPS answers; good enough for a first, cached result.
    @Default(31.5204) double lat,
    @Default(74.3587) double lng,
  }) = _SearchFilter;

  /// Round to about 1 km so tiny GPS jitter reuses the same cache entry.
  String get cacheKey =>
      '$bloodGroup|${lat.toStringAsFixed(2)}|${lng.toStringAsFixed(2)}|$radiusKm|$onlyEligible';
}
```

```dart
// lib/features/donor_search/domain/donor_search_result.dart
import 'package:freezed_annotation/freezed_annotation.dart';
import 'donor.dart';

part 'donor_search_result.freezed.dart';

@freezed
abstract class DonorSearchResult with _$DonorSearchResult {
  const factory DonorSearchResult({
    required List<Donor> donors,
    required bool fromCache, // true = may be out of date; the UI says so
    required DateTime savedAt,
  }) = _DonorSearchResult;
}
```

The repository interface gains a **stream** method for stale-while-revalidate: it can emit the cached result and then the fresh one.

```dart
// lib/features/donor_search/domain/donor_repository.dart
import 'package:dio/dio.dart' show CancelToken;
import 'donor.dart';
import 'donor_search_result.dart';
import 'search_filter.dart';

abstract interface class DonorRepository {
  /// Emits the cached result first (if any), then the fresh result from the API.
  /// Throws a Failure only when there is nothing at all to show.
  Stream<DonorSearchResult> watchSearch(SearchFilter filter);

  Future<List<Donor>> search(SearchFilter filter, {CancelToken? cancelToken});
  Future<Donor> getById(String id, {CancelToken? cancelToken});
}
```

### Step 2: the repository implementation

```dart
// lib/features/donor_search/data/donor_repository_impl.dart (now with the cache)
class DonorRepositoryImpl implements DonorRepository {
  DonorRepositoryImpl(this._api, this._cache);
  final DonorApi _api;
  final DonorCache _cache;

  @override
  Stream<DonorSearchResult> watchSearch(SearchFilter filter) async* {
    final key = filter.cacheKey;

    // 1. Cached copy first: the screen is never empty if we searched this before.
    final cached = await _cache.read(key);
    if (cached != null) {
      yield DonorSearchResult(
        donors: cached.donors.map((d) => d.toEntity()).toList(),
        fromCache: true,
        savedAt: cached.savedAt,
      );
    }

    // 2. Fresh copy from the API.
    try {
      final dtos = await _api.search(
        bloodGroup: filter.bloodGroup,
        lat: filter.lat,
        lng: filter.lng,
        radiusKm: filter.radiusKm,
        onlyEligible: filter.onlyEligible,
      );
      await _cache.save(key, dtos);
      yield DonorSearchResult(
        donors: dtos.map((d) => d.toEntity()).toList(),
        fromCache: false,
        savedAt: DateTime.now(),
      );
    } on DioException catch (e) {
      final failure = mapDioException(e);
      final offline = failure is NetworkFailure || failure is TimeoutFailure;
      // 3. Offline but we showed a cached result: stay quiet, the UI shows "cached".
      //    Anything else (no cache, 400, 401, 500): let the UI show the error.
      if (!(offline && cached != null)) throw failure;
    }
  }

  @override
  Future<List<Donor>> search(SearchFilter filter, {CancelToken? cancelToken}) async {
    try {
      final dtos = await _api.search(
        bloodGroup: filter.bloodGroup,
        lat: filter.lat,
        lng: filter.lng,
        radiusKm: filter.radiusKm,
        onlyEligible: filter.onlyEligible,
        cancelToken: cancelToken,
      );
      return dtos.map((d) => d.toEntity()).toList();
    } on DioException catch (e) {
      throw mapDioException(e);
    }
  }

  @override
  Future<Donor> getById(String id, {CancelToken? cancelToken}) async {
    try {
      return (await _api.getById(id, cancelToken: cancelToken)).toEntity();
    } on DioException catch (e) {
      throw mapDioException(e);
    }
  }
}
```

```dart
// lib/features/donor_search/data/donor_providers.dart
@riverpod
DonorRepository donorRepository(Ref ref) =>
    DonorRepositoryImpl(ref.watch(donorApiProvider), ref.watch(donorCacheProvider));
```

> **Note:** An `async*` function is a **stream generator** (Chapter 18): each `yield` sends one value to the listener, and a `throw` ends the stream with an error. Riverpod turns the first into `AsyncData` and the second into `AsyncError`.

### Step 3: the application layer

The filter controller is the final version of the one from section 20.4. It starts from the user's last blood group (saved in preferences) and accepts the GPS position when it arrives.

```dart
// lib/features/donor_search/application/search_filter_controller.dart
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'search_filter_controller.g.dart';

@Riverpod(keepAlive: true) // keep the user's choices while they visit other tabs
class SearchFilterController extends _$SearchFilterController {
  @override
  SearchFilter build() {
    final prefs = ref.watch(appPreferencesProvider);
    return SearchFilter(bloodGroup: prefs.lastBloodGroup);
  }

  void setBloodGroup(String group) {
    state = state.copyWith(bloodGroup: group);
    ref.read(appPreferencesProvider).setLastBloodGroup(group); // remember for next launch
  }

  void setRadius(int km) {
    if (km < 1 || km > 50) return; // same limits as the server's @Min(1) @Max(50)
    state = state.copyWith(radiusKm: km);
  }

  void toggleEligible() => state = state.copyWith(onlyEligible: !state.onlyEligible);

  void setLocation(double lat, double lng) => state = state.copyWith(lat: lat, lng: lng);
}
```

The position comes from the `geolocator` package. Chapter 21 covers permissions properly; here the provider asks once and returns `null` if the user refuses.

```dart
// lib/features/donor_search/application/current_position.dart
import 'package:geolocator/geolocator.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'current_position.g.dart';

@riverpod
Future<Position?> currentPosition(Ref ref) async {
  if (!await Geolocator.isLocationServiceEnabled()) return null;

  var permission = await Geolocator.checkPermission();
  if (permission == LocationPermission.denied) {
    permission = await Geolocator.requestPermission();
  }
  if (permission == LocationPermission.denied ||
      permission == LocationPermission.deniedForever) {
    return null; // fall back to the city centre in SearchFilter
  }
  return Geolocator.getCurrentPosition();
}
```

The search controller is a **stream notifier family**: one instance per `SearchFilter`. It also listens to live availability events and patches the matching donor.

```dart
// lib/features/donor_search/application/donor_search_controller.dart
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'donor_search_controller.g.dart';

@riverpod
class DonorSearchController extends _$DonorSearchController {
  @override
  Stream<DonorSearchResult> build(SearchFilter filter) {
    // Live updates: a donor toggles "available" in their app, everyone sees it.
    ref.listen(realtimeEventsProvider, (_, next) {
      if (next.value case DonorAvailabilityChanged(:final donorId, :final isAvailable)) {
        _setAvailability(donorId, isAvailable);
      }
    });

    return ref.watch(donorRepositoryProvider).watchSearch(filter);
  }

  void _setAvailability(String donorId, bool isAvailable) {
    final current = state.value;
    if (current == null) return; // nothing loaded yet: the next fetch will be fresh anyway
    state = AsyncData(
      current.copyWith(
        donors: [
          for (final d in current.donors)
            d.id == donorId ? d.copyWith(isAvailable: isAvailable) : d,
        ],
      ),
    );
  }
}
```

This replaces the simpler `Future<List<Donor>>` version from section 20.7. The UI code barely changes, because both produce an `AsyncValue`.

> **Common mistake:** Watching the filter **inside** the search controller (`ref.watch(searchFilterControllerProvider)`) **and** passing it as the family argument. You then have two sources of truth and every change runs the search twice. Choose one: here the screen reads the filter and passes it as the argument, so each distinct filter gets its own cached provider instance, and going back to "O+, 10 km" is instant.

### Step 4: the presentation layer

```dart
// lib/features/donor_search/presentation/donor_search_screen.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

class DonorSearchScreen extends ConsumerWidget {
  const DonorSearchScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // When GPS answers, move the filter to the real position (once per answer).
    ref.listen(currentPositionProvider, (_, next) {
      final pos = next.value;
      if (pos != null) {
        ref.read(searchFilterControllerProvider.notifier).setLocation(pos.latitude, pos.longitude);
      }
    });

    final filter = ref.watch(searchFilterControllerProvider);
    final results = ref.watch(donorSearchControllerProvider(filter));

    return Scaffold(
      appBar: AppBar(title: const Text('Find donors')),
      body: Column(
        children: [
          const FilterBar(), // blood group chips, radius slider, eligible switch
          Expanded(
            child: RefreshIndicator(
              // ref.refresh(...future) re-runs build() and completes when data arrives.
              onRefresh: () => ref.refresh(donorSearchControllerProvider(filter).future),
              child: results.when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (error, _) => ErrorView(
                  message: friendly(error), // section 20.15
                  onRetry: () => ref.invalidate(donorSearchControllerProvider(filter)),
                ),
                data: (result) => _DonorList(result: result),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _DonorList extends StatelessWidget {
  const _DonorList({required this.result});
  final DonorSearchResult result;

  @override
  Widget build(BuildContext context) {
    if (result.donors.isEmpty) {
      // A ListView (not a Center) so pull-to-refresh still works on an empty result.
      return ListView(children: const [
        SizedBox(height: 120),
        Center(child: Text('No eligible donors in this radius. Try a larger radius.')),
      ]);
    }
    return ListView.builder(
      itemCount: result.donors.length + (result.fromCache ? 1 : 0),
      itemBuilder: (context, i) {
        if (result.fromCache && i == 0) {
          return OfflineBanner(savedAt: result.savedAt); // "Showing results from 14:05"
        }
        final donor = result.donors[result.fromCache ? i - 1 : i];
        return DonorTile(
          key: ValueKey(donor.id), // stable keys: rows keep their state when the list changes
          donor: donor,
          onTap: () => context.push('/search/donors/${donor.id}'),
        );
      },
    );
  }
}
```

The radius slider in `FilterBar` uses `onChanged` to move the thumb and `onChangeEnd` to update the filter, so dragging from 10 to 30 km sends **one** search, not twenty:

```dart
// lib/features/donor_search/presentation/widgets/filter_bar.dart (radius part)
class RadiusSlider extends ConsumerStatefulWidget {
  const RadiusSlider({super.key});
  @override
  ConsumerState<RadiusSlider> createState() => _RadiusSliderState();
}

class _RadiusSliderState extends ConsumerState<RadiusSlider> {
  double? _dragValue; // ephemeral state: only while the finger is down (section 20.1)

  @override
  Widget build(BuildContext context) {
    final radius = ref.watch(searchFilterControllerProvider.select((f) => f.radiusKm));
    final value = _dragValue ?? radius.toDouble();
    return Slider(
      value: value,
      min: 1,
      max: 50,
      divisions: 49,
      label: '${value.round()} km',
      onChanged: (v) => setState(() => _dragValue = v),
      onChangeEnd: (v) {
        ref.read(searchFilterControllerProvider.notifier).setRadius(v.round());
        setState(() => _dragValue = null);
      },
    );
  }
}
```

The `DonorTile` shows the name, blood group, distance and two badges: "Available" (live from the socket) and "Eligible" (the 90-day rule from `Donor.isEligible`).

```dart
// lib/features/donor_search/presentation/widgets/donor_tile.dart
class DonorTile extends StatelessWidget {
  const DonorTile({super.key, required this.donor, required this.onTap});
  final Donor donor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      onTap: onTap,
      leading: CircleAvatar(child: Text(donor.bloodGroup)),
      title: Text(donor.name),
      subtitle: Text('${donor.distanceKm.toStringAsFixed(1)} km away'),
      trailing: Wrap(spacing: 4, children: [
        if (donor.isAvailable) const Chip(label: Text('Available')),
        if (!donor.isEligible) const Chip(label: Text('Cooldown')),
      ]),
    );
  }
}
```

### Step 5: the route

The search tab is one branch of the `StatefulShellRoute` from section 20.11. The detail page is a child route, so the back button returns to the list with its scroll position intact.

```dart
StatefulShellBranch(
  routes: [
    GoRoute(
      path: '/search',
      builder: (context, state) => const DonorSearchScreen(),
      routes: [
        GoRoute(
          path: 'donors/:id', // full location: /search/donors/d_17
          builder: (context, state) => DonorDetailScreen(id: state.pathParameters['id']!),
        ),
      ],
    ),
  ],
),
```

`DonorDetailScreen` watches `donorByIdProvider(id)` (section 20.7), so a deep link such as `https://bloodbridge.app/search/donors/d_17` (section 20.12) opens the right donor even on a cold start.

### Step 6: `main.dart`

Everything that must exist before the first frame is created here and injected with overrides.

```dart
// lib/main.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final prefs = await SharedPreferencesWithCache.create(
    cacheOptions: const SharedPreferencesWithCacheOptions(allowList: AppPreferences.keys),
  );
  final cache = await DonorCache.open();

  runApp(
    ProviderScope(
      overrides: [
        preferencesProvider.overrideWithValue(prefs),
        donorCacheProvider.overrideWithValue(cache),
      ],
      child: const BloodBridgeApp(), // MaterialApp.router(routerConfig: router), section 20.12
    ),
  );
}
```

```bash
flutter run --flavor dev --dart-define-from-file=config/dev.json
```

### Step 7: tests

The repository is the most important unit to test, because it holds the caching rules. Fakes for the API and the cache keep the test fast and offline.

```dart
// test/features/donor_search/data/donor_repository_impl_test.dart
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

class FakeDonorApi implements DonorApi {
  List<DonorDto>? result;          // what the "server" returns
  DioExceptionType? failWith;      // or how it fails

  @override
  Future<List<DonorDto>> search({
    required String bloodGroup,
    required double lat,
    required double lng,
    required int radiusKm,
    required bool onlyEligible,
    CancelToken? cancelToken,
  }) async {
    if (failWith != null) {
      throw DioException(requestOptions: RequestOptions(path: '/donors/search'), type: failWith!);
    }
    return result!;
  }

  @override
  Future<DonorDto> getById(String id, {CancelToken? cancelToken}) => throw UnimplementedError();
}

class FakeDonorCache implements DonorCache {
  final _store = <String, CachedDonors>{};

  @override
  Future<CachedDonors?> read(String key) async => _store[key];

  @override
  Future<void> save(String key, List<DonorDto> donors) async =>
      _store[key] = CachedDonors(donors, DateTime(2026, 11, 7, 14, 5));

  @override
  Future<void> clear() async => _store.clear();
}

const hina = DonorDto(id: 'd_17', fullName: 'Hina Akhtar', bloodGroup: 'O-', distanceKm: 2.4);

void main() {
  const filter = SearchFilter(bloodGroup: 'O-');

  test('online with an empty cache: emits one fresh result and caches it', () async {
    final api = FakeDonorApi()..result = [hina];
    final cache = FakeDonorCache();
    final repo = DonorRepositoryImpl(api, cache);

    final results = await repo.watchSearch(filter).toList();

    expect(results, hasLength(1));
    expect(results.single.fromCache, isFalse);
    expect(results.single.donors.single.name, 'Hina Akhtar'); // DTO mapped to entity
    expect(await cache.read(filter.cacheKey), isNotNull);
  });

  test('offline with a cache: emits the cached result and no error', () async {
    final api = FakeDonorApi()..failWith = DioExceptionType.connectionError;
    final cache = FakeDonorCache();
    await cache.save(filter.cacheKey, [hina]);

    final results = await DonorRepositoryImpl(api, cache).watchSearch(filter).toList();

    expect(results.single.fromCache, isTrue);
  });

  test('offline with no cache: throws NetworkFailure', () {
    final api = FakeDonorApi()..failWith = DioExceptionType.connectionError;
    final stream = DonorRepositoryImpl(api, FakeDonorCache()).watchSearch(filter);

    expect(stream, emitsError(isA<NetworkFailure>()));
  });
}
```

And one controller test for the live update, overriding the repository and the realtime stream:

```dart
// test/features/donor_search/application/donor_search_controller_test.dart
import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

class StubRepository implements DonorRepository {
  @override
  Stream<DonorSearchResult> watchSearch(SearchFilter filter) => Stream.value(
        DonorSearchResult(
          donors: const [Donor(id: 'd_17', name: 'Hina', bloodGroup: 'O-', distanceKm: 2.4)],
          fromCache: false,
          savedAt: DateTime(2026, 11, 7),
        ),
      );

  @override
  noSuchMethod(Invocation invocation) => throw UnimplementedError(); // unused methods
}

void main() {
  test('a donor.availability event updates the matching donor', () async {
    final events = StreamController<RealtimeEvent>();
    final container = ProviderContainer.test(
      overrides: [
        donorRepositoryProvider.overrideWithValue(StubRepository()),
        realtimeEventsProvider.overrideWith((ref) => events.stream),
      ],
    );
    const filter = SearchFilter(bloodGroup: 'O-');
    final provider = donorSearchControllerProvider(filter);

    // Keep the auto-dispose provider alive during the test (section 20.8).
    final sub = container.listen(provider, (_, _) {});
    await container.read(provider.future);
    expect(sub.read().value!.donors.single.isAvailable, isTrue);

    events.add(const RealtimeEvent.donorAvailability(donorId: 'd_17', isAvailable: false));
    await Future<void>.delayed(Duration.zero); // let the event propagate

    expect(sub.read().value!.donors.single.isAvailable, isFalse);
    await events.close();
  });
}
```

```bash
dart run build_runner build -d
flutter test test/features/donor_search
flutter analyze
```

> **Real-world example:** This is the structure of BloodBridge's real search tab. When a hospital posts an urgent O- request, the NestJS service finds donors within 10 km whose last donation was more than 90 days ago, sends them an FCM push (Chapter 21), and broadcasts `request.created` to the Socket.IO room for that city. A donor who opens the app from the notification lands on the request through a deep link; a coordinator watching the donor search screen sees availability badges change live as donors respond, without pulling to refresh.

> **Key idea:** Every piece in this chapter has one job and one place. Riverpod holds the state and connects the layers, the repository decides between cache and network, Dio handles HTTP and tokens, Freezed makes the data safe to compare and copy, the socket patches the state live, and GoRouter turns locations into screens. Adding the next feature means repeating the same four folders.

> **In one line:** A production Flutter feature is a filter notifier, a stream-based controller family, a repository that combines cache and API, typed models, and a screen that renders `AsyncValue` with clear loading, error, offline and data states.

## Flutter state, navigation and networking cheat sheet

| I want to... | Use |
|---|---|
| Enable Riverpod | Wrap the app: `runApp(ProviderScope(child: MyApp()))` |
| A computed or shared object (Dio, repository) | `Provider` / `@riverpod Dio dio(Ref ref)` |
| State the user changes | `Notifier` + `NotifierProvider` / `@riverpod class X extends _$X` |
| Load once, async | `FutureProvider` / `@riverpod Future<T> x(Ref ref)` |
| Async state with methods | `AsyncNotifier` (build returns `Future`) |
| Values over time (socket, GPS) | `StreamProvider` / `StreamNotifier` |
| Draw from state | `ref.watch(p)` in `build` |
| Call a method on tap | `ref.read(p.notifier).method()` |
| Side effect on change (snackbar, navigate) | `ref.listen(p, (prev, next) {...})` |
| One provider per argument | `.family` or extra parameters with `@riverpod` |
| Free state when the screen closes | `.autoDispose` (default with `@riverpod`) |
| Rebuild only on one field | `ref.watch(p.select((s) => s.field))` |
| Reload | `ref.invalidate(p)` or `ref.refresh(p.future)` |
| Inject an async-created object | Throw in the provider, `overrideWithValue` in `main()` |
| Test a provider | `ProviderContainer.test(overrides: [...])` |
| Generate providers/models | `dart run build_runner watch -d` |
| Go to a page (replace stack) | `context.go('/requests')` |
| Push a page (back button works) | `context.push('/search/donors/d_17')` |
| Read path / query params | `state.pathParameters['id']`, `state.uri.queryParameters['q']` |
| Bottom tabs that keep their stacks | `StatefulShellRoute.indexedStack` |
| Auth guard | Top-level `redirect` + `refreshListenable` |
| One HTTP client | `Dio(BaseOptions(baseUrl: ..., connectTimeout: ...))` in a provider |
| Add the token / refresh on 401 | `Interceptor.onRequest` / `QueuedInterceptor.onError` |
| Abort a request | `CancelToken` + `ref.onDispose(token.cancel)` |
| Upload a file | `FormData.fromMap({'file': await MultipartFile.fromFile(path)})` |
| Download with progress | `dio.download(url, path, onReceiveProgress: ...)` |
| Typed JSON model | `@freezed abstract class X with _$X` + `fromJson` |
| Several event shapes | `@Freezed(unionKey: 'type') sealed class` + `switch` |
| Settings | `SharedPreferencesWithCache` / `SharedPreferencesAsync` |
| Tokens | `flutter_secure_storage` |
| Structured offline data | Drift or sqflite (SQL), Hive CE (key-value) |
| Live events | `socket_io_client` with `setTransports(['websocket'])` and `setAuth` |
| Per-environment config | `--dart-define-from-file=config/dev.json` + `const String.fromEnvironment` |
| Dev and prod apps side by side | `--flavor dev` with Android product flavors and iOS schemes |

```bash
flutter pub add flutter_riverpod riverpod_annotation go_router dio \
  freezed_annotation json_annotation
flutter pub add --dev build_runner riverpod_generator freezed json_serializable
dart run build_runner watch -d                       # regenerate on save
flutter run --flavor dev --dart-define-from-file=config/dev.json
flutter test --coverage
flutter build appbundle --flavor prod --release --dart-define-from-file=config/prod.json
```

## Chapter summary

- **State** is data that changes and affects the screen. Ephemeral state (a text field, an animation) can stay in `setState`; app state (the user, donor lists, settings) needs a shared home outside the widget tree.
- The main options are `setState`, `InheritedWidget`, Provider, **Riverpod**, Bloc/Cubit and GetX. Riverpod offers compile-time safety, no `BuildContext` for reading state, built-in async handling, caching and easy testing.
- Riverpod's building blocks: `ProviderScope`, `Provider`, `Notifier`, `FutureProvider`, `StreamProvider`, `AsyncNotifier`. Use `ref.watch` to draw, `ref.read` to act, `ref.listen` for side effects. `.family` gives one instance per argument (which needs proper `==`), `autoDispose` frees unused state, and `riverpod_generator` writes the provider boilerplate.
- Tests create their own `ProviderContainer.test()` and override the lowest layer (repository, Dio, storage) with fakes.
- **GoRouter** maps URL-like locations to screens. Nested routes build the back stack, `go` replaces it and `push` adds to it, `StatefulShellRoute` keeps a stack per tab, and a top-level `redirect` with `refreshListenable` guards authentication. Deep links open the same locations from outside the app.
- **Dio** gives one configured client: `BaseOptions`, interceptors for tokens, a `QueuedInterceptor` to refresh on 401 exactly once, logging in debug only, `DioException` mapped to sealed `Failure` types, `CancelToken` for stale requests, `FormData` uploads and progress callbacks.
- **`json_serializable`** and **`freezed`** generate typed, immutable models with `fromJson`, `toJson`, `==` and `copyWith`. Keep DTOs (API shape) separate from entities (app meaning) when they differ, and be forgiving about missing fields.
- A **repository** hides data sources behind an interface written in the app's terms, maps DTOs to entities and errors to failures, and owns the caching policy.
- Local storage: `shared_preferences` for settings, `flutter_secure_storage` for tokens, a database (Drift, sqflite, Hive CE, Isar, ObjectBox) for structured data. Stale-while-revalidate shows the cache at once and refreshes in the background. Clear user data on logout.
- **`socket_io_client`** needs the WebSocket transport on mobile, sends the token in the handshake, and works best wrapped in a service with broadcast streams that Riverpod rebuilds when the token changes. Refetch after reconnects; use FCM for background alerts.
- **Clean architecture** splits each feature into presentation, application, domain and data, with dependencies pointing toward the domain, organised feature-first.
- `--dart-define-from-file` sets Dart configuration per environment; **flavors** change the native app id, name and Firebase files. Neither is a place for secrets.
- The BloodBridge donor search ties it all together: a Freezed filter, a stream notifier family, a cache-plus-API repository, live availability over Socket.IO, GoRouter detail pages and fast tests with fakes.

## Key terms

| Term | Simple meaning |
|---|---|
| State | Data that can change while the app runs and affects what is shown |
| Ephemeral state | State used by one widget only, such as a text field's text |
| App state | State shared by many screens, such as the logged-in user |
| Provider (Riverpod) | A declared, cached piece of state or object that widgets can watch |
| `ProviderScope` | The widget at the root that stores all provider state |
| `Ref` / `WidgetRef` | The handle used to watch, read and listen to providers |
| Notifier | A class that owns a `state` value and the methods that change it |
| `AsyncValue` | Riverpod's wrapper for loading, data and error states |
| Family | A provider that creates a separate instance per argument |
| `autoDispose` | Destroy a provider's state when nobody listens any more |
| Override | Replacing a provider's value or implementation, mostly in tests and `main()` |
| Route | A mapping from a location such as `/requests/42` to a screen |
| Shell route | A route that wraps child routes in a shared layout, such as tabs |
| Redirect | A function that sends navigation elsewhere, used for auth guards |
| Deep link | A URL that opens a specific screen inside the app |
| Interceptor | Middleware that every Dio request, response and error passes through |
| `QueuedInterceptor` | An interceptor that handles one request at a time, used for token refresh |
| Access token / refresh token | A short-lived credential for API calls / a long-lived one to get new access tokens |
| `CancelToken` | An object that aborts a Dio request |
| `FormData` / multipart | A request body format that carries files and fields together |
| DTO | Data transfer object: a class that mirrors one API's JSON exactly |
| Entity | The app's own model of a concept, with business rules and no JSON code |
| `freezed` | A code generator for immutable data classes and sealed unions |
| Repository | A class that hides where data comes from behind an app-level interface |
| Data source | A class that talks to one external system, such as the API or a database |
| Cache | A local copy of remote data |
| Stale-while-revalidate | Show cached data immediately, then refresh it in the background |
| Outbox | A local table of changes waiting to be sent when the network returns |
| Socket.IO event | A named message sent over a persistent connection |
| Room | A server-side group of sockets that receive the same broadcasts |
| Acknowledgement | A reply from the receiver to one specific Socket.IO emit |
| Clean architecture | Splitting code into layers with dependencies pointing toward business rules |
| Feature-first structure | Folders grouped by feature, then by layer inside each feature |
| `--dart-define` | A compile-time value passed to the Dart code at build time |
| Flavor | A build variant with its own native app id, name and config files |

## Exercises

1. In a new Flutter app, replace a `setState` counter with a `Notifier` and `NotifierProvider`. Show the count on two different screens and prove both update.
2. Write a `FutureProvider` that loads a list of blood groups from a fake repository with a 1-second delay. Render loading, error and data states, and add a Retry button that calls `ref.invalidate`.
3. Convert the provider from exercise 2 to code generation with `@riverpod`. Run `build_runner` and find the generated provider name in the `.g.dart` file.
4. Create `donorByIdProvider` as a family with `autoDispose`. Add `ref.onDispose(() => debugPrint('disposed'))` and confirm in the console that it runs when you leave the detail screen.
5. Write a unit test with `ProviderContainer.test()` that overrides a repository with a fake and checks that a search returns only donors of the selected blood group.
6. Set up GoRouter with `/login`, `/requests`, `/requests/:id` and `/profile`. Add a redirect that sends logged-out users to `/login?from=...` and back to the original page after login.
7. Build a three-tab bottom navigation with `StatefulShellRoute.indexedStack`. Scroll a list in tab 1, switch to tab 2 and back, and confirm the scroll position is kept.
8. Configure a `Dio` provider with `BaseOptions` and a `LogInterceptor` that runs only in debug mode. Call a public JSON API and print the decoded `response.data`.
9. Write an `AuthInterceptor` that adds a token and, on 401, refreshes it and retries. Test it against a tiny NestJS or Express server that returns 401 for a token named `expired`, and fire five requests at once to prove only one refresh call is made.
10. Create a Freezed `DonorDto` and a `RealtimeEvent` sealed union with `unionKey: 'type'`. Write tests that parse sample JSON for each event type and one with an unknown field.
11. Implement the sqflite `DonorCache` and the stale-while-revalidate `watchSearch`. Turn on airplane mode and confirm the app shows cached results with an "offline" banner instead of an error.
12. Connect to a Socket.IO server from Flutter with `socket_io_client`, sending the token in `setAuth`. Display a live list of `request.created` events and refetch the list after a reconnect.
13. Add `config/dev.json` and `config/prod.json` and read them through `AppConfig.fromEnvironment()`. Then add Android product flavors `dev` and `prod` with different app ids and names, and install both on one device.
14. Build the full BloodBridge donor search feature from section 20.23 in the clean architecture folder structure, with the repository and controller tests passing and `flutter analyze` reporting no issues.

## Interview questions

> **Interview:** What is the difference between ephemeral state and app state in Flutter, and how do you decide where state lives?

Ephemeral state belongs to a single widget and nobody else needs it: the current page of a `PageView`, whether a password field is obscured, an animation's progress. It can stay in a `StatefulWidget` with `setState`. App state is shared across screens or must survive navigation: the logged-in user, a shopping cart, search results, settings. It belongs in a state management solution such as Riverpod, outside the widget tree. The test is simple: if a second widget, a test or a background event needs the value, it is app state.

> **Interview:** Explain `ref.watch`, `ref.read` and `ref.listen` in Riverpod.

`ref.watch` subscribes to a provider and rebuilds the widget (or recomputes the provider) whenever its value changes; it is used inside `build` methods to draw. `ref.read` returns the current value once without subscribing; it is used in callbacks such as `onPressed` to call notifier methods. `ref.listen` runs a callback when the value changes without rebuilding, which is right for side effects such as showing a snackbar, navigating or patching state from a stream. Using `read` in `build` is a common bug because the widget then never updates.

> **Interview:** Why does a Riverpod family argument need proper equality, and what happens if it does not have it?

Riverpod caches one provider instance per family argument and looks it up with `==` and `hashCode`. If the argument is a class without value equality, every rebuild creates a new object that is not equal to the previous one, so Riverpod creates a new provider instance, which starts a new network request, whose result triggers a rebuild, and the loop continues. The fix is to use primitives, records, or Freezed classes, all of which implement value equality.

> **Interview:** How would you implement access token refresh in a Flutter app using Dio?

I would store the access and refresh tokens in `flutter_secure_storage` and add the access token in an interceptor's `onRequest`. For refresh I would use a `QueuedInterceptor`, so concurrent 401 responses are handled one at a time. In `onError`, on a 401 for a request that has not been retried, I check whether the stored token is still the one that failed; if so, I call the refresh endpoint with a separate Dio instance that has no auth interceptor, save the new pair, and retry the original request with `fetch`, resolving the handler with the new response. If the refresh fails, I clear the tokens and notify the auth state so the router redirects to login. Marking retried requests prevents infinite loops.

> **Interview:** What is the difference between `context.go` and `context.push` in GoRouter?

`go` navigates to a location and rebuilds the page stack from the route tree, so the stack becomes the parents of that route plus the route itself; previous pages that are not on that path are removed. `push` places the new page on top of the current stack, so the back button returns to exactly where the user was. Use `go` for top-level moves such as switching tabs or finishing login, and `push` for drilling into details where the user expects to come back.

> **Interview:** What is the repository pattern and why use it in a Flutter app?

A repository is a class with an interface in the app's own terms, such as `search(SearchFilter)` returning `List<Donor>`, that hides where the data comes from. Its implementation combines data sources such as a Dio API client and a local database, converts DTOs into entities and converts low-level errors such as `DioException` into app failures. It gives one place for caching and offline rules, keeps HTTP and JSON details out of the UI, and makes testing easy because controllers depend on an interface that a fake can implement.

> **Interview:** Where would you store an access token, user settings and a list of cached donors on the device, and why?

The access and refresh tokens go in `flutter_secure_storage`, because it encrypts them with keys from the iOS Keychain or the Android Keystore. Settings such as theme or the last searched blood group go in `shared_preferences`, which is fast and simple but unencrypted and not suitable for critical data. Cached donors are structured data that may need querying and clearing, so they go in a local database such as Drift or sqflite, or a Hive CE box for simple key-value caching. On logout, all user-specific data in all three places should be cleared.

> **Interview:** How do you integrate Socket.IO into a Flutter app cleanly?

I use `socket_io_client` with the WebSocket transport, auto-connect disabled and the JWT sent through `setAuth`, so the NestJS gateway can verify it in the handshake. I wrap the socket in a service that converts named events into typed models on broadcast streams, and expose it through a Riverpod provider that depends on the access token, so logging in, logging out or refreshing the token rebuilds the connection and `onDispose` closes the old one. Controllers load a snapshot over HTTP and patch it with live events using `ref.listen`. Because events missed while disconnected are not replayed, I refetch after every reconnect, and I use push notifications for alerts when the app is in the background.

> **Interview:** What is the difference between `--dart-define` and flavors, and can you put API keys in them?

`--dart-define` and `--dart-define-from-file` pass compile-time constants to Dart code, read with `const String.fromEnvironment`, for things like API URLs and feature flags. Flavors are native build variants: Android product flavors and iOS schemes that change the application id, display name, icon and native configuration files such as `google-services.json`, so dev and prod apps can be installed together. Neither is secret, because everything compiled into a mobile app can be extracted from the binary. Public keys that are restricted on the provider's side, such as a Google Maps key limited to the app's signature, are acceptable; real secrets such as an OpenAI key must stay on the server.

> **Interview:** How would you structure a growing Flutter project?

I would use a feature-first structure: `lib/features/<feature>/` with `presentation`, `application`, `domain` and `data` folders, plus `lib/core/` for shared networking, errors, storage and widgets, and `lib/app/` for the router, theme and configuration. Dependencies point toward the domain: widgets use controllers, controllers use repository interfaces, and the data layer implements those interfaces with Dio and local databases. Riverpod providers wire the layers together and make overrides in tests easy. I keep it proportional, adding separate DTOs, use cases or mappers only when a feature actually needs them.
