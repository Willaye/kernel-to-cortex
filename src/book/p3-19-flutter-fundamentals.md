# Chapter 19: Flutter Fundamentals

In Chapter 18 you learned Dart, the language. This chapter is about **Flutter**, the toolkit that turns Dart code into the screens of NOX, BloodBridge and ScamShield AI on Android, iOS, the web and desktop. Every button, list, map card and alert banner in those apps is a Flutter **widget**. When a screen shows yellow and black stripes with "A RenderFlex overflowed by 42 pixels", when a list refuses to scroll, or when a text field forgets what you typed after rotating the phone, the cause is almost always one of the core ideas in this chapter.

Flutter has a reputation for being easy to start and hard to master. Starting is easy because you can copy a `Column` with two `Text` widgets and it works. Mastery comes from understanding three things that tutorials often skip: how Flutter **draws** (the widget, element and render trees), how **layout** really works (constraints go down, sizes go up, the parent sets the position), and how a widget **lives and dies** (the `State` lifecycle). Once you understand these, layout errors stop being mysterious and performance problems become easy to find.

We start with why Flutter exists and how it puts pixels on the screen. Then we install it, create a project, and walk through every file. From there we cover widgets and state, the lifecycle, `BuildContext`, keys, layout in depth, scrolling and slivers, responsive design, theming with Material 3, text, images, buttons, forms, gestures, animations and performance. We finish by building a complete BloodBridge "Request blood" screen that uses almost everything in the chapter. State management libraries, navigation and networking come in Chapter 20.

**What you will learn in this chapter**

- The problem Flutter solved, and how it draws every pixel itself (framework, engine, embedder, Skia and Impeller)
- The widget tree, the element tree and the render tree, and why rebuilding widgets is cheap
- Installing Flutter, `flutter doctor`, `flutter create`, `flutter run` and the project structure
- `main.dart`, `runApp`, `MaterialApp`, `CupertinoApp` and `Scaffold`
- `StatelessWidget` vs `StatefulWidget`, `setState`, and the full `State` lifecycle
- `BuildContext`, `Theme.of`, `MediaQuery.of` and why "context" errors happen
- Keys: when you need them and which kind to use
- Layout in depth: the constraints rule, `Row`, `Column`, `Expanded`, `Flexible`, `Stack`, `Container`, `Padding`, `SizedBox`, `Align`
- Scrolling: `ListView`, `GridView`, `CustomScrollView` and slivers
- Responsive design with `LayoutBuilder`, `MediaQuery` and breakpoints
- Reading and fixing overflow and unbounded-constraint errors
- Theming: `ThemeData`, `ColorScheme`, Material 3, dark mode and custom fonts
- Text, images, assets, icons and buttons
- Forms, validation, `TextEditingController` and `FocusNode`
- Gestures, implicit and explicit animations, and `Hero`
- Performance: `const` widgets, rebuild minimisation and Flutter DevTools
- Hot reload vs hot restart, and debug, profile and release modes

> **Analogy:** Throughout this chapter, think of a Flutter screen as **a building site**. **Widgets** are the **architect's drawings**: cheap paper descriptions you can redraw a hundred times a day. **Elements** are the **site managers**: they stay on site, compare each new drawing with the old one, and decide what actually needs to change. **Render objects** are the **real walls and rooms**: expensive to build, so the site managers keep them and only adjust them. **Layout** is the conversation between a room and the furniture inside it: the room says "you may be at most this big", the furniture answers "then I will be this big", and the room decides where to put it.

## 19.1 The problem Flutter solved

Before Flutter, a company that wanted an app on Android and iOS had three main choices.

| Approach | How it works | Main problem |
|---|---|---|
| **Two native apps** | Kotlin/Java for Android, Swift/Objective-C for iOS | Two codebases, two teams, features drift apart |
| **Web view apps** (Cordova, Ionic) | An HTML/CSS/JS website inside a hidden browser | Feels slow and "not quite native", weak access to device features |
| **Bridged native widgets** (React Native, original architecture) | JavaScript describes the UI; a bridge asks the platform to create real native views | The bridge is a bottleneck; platform widgets look and behave differently on each OS |

> **The problem it solved:** Google started the project that became Flutter (first shown publicly as "Sky" in 2015) to answer one question: can a cross-platform app be as smooth as a native one? The team's answer was to **stop asking the platform to draw widgets** and instead draw every pixel with their own rendering engine, the way a game engine does. Then there is no bridge to cross for every frame, and a button looks the same on a five-year-old Android phone and a new iPhone. Flutter 1.0 was released in December 2018. Flutter 2 (2021) added stable web support and sound null safety, and Flutter 3 (2022) added stable desktop support. Today one Flutter codebase targets Android, iOS, web, Windows, macOS and Linux.

### How Flutter draws: the layers

A Flutter app is made of three layers.

```text
┌────────────────────────────────────────────────────────┐
│  YOUR APP (Dart)                                       │
│  BloodBridgeApp, DonorListScreen, DonorCard ...        │
├────────────────────────────────────────────────────────┤
│  FRAMEWORK (Dart)                                      │
│  Material / Cupertino   ← ready-made design widgets    │
│  Widgets                ← StatelessWidget, Row, Text   │
│  Rendering              ← layout and painting objects  │
│  Animation, Painting, Gestures, Foundation             │
├────────────────────────────────────────────────────────┤
│  ENGINE (C++)                                          │
│  Impeller / Skia (graphics), Dart runtime, text layout │
├────────────────────────────────────────────────────────┤
│  EMBEDDER (platform-specific)                          │
│  Android (Kotlin/Java), iOS (Swift/ObjC), web,         │
│  Windows, macOS, Linux: window, input, plugins         │
└────────────────────────────────────────────────────────┘
                         │
                         ▼
                 GPU → pixels on screen
```

- **The framework** is written in Dart, and you can read all of it. Press Ctrl+click on `Column` in VS Code and you land in its source code.
- **The engine** is written in C++. It runs your Dart code, lays out text, and talks to the GPU through a graphics library.
- **The embedder** is a small native app per platform. It creates a window (an Android `Activity`, an iOS `UIViewController`), passes touches and keyboard events to the engine, and hosts **plugins** that call native APIs such as the camera or GPS.

### Skia and Impeller

The graphics library is the part that turns "draw a rounded rectangle with a shadow" into GPU commands.

> **Difference:** **Skia vs Impeller.** **Skia** is Google's general-purpose 2D graphics library, also used by Chrome and Android. Flutter used it from the start. Skia compiled some GPU programs (**shaders**) the first time an effect appeared on screen, which caused a visible stutter called **shader compilation jank**, often on the first run of an animation. **Impeller** is Flutter's own newer renderer, designed so that all shaders are prepared ahead of time when the engine is built. That removes first-run jank. Impeller is the default on iOS and on modern Android devices; Skia is still used in some cases such as older Android devices and some other platforms. You normally do not choose between them; you just benefit.

> **From the past:** For years the most common complaint about Flutter on iPhones was a stutter the first time an animation ran. Skia compiled the small GPU programs called shaders at the moment they were first needed, and that compilation could take longer than a frame. The Flutter team first offered a workaround where developers recorded shaders in advance and bundled them with the app, but it was fiddly and never complete. So the team built a new renderer, **Impeller**, which prepares all of its shaders when the app is built. Impeller became the default on iOS in 2023, and the first-run stutter went away for most apps. The lesson for you: smoothness depends on the worst frame, not the average one, and sometimes the right fix is to redesign the system rather than patch it.

### Sixty (or 120) frames per second

To feel smooth, the screen must update 60 times a second on most phones, and 90 or 120 times a second on high-refresh screens. At 60 Hz, each frame has about **16 milliseconds**. In that time Flutter must run your `build` methods, lay out what changed, paint it, and hand it to the GPU.

```text
One frame (about 16 ms at 60 Hz)

 UI thread (your Dart code)          Raster thread (engine)
 ┌──────────────────────────┐
 │ 1. Animations tick       │
 │ 2. build()  dirty widgets│
 │ 3. layout   sizes/places │
 │ 4. paint    record draws │──► layer tree ──►┌─────────────────┐
 └──────────────────────────┘                  │ 5. rasterise on │
                                               │    the GPU      │
                                               └─────────────────┘
```

If either thread takes too long, a frame is dropped and the user sees **jank** (stutter). Section 19.21 shows how to find which thread is slow.

> **In one line:** Flutter draws every pixel itself with its own engine (Impeller or Skia), so one Dart codebase looks and performs the same on every platform without a bridge to native widgets.

> **Looking ahead:** Impeller is already the default on iOS and on most modern Android phones, and the Flutter team has been removing the options to switch back to Skia on newer devices. Expect Skia to remain only as a fallback for old Android devices and some other platforms for a while, and then to fade out on mobile. Expect new rendering features, such as better blur effects and custom shaders, to arrive for Impeller first. What to learn now: test your app on a real low-end Android phone as well as an iPhone, and learn to read the raster thread in DevTools so you can tell a rendering problem from a Dart problem.

## 19.2 Widgets, elements and render objects: the three trees

The most important idea in Flutter is this:

```text
UI = f(state)
```

You never say "change this label's text to 3". You describe what the screen **should** look like for the current data, in a `build` method, and Flutter works out what to change. This is the same **declarative** idea as React (Chapter 16). The difference is in how Flutter makes it fast.

### A widget is a description

A **widget** is an immutable (unchangeable) Dart object that describes part of the UI. It holds configuration, such as text, colour and padding. It is not on the screen. Creating a widget is about as cheap as creating any small Dart object.

```dart
// This is just a description. Nothing is drawn yet.
const Text('A+ needed at Mayo Hospital');
```

### Three trees

Flutter keeps three trees in memory.

```text
 WIDGET TREE              ELEMENT TREE               RENDER TREE
 (descriptions,           (long-lived, holds         (layout + paint,
  rebuilt often)           the State, links           expensive, kept
                           the other two)             and updated)

 MaterialApp ───────────► Element
   Scaffold ────────────► Element
     Center ────────────► RenderObjectElement ─────► RenderPositionedBox
       Column ──────────► RenderObjectElement ─────► RenderFlex
         Text('A+') ────► Element
           RichText ────► RenderObjectElement ─────► RenderParagraph
         Icon(...) ─────► Element ...
```

| Tree | Made of | Lifetime | Job |
|---|---|---|---|
| **Widget tree** | `Widget` objects | Thrown away and recreated on every rebuild | Describe the configuration |
| **Element tree** | `Element` objects | Lives as long as the widget stays in the same place | Hold `State`, compare old and new widgets, manage the render object |
| **Render tree** | `RenderObject`s (mostly `RenderBox`) | Kept and updated in place | Measure (layout), paint and hit-test (detect touches) |

Not every widget has a render object. `Text` is a "composition" widget that builds a `RichText`, and `RichText` owns the `RenderParagraph` that actually lays out the letters. Widgets like `Container` are made of several smaller widgets. Only the low-level ones, such as `Padding`, `Align`, `Row`, `Column`, `RichText` and `DecoratedBox`, create render objects.

### What happens on a rebuild

When you call `setState`, Flutter marks that element **dirty**. On the next frame, it calls `build` again and gets a fresh widget subtree. The element then compares each new widget with the old one in the same position:

```text
For each child position:

  old widget         new widget         result
  ─────────────────  ─────────────────  ─────────────────────────────────
  Text('3 donors')   Text('4 donors')   same type and key → UPDATE element,
                                         render object gets the new text
  Text('...')        Icon(...)          different type → DESTROY old element
                                         and render object, CREATE new ones
  identical object   identical object   (a const widget) → SKIP the subtree
```

The rule is in `Widget.canUpdate`: an element is reused if the new widget has the **same runtime type** and the **same key** as the old one. This is why rebuilding a whole screen is usually cheap. Only the small, cheap widget objects are recreated; the expensive render objects are reused and only the changed properties are updated.

> **Key idea:** Widgets are cheap, immutable blueprints that are recreated all the time. Elements and render objects are long-lived and expensive, and Flutter keeps them whenever the type and key of the widget at that position stay the same.

> **Difference:** **Flutter vs React rendering.** Both are declarative and both compare old and new descriptions. React compares a virtual DOM and then updates the browser's real DOM, which the browser lays out and paints. Flutter compares widgets against elements and then updates its **own** render objects, which Flutter lays out and paints itself. There is no DOM and no platform widget underneath; the render tree is the final step before pixels.

> **In one line:** The widget tree describes, the element tree remembers and decides, and the render tree measures and paints.

> **From the past:** In 2019 both big mobile platforms moved to the same idea Flutter had used since its start. In May 2019 Google announced **Jetpack Compose**, a new way to build Android screens from functions that describe the UI. In June 2019 Apple introduced **SwiftUI** at its developer conference, which does the same for iOS. Before that, native mobile UIs were built by creating view objects and changing them step by step, which made it easy for the screen and the data to drift apart. Now Flutter, Compose, SwiftUI and React all say: describe what the screen should look like for the current state, and let the framework work out the changes. The lesson for you: the widget-tree model is not a Flutter quirk. Once you understand it, you can move between modern UI frameworks much more easily.

## 19.3 Installing Flutter and creating a project

### Installing the SDK

The Flutter SDK includes the Dart SDK, so you do not install Dart separately. Follow the official guide at `docs.flutter.dev` for your operating system. On Linux the usual manual steps are:

```bash
# 1. Download and extract the stable SDK (or use git)
cd ~/development
git clone https://github.com/flutter/flutter.git -b stable

# 2. Add flutter/bin to PATH (Chapter 3), then reload the shell
echo 'export PATH="$HOME/development/flutter/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc

# 3. Check the installation
flutter --version
flutter doctor
```

> **Tip:** On a team, use a version manager such as **FVM** (Flutter Version Management) so each project pins its own Flutter version: `dart pub global activate fvm`, then `fvm use stable` inside the project. This avoids "it builds on my laptop" problems when teammates have different Flutter versions.

### `flutter doctor`

`flutter doctor` checks everything Flutter needs and tells you what is missing.

```text
$ flutter doctor
Doctor summary (to see all details, run flutter doctor -v):
[✓] Flutter (Channel stable, 3.x.x, on Ubuntu 24.04 LTS)
[✓] Android toolchain - develop for Android devices (Android SDK 35.0.0)
[✗] Chrome - develop for the web (Cannot find Chrome executable)
[✓] Linux toolchain - develop for Linux desktop
[✓] Android Studio
[✓] VS Code
[✓] Connected device (2 available)
[✓] Network resources
```

| Check | What it needs | Typical fix |
|---|---|---|
| Android toolchain | Android SDK, command-line tools, accepted licences | Install Android Studio, then `flutter doctor --android-licenses` |
| Xcode (macOS only) | Xcode and CocoaPods for iOS builds | Install Xcode from the App Store, `sudo gem install cocoapods` or Homebrew |
| Chrome | A Chrome or Chromium binary for web builds | Install Chrome or set `CHROME_EXECUTABLE` |
| Connected device | An emulator, simulator or USB phone with debugging on | Start an emulator, or enable USB debugging on the phone |

You only need the parts for the platforms you build for. Building iOS apps requires a Mac.

### Creating and running a project

```bash
flutter create bloodbridge                          # a new app with the counter demo
flutter create --org com.willaye bloodbridge        # sets the Android package / iOS bundle ID
flutter create --platforms=android,ios bloodbridge  # only the platforms you need
flutter create --empty bloodbridge                  # a minimal "Hello World" app

cd bloodbridge
flutter devices              # list emulators, phones, Chrome, desktop
flutter emulators --launch Pixel_8_API_35   # start an Android emulator by its ID
flutter run                  # build and run on the connected device
flutter run -d chrome        # run on a specific device ID
flutter pub get              # install dependencies from pubspec.yaml
flutter pub add google_fonts # add a package (also runs pub get)
flutter analyze              # static analysis using analysis_options.yaml
flutter test                 # run tests in test/
dart format .                # format all Dart files
flutter clean                # delete build/ and caches when builds act strangely
```

> **Warning:** The `--org` value becomes part of your app's permanent identity on Google Play and the App Store (for example `com.willaye.bloodbridge`). Once the app is published, you cannot change it without publishing a different app. Choose it carefully at `flutter create` time.

While `flutter run` is active, the terminal accepts single keys:

| Key | Action |
|---|---|
| `r` | Hot reload (section 19.22) |
| `R` | Hot restart |
| `p` | Toggle the debug paint overlay (shows layout boxes) |
| `o` | Switch between Android and iOS look (platform override) |
| `v` | Open Flutter DevTools in the browser |
| `q` | Quit |

> **In one line:** `flutter doctor` checks your setup, `flutter create` makes a project, `flutter run` builds and starts it with hot reload, and `flutter pub add` installs packages.

## 19.4 The project structure

```text
bloodbridge/
├── android/               native Android host app (Gradle, Kotlin, manifest)
│   └── app/
│       ├── build.gradle.kts   applicationId, minSdk, signing
│       └── src/main/AndroidManifest.xml   permissions, app name
├── ios/                   native iOS host app (Xcode project, Info.plist)
├── web/                   index.html, icons, manifest for the web build
├── linux/ macos/ windows/ desktop host apps (only if those platforms exist)
├── lib/                   ALL your Dart code lives here
│   └── main.dart          the entry point: void main()
├── test/                  unit and widget tests (flutter test)
│   └── widget_test.dart
├── assets/                (you create it) images, fonts, JSON files
├── build/                 generated output; never edit, never commit
├── .dart_tool/            generated tool data; never commit
├── pubspec.yaml           name, version, dependencies, assets, fonts
├── pubspec.lock           exact resolved versions (commit it for apps)
├── analysis_options.yaml  lint rules for flutter analyze
└── README.md
```

You will spend almost all your time in `lib/` and `test/`. You open `android/` and `ios/` to add permissions, change the app name, set the minimum OS version, or sign release builds (Chapter 21).

A growing app organises `lib/` by feature. Chapter 20 develops this into a full clean architecture; at this stage a simple layout is enough:

```text
lib/
├── main.dart                  runApp(...)
├── app.dart                   MaterialApp, theme, routes
├── theme/
│   └── app_theme.dart         ThemeData for light and dark
├── features/
│   ├── donors/
│   │   ├── donor_list_screen.dart
│   │   └── widgets/donor_card.dart
│   └── requests/
│       └── request_blood_screen.dart
└── shared/
    └── widgets/               buttons, empty states used everywhere
```

### `pubspec.yaml` for a Flutter app

You met `pubspec.yaml` for pure Dart in Chapter 18. A Flutter app adds a `flutter:` section.

```yaml
name: bloodbridge                 # package name: lowercase_with_underscores
description: "Blood donor matching for Pakistan."
publish_to: 'none'                # an app, never published to pub.dev

version: 1.0.0+1                  # versionName+versionCode (build number), see Chapter 21

environment:
  sdk: ^3.8.0                     # the Dart SDK range this app supports

dependencies:
  flutter:
    sdk: flutter                  # the Flutter framework itself
  cupertino_icons: ^1.0.8         # iOS-style icon font
  google_fonts: ^6.2.1            # fonts downloaded or bundled at runtime

dev_dependencies:
  flutter_test:
    sdk: flutter                  # widget testing
  flutter_lints: ^6.0.0           # the recommended lint rules

flutter:
  uses-material-design: true      # bundle the Material Icons font
  assets:                         # files the app can load at runtime
    - assets/images/              # a trailing slash includes every file in the folder
    - assets/data/blood_groups.json
  fonts:
    - family: Inter               # the name you use in TextStyle(fontFamily: 'Inter')
      fonts:
        - asset: assets/fonts/Inter-Regular.ttf
        - asset: assets/fonts/Inter-Bold.ttf
          weight: 700
```

The version numbers above are examples. Use `flutter pub add <package>` so you always get the current compatible version.

> **Common mistake:** Indenting `assets:` or `fonts:` at the wrong level, or forgetting the `flutter:` parent. YAML is indentation-sensitive (two spaces, never tabs). A wrongly indented asset is silently ignored, and at runtime you get "Unable to load asset". After editing `pubspec.yaml`, run `flutter pub get` and do a full restart, because new assets are not picked up by hot reload.

`analysis_options.yaml` turns on lints (style and bug checks) for `flutter analyze` and your editor:

```yaml
include: package:flutter_lints/flutter.yaml   # the recommended rule set

linter:
  rules:
    prefer_const_constructors: true            # nudge you to use const (section 19.21)
    avoid_print: true                          # use debugPrint or a logger instead
    require_trailing_commas: true              # nicer formatting of widget trees
```

## 19.5 `main.dart`, `runApp` and the app widget

Here is the smallest useful Flutter app.

```dart
import 'package:flutter/material.dart'; // Material widgets + the whole widgets layer

void main() {
  // runApp takes a widget and makes it the root of the widget tree.
  // It fills the whole screen with it.
  runApp(const BloodBridgeApp());
}

class BloodBridgeApp extends StatelessWidget {
  const BloodBridgeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'BloodBridge',               // used by the OS task switcher
      debugShowCheckedModeBanner: false,  // hide the red "DEBUG" ribbon
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.red),
      ),
      home: const HomeScreen(),           // the first screen
    );
  }
}

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    // Scaffold is the standard page layout: app bar, body, FAB, drawers, snack bars.
    return Scaffold(
      appBar: AppBar(title: const Text('BloodBridge')),
      body: const Center(child: Text('Find donors near you')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () {},
        icon: const Icon(Icons.bloodtype),
        label: const Text('Request blood'),
      ),
    );
  }
}
```

### What `main` may also do

Some setup must happen before `runApp`: loading saved settings, initialising Firebase (Chapter 21), or locking the screen orientation. Any code that talks to the engine before `runApp` must first call `WidgetsFlutterBinding.ensureInitialized()`.

```dart
import 'package:flutter/material.dart';
import 'package:flutter/services.dart'; // SystemChrome, DeviceOrientation

Future<void> main() async {
  // Connects the framework to the engine early, so plugins and SystemChrome work.
  WidgetsFlutterBinding.ensureInitialized();

  // NOX's driver screen only makes sense in portrait.
  await SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);

  runApp(const NoxApp());
}

class NoxApp extends StatelessWidget {
  const NoxApp({super.key});

  @override
  Widget build(BuildContext context) => const MaterialApp(home: Placeholder());
}
```

> **Common mistake:** Making `main` `async` and calling a plugin (such as `SharedPreferences.getInstance()` or `Firebase.initializeApp()`) before `runApp` without `WidgetsFlutterBinding.ensureInitialized()`. The app crashes with "Binding has not yet been initialized". Put that call on the first line of `main`.

### `MaterialApp`, `CupertinoApp` and `WidgetsApp`

The root widget sets up things every screen needs: a `Navigator` for screens, a theme, localisation (language and text direction), and a `MediaQuery` with the screen size.

> **Difference:** **`MaterialApp` vs `CupertinoApp` vs `WidgetsApp`.** `MaterialApp` uses Google's **Material Design** (Material 3 by default): `Scaffold`, `AppBar`, `FilledButton`, ripples on tap. `CupertinoApp` uses Apple's **iOS look**: `CupertinoPageScaffold`, `CupertinoButton`, iOS-style navigation bars. `WidgetsApp` is the bare base that both are built on, with no design system. Most apps, including all of the reader's, use `MaterialApp` on every platform and adapt small details per platform, such as `Switch.adaptive` or `CircularProgressIndicator.adaptive`, which pick the native look automatically.

```dart
import 'package:flutter/cupertino.dart';

// An iOS-styled app root, for comparison.
class ScamShieldIosApp extends StatelessWidget {
  const ScamShieldIosApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const CupertinoApp(
      home: CupertinoPageScaffold(
        navigationBar: CupertinoNavigationBar(middle: Text('ScamShield AI')),
        child: Center(child: Text('Paste a message to check')),
      ),
    );
  }
}
```

### `Scaffold`: the page skeleton

| `Scaffold` slot | What goes there |
|---|---|
| `appBar` | An `AppBar` (title, back button, actions) |
| `body` | The main content of the screen |
| `floatingActionButton` | The main action, such as "Request blood" |
| `bottomNavigationBar` | A `NavigationBar` with tabs |
| `drawer` / `endDrawer` | Side menus that slide in |
| `bottomSheet` | A persistent panel at the bottom |
| `backgroundColor` | Overrides the theme's surface colour |

`Scaffold` also provides the place where `SnackBar`s appear, through `ScaffoldMessenger.of(context).showSnackBar(...)`.

> **In one line:** `main` calls `runApp` with your root widget, the root is usually a `MaterialApp` that provides theme, navigation and media information, and each screen is usually a `Scaffold`.

> **Looking ahead:** Today the Material and Cupertino widget libraries ship inside the Flutter SDK, so a design update can only reach you with a new Flutter release. The Flutter team has announced plans to move them out into separate packages on pub.dev. If that happens, expect design libraries to update on their own schedule and expect you to add Material or Cupertino to `pubspec.yaml` like any other dependency. Expect more apps to build their own design system on top of the basic widgets layer. What to learn now: understand which widgets come from `widgets.dart` and which come from Material, so a change in packaging does not confuse you.

## 19.6 `StatelessWidget` vs `StatefulWidget`

Every widget you write extends one of two classes.

### `StatelessWidget`

A **stateless widget** has no data of its own that changes over time. Everything it shows comes from its constructor arguments (its **configuration**) and from the context (theme, screen size). Its `build` method is a pure description.

```dart
import 'package:flutter/material.dart';

/// Shows one donor. All data comes in through the constructor.
class DonorCard extends StatelessWidget {
  const DonorCard({
    super.key,
    required this.name,
    required this.bloodGroup,
    required this.distanceKm,
  });

  final String name;        // fields are final: widgets are immutable
  final String bloodGroup;
  final double distanceKm;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        leading: CircleAvatar(child: Text(bloodGroup)),
        title: Text(name),
        subtitle: Text('${distanceKm.toStringAsFixed(1)} km away'),
      ),
    );
  }
}
```

### `StatefulWidget` and `State`

A **stateful widget** has data that changes while it is on screen, such as a counter, whether a checkbox is ticked, or the result of a timer. It is split into **two classes**:

- the **widget** class, which is still immutable and holds the configuration;
- the **`State`** class, which is long-lived, holds the changing data, and has the `build` method.

```dart
import 'package:flutter/material.dart';

class UnitsSelector extends StatefulWidget {
  const UnitsSelector({super.key, this.max = 6});

  final int max; // configuration from the parent (immutable)

  @override
  State<UnitsSelector> createState() => _UnitsSelectorState();
}

// The underscore makes the State class private to this file (Chapter 18).
class _UnitsSelectorState extends State<UnitsSelector> {
  int _units = 1; // state: changes over time

  void _increment() {
    if (_units >= widget.max) return; // `widget` gives access to the configuration
    setState(() {
      _units++; // change the data INSIDE setState
    });
  }

  void _decrement() {
    if (_units <= 1) return;
    setState(() => _units--);
  }

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        IconButton(onPressed: _decrement, icon: const Icon(Icons.remove)),
        Text('$_units units', style: Theme.of(context).textTheme.titleMedium),
        IconButton(onPressed: _increment, icon: const Icon(Icons.add)),
      ],
    );
  }
}
```

Why two classes? Because the **widget** is recreated every time the parent rebuilds, while the **`State`** object belongs to the element and survives those rebuilds. If the data lived in the widget, it would be lost every time the parent rebuilt.

### What `setState` does

`setState` does two things: it runs your callback, then it marks the element **dirty** so `build` runs again on the next frame. It does **not** rebuild immediately and it does not rebuild the whole app; only this `State`'s subtree.

```text
tap "+"  →  _increment()  →  setState(() => _units++)
                                    │
                                    ├─ 1. run the closure: _units becomes 2
                                    └─ 2. mark element dirty
next frame (≤16 ms later)  →  build() runs  →  new Text('2 units')
                           →  element updates RenderParagraph text
```

> **Difference:** **`StatelessWidget` vs `StatefulWidget`.** A `StatelessWidget` gets everything from its constructor and context and rebuilds only when its parent passes new values or an inherited value (like the theme) changes. A `StatefulWidget` owns a `State` object that survives rebuilds and can trigger its own rebuild with `setState`. Start every widget as stateless. Make it stateful only when it must remember something that changes, or own an object that needs disposing, such as a `TextEditingController` or an `AnimationController`.

> **Common mistake:** Changing a field without `setState`, for example `_units++` on its own. The value changes in memory but nothing tells Flutter to rebuild, so the screen shows the old number until something else causes a rebuild. The opposite mistake is doing slow work inside `setState`, such as `setState(() async { await api.load(); })`. `setState` callbacks must be synchronous and quick: do the `await` first, then call `setState` with the result.

> **In one line:** Stateless widgets only describe; stateful widgets keep a long-lived `State` object and call `setState` to say "my data changed, rebuild me".

## 19.7 The `State` lifecycle

A `State` object goes through a fixed sequence of method calls. Knowing them tells you where to put setup code, where to react to new configuration, and where to clean up.

```text
           createState()            widget is inserted into the tree
                │
                ▼
           initState()              once: create controllers, subscribe
                │
                ▼
     didChangeDependencies()        after initState, and whenever an
                │                   InheritedWidget you depend on changes
                ▼
  ┌──────►   build()  ◄──────────┐  many times
  │             │                │
  │   setState()│     didUpdateWidget(old)   parent rebuilt with a new
  │             │                │           widget of the same type/key
  └─────────────┘                │
                                 │
           deactivate()             removed from the tree (may be reinserted
                │                   in the same frame if it has a GlobalKey)
                ▼
            dispose()               once: cancel, close, dispose everything
                │
                ▼
         mounted == false           calling setState now is an error
```

| Method | Called | Use it for | Do not |
|---|---|---|---|
| `initState` | Once, before the first `build` | Create controllers, start timers, subscribe to streams, start a one-time fetch | Use `Theme.of(context)` or `MediaQuery.of(context)` (inherited lookups are not allowed here yet) |
| `didChangeDependencies` | After `initState`, then whenever an inherited widget used by this `State` changes | Work that depends on `Theme`, `MediaQuery` or `Localizations` | Start heavy work every time without checking |
| `build` | After the above, after every `setState`, after `didUpdateWidget`, after a dependency change | Return widgets | Start network calls or create controllers (it runs very often) |
| `didUpdateWidget(oldWidget)` | When the parent rebuilds and gives a new widget object of the same type and key | Compare `oldWidget` with `widget` and react, such as restarting a timer if `interval` changed | Forget to call `super.didUpdateWidget(oldWidget)` |
| `deactivate` | When the element is removed from the tree | Rarely needed | |
| `dispose` | Once, when the `State` is removed for good | Dispose controllers, cancel subscriptions and timers | Call `setState` |

### A complete lifecycle example

NOX shows how long ago each vehicle last reported its location, and the label must update every second.

```dart
import 'dart:async';

import 'package:flutter/material.dart';

class LastSeenLabel extends StatefulWidget {
  const LastSeenLabel({super.key, required this.lastSeen});

  final DateTime lastSeen;

  @override
  State<LastSeenLabel> createState() => _LastSeenLabelState();
}

class _LastSeenLabelState extends State<LastSeenLabel> {
  Timer? _timer;
  late Duration _ago;

  @override
  void initState() {
    super.initState();                       // always call super first in initState
    _ago = DateTime.now().difference(widget.lastSeen);
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      setState(() => _ago = DateTime.now().difference(widget.lastSeen));
    });
  }

  @override
  void didUpdateWidget(covariant LastSeenLabel oldWidget) {
    super.didUpdateWidget(oldWidget);
    // A new GPS ping arrived: the parent passed a new lastSeen value.
    if (oldWidget.lastSeen != widget.lastSeen) {
      _ago = DateTime.now().difference(widget.lastSeen);
    }
  }

  @override
  void dispose() {
    _timer?.cancel();                        // stop the timer, or it keeps firing
    super.dispose();                         // always call super last in dispose
  }

  @override
  Widget build(BuildContext context) {
    final seconds = _ago.inSeconds;
    final color = seconds > 60 ? Theme.of(context).colorScheme.error : null;
    return Text('Last seen ${seconds}s ago', style: TextStyle(color: color));
  }
}
```

### `mounted` and async gaps

When you `await` something inside a `State`, the user may leave the screen before it finishes. Then the `State` is disposed and `setState` throws "setState() called after dispose()". Check `mounted` after every `await`.

```dart
Future<void> _loadDonors() async {
  setState(() => _loading = true);
  final donors = await _repository.nearby(radiusKm: 10); // the user may leave meanwhile
  if (!mounted) return;                                   // State is gone: stop here
  setState(() {
    _donors = donors;
    _loading = false;
  });
}
```

The same rule applies to using `context` after an `await` (for example `Navigator.of(context)` or `ScaffoldMessenger.of(context)`). The `use_build_context_synchronously` lint warns you about it.

> **Common mistake:** Forgetting `dispose`. A `Timer`, `StreamSubscription`, `AnimationController`, `TextEditingController`, `ScrollController` or `FocusNode` that is never disposed keeps running or keeps memory after the screen closes. In NOX, a forgotten location subscription keeps the GPS on and drains the battery. Rule: **whatever you create in `initState`, you clean up in `dispose`.**

> **Difference:** **`initState` vs `didChangeDependencies` vs `build`.** `initState` runs **once** and cannot read inherited widgets, so it is for one-time setup. `didChangeDependencies` runs after `initState` and again whenever an inherited value such as the theme or locale changes, so it is for setup that depends on `context`. `build` runs **many times** and must only describe the UI. A network call in `build` fires on every rebuild; a network call in `initState` fires once.

> **In one line:** Set up in `initState`, react to new configuration in `didUpdateWidget`, describe in `build`, clean up in `dispose`, and check `mounted` after every `await`.

## 19.8 `BuildContext`

Every `build` method receives a `BuildContext`. A **`BuildContext` is the element** for that widget, seen through a limited interface. It tells you **where this widget is in the tree**, and it is how a widget looks **up** the tree for things its ancestors provide.

```dart
// All of these walk UP the tree from `context` to find the nearest provider.
final theme = Theme.of(context);                   // nearest Theme
final size = MediaQuery.sizeOf(context);           // screen size from the MaterialApp
final messenger = ScaffoldMessenger.of(context);   // where snack bars appear
final navigator = Navigator.of(context);           // the nearest Navigator
```

These `.of(context)` methods are built on **`InheritedWidget`**, a special widget that makes data available to its whole subtree. When an inherited widget changes (for example, the user switches to dark mode), Flutter rebuilds every widget that called `.of(context)` on it. Chapter 20 shows how Provider and Riverpod build on the same idea.

> **Tip:** Prefer the narrow `MediaQuery` methods such as `MediaQuery.sizeOf(context)`, `MediaQuery.paddingOf(context)` and `MediaQuery.platformBrightnessOf(context)` over `MediaQuery.of(context).size`. The narrow methods only rebuild your widget when **that** value changes, not when anything in `MediaQuery` changes (such as the keyboard opening).

### The "context does not contain a Scaffold" problem

A context only sees its **ancestors**, never itself or its children. This causes a classic error.

```dart
import 'package:flutter/material.dart';

class BrokenScreen extends StatelessWidget {
  const BrokenScreen({super.key});

  @override
  Widget build(BuildContext context) {
    // `context` belongs to BrokenScreen, which is ABOVE the Scaffold below.
    return Scaffold(
      body: Center(
        child: ElevatedButton(
          // Scaffold.of(context) looks for a Scaffold ABOVE BrokenScreen: none exists.
          onPressed: () => Scaffold.of(context).openDrawer(), // throws at runtime
          child: const Text('Menu'),
        ),
      ),
      drawer: const Drawer(),
    );
  }
}
```

The fix is to get a context that is **below** the `Scaffold`, either with a `Builder` or by moving the button into its own widget.

```dart
import 'package:flutter/material.dart';

class FixedScreen extends StatelessWidget {
  const FixedScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      drawer: const Drawer(),
      body: Center(
        child: Builder(
          // This inner context belongs to the Builder, which is BELOW the Scaffold.
          builder: (innerContext) => ElevatedButton(
            onPressed: () => Scaffold.of(innerContext).openDrawer(),
            child: const Text('Menu'),
          ),
        ),
      ),
    );
  }
}
```

> **Common mistake:** Expecting `Theme.of(context)` inside a widget to see a `Theme` that the **same** `build` method creates lower down. A context looks only upwards. If you wrap part of a screen in `Theme(data: ..., child: ...)`, only widgets **inside** that child (with their own contexts) see the new theme.

> **In one line:** `BuildContext` is a widget's address in the element tree, and `X.of(context)` walks up from that address to find the nearest `X`.

## 19.9 Keys

Recall the rule from section 19.2: an element is reused when the new widget has the **same type and the same key**. Usually widgets have no key, and Flutter matches them by **position** among their siblings. That is fine until children of the same type **move**, are **inserted** or are **removed**, while their `State` must follow them.

### The bug keys fix

Imagine a reorderable list of BloodBridge requests, where each row is a `StatefulWidget` remembering whether its "Details" panel is expanded.

```text
Before: user expanded row 1 (O-)        After deleting "A+" (row 0)

position  widget         State          position  widget        State
  0       RequestTile A+ [collapsed]      0       RequestTile O- [collapsed] ✗
  1       RequestTile O- [EXPANDED]       1       RequestTile B+ [EXPANDED]  ✗
  2       RequestTile B+ [collapsed]

Without keys, States stay at their positions, so B+ now looks expanded.
```

With a key that identifies each request, Flutter matches old and new widgets by key, and the `State` moves with its request.

```dart
ListView(
  children: [
    for (final r in requests)
      RequestTile(key: ValueKey(r.id), request: r), // the database ID is a stable identity
  ],
)
```

### Kinds of keys

| Key | Identity based on | Typical use |
|---|---|---|
| `ValueKey(value)` | One value, such as a database ID | List items with a unique ID (the most common) |
| `ObjectKey(object)` | The identity of a whole object | Items without a single unique field |
| `UniqueKey()` | A brand-new identity every time it is created | Forcing a widget to be recreated (for example to restart an animation) |
| `GlobalKey` | Unique across the **whole app** | Accessing a widget's `State` from outside, such as `FormState` (section 19.18) |
| `PageStorageKey` | A value, plus saves scroll position | Keeping scroll position of lists in tabs |

> **Difference:** **`ValueKey` vs `UniqueKey` vs `GlobalKey`.** A `ValueKey` says "this is the same item as before if the value is equal", so state follows the item across rebuilds. A `UniqueKey` is never equal to any other, so a new one on each build **destroys and recreates** the state every time. A `GlobalKey` is unique in the entire app and lets you reach the `State` or `BuildContext` from elsewhere, but it is relatively expensive, so use it only when you need that access.

> **Common mistake:** Using the list **index** as a key: `key: ValueKey(index)`. The index is just the position, so it gives the same broken behaviour as no key. Use a stable identity from your data, such as the request ID from PostgreSQL. Another mistake is writing `key: UniqueKey()` inside `build` "to be safe", which wipes the state of that widget on every rebuild.

> **In one line:** Keys tell Flutter which old widget a new widget corresponds to, so use a `ValueKey` with a stable ID whenever stateful siblings of the same type can move, be added or be removed.

## 19.10 Layout: the one rule

Most Flutter layout confusion disappears once you know one sentence from the official documentation:

> **Remember:** Constraints go down. Sizes go up. Parent sets position.

Here is what that means, step by step:

```text
                ┌──────────────── PARENT ────────────────┐
                │                                        │
  1. Parent tells child:  "you must be between            │
     min and max width, and min and max height"          │
                │          (BoxConstraints)              │
                ▼                                        │
             CHILD                                       │
  2. Child picks its own size inside those limits,       │
     (after asking ITS children the same way)            │
                │                                        │
                ▼                                        │
  3. Child reports: "I am 120 × 48"                      │
                │                                        │
                ▼                                        │
  4. Parent decides WHERE the child goes (x, y offset)   │
                └────────────────────────────────────────┘
```

A **constraint** in Flutter is a `BoxConstraints` object with four numbers: `minWidth`, `maxWidth`, `minHeight` and `maxHeight`. Every render box receives one from its parent, and it **must** choose a size inside it.

| Constraint kind | Meaning | Example source |
|---|---|---|
| **Tight** | min equals max: the child has no choice | The screen gives the root widget exactly the screen size; `SizedBox(width: 100, height: 50)` |
| **Loose** | min is 0, max is some value: "anything up to this" | `Center`, `Align`, the `body` of a `Scaffold` |
| **Bounded** | max is a finite number | Most of the time |
| **Unbounded** | max is infinity in one direction | The main axis inside a `Column`, `Row` or scrolling list |

Three consequences surprise every beginner:

1. **A widget cannot choose any size it wants.** `Container(width: 100)` placed directly as the root of the app fills the whole screen anyway, because the screen gives a tight constraint. Wrap it in `Center` (which loosens the constraint) and it becomes 100 wide.
2. **A widget does not know its own position.** Only the parent decides where a child is placed, after the child has chosen a size.
3. **Some widgets cannot handle infinity.** A widget that wants to be "as big as possible" inside an unbounded direction has no sensible size. This is the source of the "unbounded height" error in section 19.14.

```dart
import 'package:flutter/material.dart';

void main() {
  runApp(
    // The screen gives a TIGHT constraint, so this red box fills the screen
    // even though we asked for 100 × 100.
    Container(width: 100, height: 100, color: Colors.red),
  );
}
```

```dart
import 'package:flutter/material.dart';

void main() {
  runApp(
    // Center turns the tight screen constraint into a LOOSE one
    // (0 to screen size), so the box can finally be 100 × 100.
    Center(
      child: Container(width: 100, height: 100, color: Colors.red),
    ),
  );
}
```

> **Try it:** In a new project, run both examples above. Then press `p` in the `flutter run` terminal to turn on **debug paint**, which draws the outline of every box. Open Flutter DevTools (`v`) and use the **Widget Inspector**'s layout explorer to see each widget's constraints and size.

> **Analogy:** Back on the building site: the room (parent) tells a wardrobe (child) "you may be up to 2 metres wide and 2.5 metres tall". The wardrobe chooses to be 1.2 by 2 metres. Then the room decides to place it against the left wall. The wardrobe never picks its own spot, and it cannot be 3 metres tall, however much it wants to.

> **In one line:** Every parent gives its child minimum and maximum sizes, the child picks a size within them, and the parent alone decides where the child goes.

## 19.11 The core layout widgets

### Single-child widgets

| Widget | What it does | Notes |
|---|---|---|
| `Padding` | Adds empty space around its child | `EdgeInsets.all(16)`, `.symmetric(horizontal: 16)`, `.only(top: 8)` |
| `SizedBox` | Forces a size, or is an empty gap | `SizedBox(height: 12)` is the usual spacer in a `Column` |
| `Center` | Centres its child, loosens constraints | A shortcut for `Align(alignment: Alignment.center)` |
| `Align` | Places its child at an alignment | `Alignment.topRight`, `Alignment(0.0, -0.5)` |
| `ConstrainedBox` | Adds extra constraints | `BoxConstraints(maxWidth: 600)` for readable text on tablets |
| `AspectRatio` | Sizes the child to a width/height ratio | Map previews: `AspectRatio(aspectRatio: 16 / 9)` |
| `FittedBox` | Scales its child down (or up) to fit | Large numbers on small screens |
| `DecoratedBox` | Paints a colour, border, gradient or shadow behind its child | |
| `Container` | A convenience combining padding, margin, size, alignment, decoration and constraints | |

`Container` is the widget beginners overuse. Internally it is just a stack of the simpler widgets above.

```text
Container(margin, padding, color/decoration, width, height, alignment, child)

   becomes roughly:

Padding(margin)
 └─ ConstrainedBox(width/height)
     └─ DecoratedBox(decoration)
         └─ Padding(padding)
             └─ Align(alignment)
                 └─ child
```

> **Difference:** **`Container` vs `SizedBox` vs `Padding`.** If you only need space around something, use `Padding`. If you only need a fixed size or a gap, use `SizedBox`, which can be `const`. Use `Container` (or `DecoratedBox`) when you need a decoration such as a background colour, rounded corners or a border, ideally combined with padding or size. Simpler widgets say what you mean, can often be `const`, and do less work.

```dart
import 'package:flutter/material.dart';

/// A blood group badge: rounded, tinted background, fixed size.
class BloodGroupBadge extends StatelessWidget {
  const BloodGroupBadge(this.group, {super.key});

  final String group;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      width: 48,
      height: 48,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: scheme.errorContainer,                 // a soft red from the theme
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: scheme.error, width: 1.5),
      ),
      child: Text(
        group,
        style: TextStyle(color: scheme.onErrorContainer, fontWeight: FontWeight.bold),
      ),
    );
  }
}
```

> **Common mistake:** Setting both `color:` and `decoration:` on a `Container`. Flutter throws an assertion error, because `color` is just a shortcut for `decoration: BoxDecoration(color: ...)`. Put the colour inside the `BoxDecoration`.

### `Row` and `Column`: flex layout

`Row` lays children out horizontally; `Column` lays them out vertically. Both are **flex** widgets (render object `RenderFlex`), very similar to CSS Flexbox (Chapter 12).

```text
Column                          Row
main axis = vertical ↓          main axis = horizontal →
cross axis = horizontal →       cross axis = vertical ↓

 ┌──────────┐                   ┌─────┬─────┬─────┐
 │ child 1  │                   │  1  │  2  │  3  │
 ├──────────┤                   └─────┴─────┴─────┘
 │ child 2  │
 ├──────────┤
 │ child 3  │
 └──────────┘
```

| Property | Controls | Common values |
|---|---|---|
| `mainAxisAlignment` | Spacing along the main axis | `start`, `center`, `end`, `spaceBetween`, `spaceAround`, `spaceEvenly` |
| `crossAxisAlignment` | Alignment across | `start`, `center` (default), `end`, `stretch`, `baseline` |
| `mainAxisSize` | How much main-axis space the flex takes | `max` (default: all available), `min` (just enough for children) |
| `spacing` | A fixed gap between children | `spacing: 12` instead of `SizedBox`es between every child |

```dart
import 'package:flutter/material.dart';

class RequestHeader extends StatelessWidget {
  const RequestHeader({super.key});

  @override
  Widget build(BuildContext context) {
    return const Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      spacing: 12, // a 12-pixel gap between each child
      children: [
        Icon(Icons.local_hospital),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start, // left-align the two texts
          mainAxisSize: MainAxisSize.min,              // only as tall as the texts
          children: [
            Text('Mayo Hospital, Lahore'),
            Text('Needed within 6 hours'),
          ],
        ),
      ],
    );
  }
}
```

### How a `Row` divides space: `Expanded` and `Flexible`

A `Row` lays out its children in two passes:

```text
Row, 300 px wide:  [Icon 24]  [Expanded flex:2]  [Expanded flex:1]  [Text 60]

Pass 1: lay out NON-flexible children with an unbounded main axis
        Icon → 24 px, Text → 60 px                used: 84 px
Pass 2: share the REMAINING space by flex factor  left: 216 px
        flex 2 → 144 px, flex 1 → 72 px
```

- **`Expanded`** forces its child to fill its share exactly (a tight constraint).
- **`Flexible`** lets its child be **up to** its share (a loose constraint), so it can be smaller.
- **`Spacer`** is an empty `Expanded`: it pushes siblings apart.

```dart
import 'package:flutter/material.dart';

class DonorRow extends StatelessWidget {
  const DonorRow({super.key, required this.name, required this.distance});

  final String name;
  final String distance;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        const Icon(Icons.person),
        const SizedBox(width: 8),
        // The name takes all remaining width and is cut off with "..." if too long.
        Expanded(
          child: Text(name, overflow: TextOverflow.ellipsis, maxLines: 1),
        ),
        Text(distance), // keeps its natural width at the end
      ],
    );
  }
}
```

> **Difference:** **`Expanded` vs `Flexible`.** Both share the leftover space of a `Row` or `Column` according to `flex`. `Expanded` makes the child **exactly** fill its share; `Flexible` (with the default `fit: FlexFit.loose`) lets the child be **at most** its share and smaller if it wants. `Expanded(child: x)` is the same as `Flexible(fit: FlexFit.tight, child: x)`. Use `Expanded` to fill space, `Flexible` to allow shrinking without forcing growth.

> **Common mistake:** Putting a long `Text` in a `Row` without `Expanded` or `Flexible`. In pass 1 the text gets unbounded width, measures itself as one long line, and the `Row` overflows with yellow and black stripes. Wrapping the `Text` in `Expanded` gives it a bounded width so it can wrap or show an ellipsis.

### `Wrap`: rows that break onto new lines

`Wrap` is like a `Row` that moves children to the next line when they run out of space, like words in a paragraph. It suits filter chips, such as blood group filters.

```dart
import 'package:flutter/material.dart';

class BloodGroupChips extends StatelessWidget {
  const BloodGroupChips({super.key, required this.selected, required this.onSelected});

  final String? selected;
  final ValueChanged<String> onSelected; // typedef for void Function(String)

  static const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 8,      // horizontal gap between chips
      runSpacing: 8,   // vertical gap between lines
      children: [
        for (final g in groups)
          ChoiceChip(
            label: Text(g),
            selected: g == selected,
            onSelected: (_) => onSelected(g),
          ),
      ],
    );
  }
}
```

### `Stack` and `Positioned`: layers

`Stack` paints its children **on top of each other**, the first child at the bottom. Children wrapped in `Positioned` are placed relative to the stack's edges; others are aligned by `alignment`.

```dart
import 'package:flutter/material.dart';

/// NOX: a vehicle avatar with a small status dot in the corner.
class VehicleAvatar extends StatelessWidget {
  const VehicleAvatar({super.key, required this.online});

  final bool online;

  @override
  Widget build(BuildContext context) {
    return Stack(
      clipBehavior: Clip.none, // allow the dot to stick out slightly
      children: [
        const CircleAvatar(radius: 24, child: Icon(Icons.directions_car)),
        Positioned(
          right: -2,
          bottom: -2,
          child: Container(
            width: 14,
            height: 14,
            decoration: BoxDecoration(
              color: online ? Colors.green : Colors.grey,
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white, width: 2),
            ),
          ),
        ),
      ],
    );
  }
}
```

A `Stack` sizes itself to its largest **non-positioned** child. `Positioned.fill(child: ...)` stretches a child over the whole stack, which is useful for a dark gradient over a photo.

> **Real-world example:** **NOX**'s live map screen is a `Stack`: the `GoogleMap` widget at the bottom filling the screen, a search bar `Positioned` at the top with `SafeArea`, a "re-centre" button `Positioned` at the bottom right, and an alert banner that slides in from the top when a device reports tampering. Each layer is a separate widget, so an alert arriving rebuilds only the banner, not the map.

> **In one line:** Use `Row` and `Column` for lines of widgets, `Expanded`/`Flexible` to share leftover space, `Wrap` for lines that break, and `Stack` with `Positioned` for layers.

## 19.12 Scrolling: lists, grids and slivers

A `Column` never scrolls. When content may be taller than the screen, you need a **scrollable** widget. Scrollables give their children an **unbounded** main axis ("be as tall as you like, I will scroll").

### `SingleChildScrollView`

Wraps one child (often a `Column`) and makes it scroll. It builds **all** children at once, so use it only for content of limited size, such as a form.

```dart
import 'package:flutter/material.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: SingleChildScrollView(
        padding: EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Profile'),
            // ... about 15 form fields: fine for SingleChildScrollView
          ],
        ),
      ),
    );
  }
}
```

### `ListView` and its constructors

| Constructor | Builds children | Use when |
|---|---|---|
| `ListView(children: [...])` | All at once | A short, fixed list (a settings page) |
| `ListView.builder(itemCount, itemBuilder)` | **Lazily**, only the ones on screen (plus a small buffer) | Long or unknown-length lists: donors, messages, alerts |
| `ListView.separated(..., separatorBuilder)` | Lazily, with a divider between items | Lists with dividers |
| `ListView.custom` | With a custom `SliverChildDelegate` | Advanced cases |

```dart
import 'package:flutter/material.dart';

class Donor {
  const Donor({required this.id, required this.name, required this.group, required this.km});
  final String id;
  final String name;
  final String group;
  final double km;
}

class DonorList extends StatelessWidget {
  const DonorList({super.key, required this.donors});

  final List<Donor> donors;

  @override
  Widget build(BuildContext context) {
    return ListView.separated(
      itemCount: donors.length,
      padding: const EdgeInsets.symmetric(vertical: 8),
      separatorBuilder: (context, index) => const Divider(height: 1),
      // Called only for rows that are about to appear on screen.
      itemBuilder: (context, index) {
        final d = donors[index];
        return ListTile(
          key: ValueKey(d.id),
          leading: CircleAvatar(child: Text(d.group)),
          title: Text(d.name),
          trailing: Text('${d.km.toStringAsFixed(1)} km'),
        );
      },
    );
  }
}
```

> **Difference:** **`ListView` vs `ListView.builder`.** The default constructor creates every child widget immediately, so 5,000 donors means 5,000 widgets built before the first frame. `ListView.builder` creates only the rows that are visible, then builds more as you scroll and throws away the ones that scroll far off. Use the plain constructor only for short, fixed lists. For anything from an API, use `.builder` or `.separated`.

> **Tip:** If every row has the same height, give the list `itemExtent: 72` (or a `prototypeItem`). Then Flutter does not need to measure each row to know where row 3,000 is, so jumping and fast scrolling become cheaper.

### `GridView`

```dart
import 'package:flutter/material.dart';

class PharmacyGrid extends StatelessWidget {
  const PharmacyGrid({super.key, required this.names});

  final List<String> names;

  @override
  Widget build(BuildContext context) {
    return GridView.builder(
      padding: const EdgeInsets.all(12),
      // As many columns as fit, each at most 200 px wide.
      gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
        maxCrossAxisExtent: 200,
        mainAxisSpacing: 12,
        crossAxisSpacing: 12,
        childAspectRatio: 3 / 2, // width : height of each tile
      ),
      itemCount: names.length,
      itemBuilder: (context, i) => Card(child: Center(child: Text(names[i]))),
    );
  }
}
```

`SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 2)` gives a fixed number of columns instead. The "max extent" version adapts to screen width automatically, which is better for tablets and the web.

### Slivers and `CustomScrollView`

A **sliver** is a piece of a scrollable area. `ListView` and `GridView` are actually convenience wrappers around a single sliver. When one screen needs **several** scrolling parts that scroll together, such as a collapsing header, a grid, then a list, you use `CustomScrollView` with a list of slivers.

```dart
import 'package:flutter/material.dart';

class RequestDetailScreen extends StatelessWidget {
  const RequestDetailScreen({super.key, required this.matchedDonors});

  final List<String> matchedDonors;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: CustomScrollView(
        slivers: [
          // An app bar that is tall at first and shrinks as you scroll.
          const SliverAppBar.large(title: Text('O- needed, Mayo Hospital')),
          // Any normal (box) widget must be wrapped to sit among slivers.
          const SliverToBoxAdapter(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Text('3 units required. Patient: surgery at 4 pm.'),
            ),
          ),
          // A lazily built list, as a sliver.
          SliverList.builder(
            itemCount: matchedDonors.length,
            itemBuilder: (context, i) => ListTile(title: Text(matchedDonors[i])),
          ),
          // Fills whatever space is left at the end.
          const SliverFillRemaining(
            hasScrollBody: false,
            child: Center(child: Text('End of matches')),
          ),
        ],
      ),
    );
  }
}
```

| Sliver | Box-widget equivalent |
|---|---|
| `SliverList.builder` | `ListView.builder` |
| `SliverGrid` | `GridView` |
| `SliverAppBar` | `AppBar` that can collapse, float or stay pinned |
| `SliverToBoxAdapter` | Wraps one ordinary widget |
| `SliverPadding` | `Padding` around a sliver |
| `SliverFillRemaining` | Fills the remaining viewport |

> **Difference:** **Box protocol vs sliver protocol.** Ordinary widgets (boxes) receive `BoxConstraints` (min/max width and height) and return a `Size`. Slivers receive `SliverConstraints` (how far the user has scrolled, how much of the viewport is left) and return `SliverGeometry` (how much space they take and paint). That is why a plain `Text` cannot be put directly in `slivers:`; wrap it in `SliverToBoxAdapter`. And a sliver cannot go in a `Column`.

> **In one line:** Use `SingleChildScrollView` for short content, `ListView.builder` and `GridView.builder` for long lists, and `CustomScrollView` with slivers when several scrolling sections must move as one.

## 19.13 Responsive and adaptive design

Your apps run on 5-inch phones, foldables, tablets, browsers and desktop windows that the user can resize. **Responsive** design means the layout changes with the available space. **Adaptive** design means the app also follows each platform's conventions, such as a bottom navigation bar on phones and a side navigation rail on wide screens.

### `MediaQuery`: facts about the screen

```dart
import 'package:flutter/material.dart';

class ScreenFacts extends StatelessWidget {
  const ScreenFacts({super.key});

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);              // logical pixels
    final padding = MediaQuery.paddingOf(context);        // notch, status bar
    final keyboard = MediaQuery.viewInsetsOf(context).bottom; // keyboard height
    final scale = MediaQuery.textScalerOf(context);       // user's font size setting
    return Text(
      'w=${size.width.round()} top=${padding.top} kb=$keyboard 16px→${scale.scale(16)}',
    );
  }
}
```

Sizes in Flutter are in **logical pixels**, not physical pixels. A logical pixel is about 1/160 of an inch on every device (similar to `dp` on Android and points on iOS), so a 48-pixel button is roughly the same physical size on every phone.

### `LayoutBuilder`: the space **this** widget has

`MediaQuery` tells you the size of the whole screen. `LayoutBuilder` gives you the **constraints from the parent**, which is what matters for a widget inside a split view or a dialog.

```dart
import 'package:flutter/material.dart';

class DonorsLayout extends StatelessWidget {
  const DonorsLayout({super.key, required this.list, required this.details});

  final Widget list;
  final Widget details;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        if (constraints.maxWidth >= 840) {
          // Wide (tablet landscape, desktop): list and details side by side.
          return Row(
            children: [
              SizedBox(width: 360, child: list),
              const VerticalDivider(width: 1),
              Expanded(child: details),
            ],
          );
        }
        return list; // Narrow: just the list; details open as a new screen.
      },
    );
  }
}
```

> **Difference:** **`MediaQuery` vs `LayoutBuilder`.** `MediaQuery` reports the **whole window**: size, safe-area padding, keyboard, text scale, brightness. `LayoutBuilder` reports the **constraints this widget's parent gives it**. A card inside the right half of a tablet should use `LayoutBuilder`, because the screen width is not the width it actually has. Use `MediaQuery` for window-level facts, such as the keyboard or safe areas.

### Breakpoints

Material 3 defines **window size classes**. A common simplification:

| Width (logical px) | Class | Typical layout |
|---|---|---|
| under 600 | Compact (phones) | One column, `NavigationBar` at the bottom |
| 600 to 839 | Medium (small tablets, foldables) | Two columns possible, `NavigationRail` at the side |
| 840 and above | Expanded (tablets, desktop) | List-detail layouts, permanent navigation |

### Safe areas, the keyboard and text scaling

- **`SafeArea`** adds padding so content avoids the notch, status bar, rounded corners and the gesture bar. `Scaffold` with an `AppBar` already handles the top; use `SafeArea` for screens without one.
- **The keyboard** shrinks the space available. `Scaffold` resizes its body by default (`resizeToAvoidBottomInset: true`), so a form should be scrollable or the keyboard will cover fields.
- **Text scaling**: users with poor eyesight raise their system font size. Never give text a fixed-height box it cannot grow out of. Test with large font settings.

> **Tip:** Design with **flexible** widgets (`Expanded`, `Flexible`, `Wrap`, `ConstrainedBox(maxWidth:)`) first, and add breakpoints only for real layout changes. Hard-coding widths like `width: 375` for "an iPhone" breaks on every other device.

> **In one line:** Use `LayoutBuilder` to react to the space a widget actually has, `MediaQuery` for screen-wide facts, a few breakpoints for real layout changes, and `SafeArea` around edge content.

> **From the past:** In 2017 Apple released the **iPhone X**, the first iPhone whose screen ran to the edges, with a cut-out at the top for the camera (the "notch") and a gesture bar at the bottom. Apps that assumed a plain rectangle suddenly had buttons hidden under the notch or text cut off by rounded corners. Apple added **safe area** guides in iOS 11 so apps could ask which part of the screen was really usable, and Android later added similar information for cut-outs. Flutter exposes the same idea through `MediaQuery.padding` and the `SafeArea` widget. The lesson for you: the screen is never just a rectangle of a known size. Wrap your pages in `SafeArea` and test on a phone with a notch or punch-hole camera.

> **Looking ahead:** Foldable phones and tablets are now common, and recent Android versions have started to ignore an app's request to lock orientation or size on large screens. Expect app stores and operating systems to keep pushing apps to work at any width, in split-screen and in windows. Expect phone-only layouts to look worse and worse on these devices. What to learn now: design with `LayoutBuilder` and a few breakpoints from the start, and test by resizing a desktop or web build of your app.

## 19.14 Debugging layout errors

Layout errors in Flutter have long messages, but they come from a small set of causes. Read the first lines of the error: they name the render object and the constraint problem.

### "A RenderFlex overflowed by N pixels"

The yellow and black striped bar. A `Row` or `Column` has children whose total size is larger than the space available.

```text
══╡ EXCEPTION CAUGHT BY RENDERING LIBRARY ╞══════════════════════
A RenderFlex overflowed by 42 pixels on the right.
The relevant error-causing widget was:
  Row  lib/features/donors/widgets/donor_card.dart:24:12
```

| Cause | Fix |
|---|---|
| A long `Text` in a `Row` | Wrap it in `Expanded` or `Flexible`, add `overflow: TextOverflow.ellipsis` |
| Too many fixed-width children | Use `Wrap`, or make some children `Flexible` |
| A `Column` taller than the screen (often when the keyboard opens) | Make it scrollable: `SingleChildScrollView` or a `ListView` |
| Large text scale setting | Avoid fixed heights; let text wrap |

### "Vertical viewport was given unbounded height"

This happens when a `ListView` (which wants to be as tall as possible) is placed directly inside a `Column` (which gives its children unbounded height).

```dart
// BROKEN: ListView inside Column with no bounded height.
Column(
  children: [
    const Text('Nearby donors'),
    ListView.builder(itemCount: 50, itemBuilder: (c, i) => Text('Donor $i')),
  ],
)
```

```dart
// FIXED: give the list the remaining space with Expanded.
Column(
  children: [
    const Text('Nearby donors'),
    Expanded(
      child: ListView.builder(itemCount: 50, itemBuilder: (c, i) => Text('Donor $i')),
    ),
  ],
)
```

> **Common mistake:** "Fixing" the unbounded-height error with `shrinkWrap: true` on a long `ListView` inside a `Column` or another scroll view. It removes the error, but `shrinkWrap` forces the list to build and measure **every** child to know its total height, which destroys lazy loading. For long lists, use `Expanded` or turn the whole screen into a `CustomScrollView` with slivers. `shrinkWrap` is acceptable only for a short list.

### Other errors you will meet

| Error message (start) | Meaning | Fix |
|---|---|---|
| "BoxConstraints forces an infinite width" | A widget that wants to fill width (such as a `TextField` or `ElevatedButton` with `minimumSize: Size.fromWidth(double.infinity)`) is inside a `Row` | Wrap it in `Expanded` or give it a `SizedBox(width: ...)` |
| "RenderBox was not laid out" | Usually a side effect of an earlier error; scroll up | Fix the **first** error in the log |
| "Incorrect use of ParentDataWidget" | `Expanded`/`Flexible` not directly inside a `Row`/`Column`/`Flex`, or `Positioned` not directly inside a `Stack` | Move it so its direct parent is the right widget |
| "setState() or markNeedsBuild() called during build" | You called `setState` (or something that does) while building | Move the call to an event handler, or schedule it after the frame with `WidgetsBinding.instance.addPostFrameCallback` |
| "A TextField ... InputDecorator ... cannot have an unbounded width" | A `TextField` in a `Row` | `Expanded(child: TextField(...))` |

### Tools for layout debugging

- **Debug paint** (`p` in the terminal, or `debugPaintSizeEnabled = true`) outlines every box.
- **Flutter DevTools → Widget Inspector**: click a widget on the device and see its constraints, size, and flex values. The **Layout Explorer** lets you change `mainAxisAlignment` and `flex` live.
- **Select Widget Mode** in VS Code's Flutter panel: tap a widget on the emulator to jump to its source line.

> **Real-world example:** In **ScamShield AI**, the result card showed the verdict label and a confidence badge in a `Row`. It looked fine in English, but the Urdu explanation ("یہ پیغام ممکنہ طور پر دھوکہ ہے") was longer and overflowed on small phones. The fix was `Expanded` around the text, `softWrap: true`, and testing with the device's largest font size. Right-to-left languages like Urdu also flip `Row` order automatically when `MaterialApp` has the Urdu locale, which is why `EdgeInsetsDirectional` and `AlignmentDirectional` (start/end instead of left/right) are worth using from day one.

> **In one line:** Almost every layout error is a constraint problem: something unbounded where it needs a limit, or something larger than its limit, and `Expanded`, scrolling or a fixed size fixes it.

## 19.15 Theming: `ThemeData`, `ColorScheme`, Material 3 and dark mode

A **theme** is a single object that describes colours, text styles and default widget styles for the whole app. Widgets such as `AppBar`, `FilledButton`, `Card` and `TextField` read the theme from `context` automatically. If you style every widget by hand, changing the brand colour means editing a hundred files; if you style through the theme, it means editing one line.

> **The problem it solved:** **Material Design** is Google's design system, introduced in 2014 to give Android and Google's web apps a consistent visual language. **Material 3** (also called Material You, 2021) added colour schemes generated from a single **seed colour**, larger rounded shapes, and new components such as `NavigationBar` and `FilledButton`. Flutter uses Material 3 by default since Flutter 3.16, so `useMaterial3: true` no longer needs to be written.

### `ColorScheme`: colours with roles

Material 3 does not think in terms of "red" and "grey". It thinks in **roles**. Each role has an "on" partner for content drawn on top of it, chosen so that text is readable.

| Role | Used for | Partner for text/icons on it |
|---|---|---|
| `primary` | Main buttons, active states | `onPrimary` |
| `primaryContainer` | Tinted backgrounds for emphasis | `onPrimaryContainer` |
| `secondary` / `tertiary` | Less prominent accents | `onSecondary` / `onTertiary` |
| `error` / `errorContainer` | Errors, urgent states | `onError` / `onErrorContainer` |
| `surface` | Backgrounds of cards, sheets, the page | `onSurface` |
| `surfaceContainerHighest` and friends | Layered surfaces at different elevations | `onSurfaceVariant` |
| `outline` / `outlineVariant` | Borders and dividers | |

`ColorScheme.fromSeed` generates the whole set, light or dark, from one colour.

### A full app theme

```dart
// lib/theme/app_theme.dart
import 'package:flutter/material.dart';

class AppTheme {
  AppTheme._(); // not meant to be instantiated

  static const _seed = Color(0xFFC62828); // BloodBridge red

  static ThemeData light() => _build(Brightness.light);
  static ThemeData dark() => _build(Brightness.dark);

  static ThemeData _build(Brightness brightness) {
    final scheme = ColorScheme.fromSeed(seedColor: _seed, brightness: brightness);
    final base = ThemeData(colorScheme: scheme, fontFamily: 'Inter');

    return base.copyWith(
      // Default styles for whole families of widgets.
      appBarTheme: AppBarTheme(
        centerTitle: false,
        backgroundColor: scheme.surface,
        foregroundColor: scheme.onSurface,
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        color: scheme.surfaceContainerLow,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      ),
      inputDecorationTheme: const InputDecorationTheme(
        border: OutlineInputBorder(),       // every TextField gets an outline
        filled: true,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)),
      ),
      // Text styles adjusted from the default Material 3 type scale.
      textTheme: base.textTheme.copyWith(
        headlineSmall: base.textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
      ),
    );
  }
}
```

```dart
// lib/app.dart
import 'package:flutter/material.dart';

import 'theme/app_theme.dart';

class BloodBridgeApp extends StatelessWidget {
  const BloodBridgeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'BloodBridge',
      theme: AppTheme.light(),         // used in light mode
      darkTheme: AppTheme.dark(),      // used in dark mode
      themeMode: ThemeMode.system,     // follow the phone's setting (or .light / .dark)
      home: const Scaffold(body: Center(child: Text('Hello'))),
    );
  }
}
```

### Reading the theme inside widgets

```dart
import 'package:flutter/material.dart';

class UrgentLabel extends StatelessWidget {
  const UrgentLabel({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    return Text(
      'URGENT',
      style: theme.textTheme.labelLarge?.copyWith(color: scheme.error),
    );
  }
}
```

> **Common mistake:** Hard-coding colours such as `Colors.white` for text and `Colors.black` for backgrounds. They look fine in light mode, then become invisible in dark mode (white text on a white card). Use colour roles from `Theme.of(context).colorScheme` (`onSurface`, `surface`, `primary`), which flip correctly between light and dark.

> **Note:** For transparent colours, current Flutter uses `color.withValues(alpha: 0.5)`. The older `withOpacity(0.5)` is deprecated, and you will still see it in older tutorials.

### Material 3 text styles

| Group | Styles (largest to smallest) | Typical use |
|---|---|---|
| Display | `displayLarge`, `displayMedium`, `displaySmall` | Very large numbers, hero text |
| Headline | `headlineLarge`, `headlineMedium`, `headlineSmall` | Screen titles |
| Title | `titleLarge`, `titleMedium`, `titleSmall` | App bar titles, card titles |
| Body | `bodyLarge`, `bodyMedium`, `bodySmall` | Paragraphs (default `Text` uses `bodyMedium`) |
| Label | `labelLarge`, `labelMedium`, `labelSmall` | Buttons, chips, captions |

### Fonts

There are two ways to use a custom font.

1. **Bundle the font files** as assets and declare them in `pubspec.yaml` (section 19.4), then set `fontFamily: 'Inter'` in `ThemeData`. This works offline and is what production apps usually do.
2. **The `google_fonts` package** fetches fonts from Google Fonts at runtime and caches them, which is convenient during design.

```dart
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart'; // flutter pub add google_fonts

ThemeData themeWithGoogleFonts() {
  final base = ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: Colors.red));
  // Replace every text style's font with Inter, keeping sizes and weights.
  return base.copyWith(textTheme: GoogleFonts.interTextTheme(base.textTheme));
}
```

> **Tip:** For Urdu text in ScamShield AI, bundle a font that supports Urdu script well (for example a Nastaliq or Naskh font), and set it as a **fallback** with `fontFamilyFallback` on the text style. Then English uses your brand font and Urdu characters fall back to the Urdu font automatically.

### Custom theme values with `ThemeExtension`

`ColorScheme` has no slot for "the colour of an O- badge" or "the warning orange for NOX speed alerts". A `ThemeExtension` adds your own typed values to the theme, with light and dark versions.

```dart
import 'package:flutter/material.dart';

@immutable
class StatusColors extends ThemeExtension<StatusColors> {
  const StatusColors({required this.online, required this.offline});

  final Color online;
  final Color offline;

  @override
  StatusColors copyWith({Color? online, Color? offline}) =>
      StatusColors(online: online ?? this.online, offline: offline ?? this.offline);

  // Used when animating between light and dark themes.
  @override
  StatusColors lerp(StatusColors? other, double t) {
    if (other == null) return this;
    return StatusColors(
      online: Color.lerp(online, other.online, t)!,
      offline: Color.lerp(offline, other.offline, t)!,
    );
  }
}

// Register it:   ThemeData(extensions: const [StatusColors(online: ..., offline: ...)])
// Read it:       Theme.of(context).extension<StatusColors>()!.online
```

> **Real-world example:** The reader's **portfolio site** keeps its warm brown and beige palette as CSS variables in one `:root` block (Chapter 13). A Flutter app does the same job with `ThemeData`: **NOX** generates its scheme from a dark navy seed, registers a `StatusColors` extension for online, idle and alert states, and supports `ThemeMode.system`. When the client asked for a lighter blue, the change was one seed value.

> **In one line:** Put all colours, fonts and default widget styles in one `ThemeData` built from a `ColorScheme`, read them with `Theme.of(context)`, and provide both `theme` and `darkTheme`.

## 19.16 Text, images, assets and icons

### `Text` and `RichText`

```dart
import 'package:flutter/material.dart';

class MessagePreview extends StatelessWidget {
  const MessagePreview({super.key, required this.body});

  final String body;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          body,
          maxLines: 3,                         // at most 3 lines
          overflow: TextOverflow.ellipsis,     // then "..."
          style: theme.textTheme.bodyLarge,
          textAlign: TextAlign.start,          // start/end respect right-to-left languages
        ),
        // Text.rich: one paragraph with several styles.
        Text.rich(
          TextSpan(
            text: 'Verdict: ',
            style: theme.textTheme.bodyMedium,
            children: [
              TextSpan(
                text: 'likely scam',
                style: TextStyle(color: theme.colorScheme.error, fontWeight: FontWeight.bold),
              ),
            ],
          ),
        ),
        const SelectableText('Ref: SS-2041'), // the user can select and copy this
      ],
    );
  }
}
```

### Assets and images

**Assets** are files bundled inside the app: images, fonts, JSON. You declare them in `pubspec.yaml` and load them by path.

```text
assets/
├── images/
│   ├── logo.png          base image (1x)
│   ├── 2.0x/logo.png     for high-density screens
│   └── 3.0x/logo.png     for very high-density screens
└── data/
    └── blood_groups.json
```

Flutter picks the best resolution variant automatically when you provide `2.0x/` and `3.0x/` folders.

```dart
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show rootBundle;

class ImagesDemo extends StatelessWidget {
  const ImagesDemo({super.key, required this.avatarUrl});

  final String avatarUrl;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        // 1. An image bundled with the app.
        Image.asset('assets/images/logo.png', height: 64),

        // 2. An image from the internet, with loading and error states.
        Image.network(
          avatarUrl,
          width: 96,
          height: 96,
          fit: BoxFit.cover,                  // fill the box, cropping if needed
          cacheWidth: 192,                    // decode at a smaller size to save memory
          loadingBuilder: (context, child, progress) =>
              progress == null ? child : const CircularProgressIndicator(),
          errorBuilder: (context, error, stack) => const Icon(Icons.broken_image),
        ),

        // 3. As a background of an avatar.
        CircleAvatar(radius: 24, backgroundImage: NetworkImage(avatarUrl)),
      ],
    );
  }
}

// Loading a JSON asset (for example a fixed blood compatibility table).
Future<Map<String, dynamic>> loadCompatibility() async {
  final raw = await rootBundle.loadString('assets/data/blood_groups.json');
  return jsonDecode(raw) as Map<String, dynamic>;
}
```

| `BoxFit` | Effect |
|---|---|
| `cover` | Fill the box completely, crop what does not fit (profile photos) |
| `contain` | Show the whole image inside the box, may leave empty space (logos) |
| `fill` | Stretch to the box, distorting the image |
| `fitWidth` / `fitHeight` | Match one dimension |
| `none` | Original size, centred |

> **Tip:** `Image.network` caches images in memory only for the current session. For lists of donor or pharmacy photos, the `cached_network_image` package also caches on disk, so images load instantly the next time the app opens. For icons and simple illustrations, prefer SVG with the `flutter_svg` package, which stays sharp at every size.

> **Common mistake:** Decoding a 4000 × 3000 pixel camera photo into a 48-pixel avatar. Each full-size decoded image can use tens of megabytes of memory, and a list of them causes jank or out-of-memory crashes on cheap phones. Use `cacheWidth`/`cacheHeight` (or `ResizeImage`), and ask the backend for thumbnails.

### Icons

```dart
import 'package:flutter/material.dart';

const icons = Row(
  children: [
    Icon(Icons.bloodtype, size: 32, semanticLabel: 'Blood type'), // read by screen readers
    Icon(Icons.location_on_outlined),                             // outlined variant
    Icon(Icons.warning_amber_rounded, color: Colors.orange),      // rounded variant
  ],
);
```

`Icons` contains the Material icon set (enabled by `uses-material-design: true`). `CupertinoIcons` from `cupertino_icons` holds iOS-style icons. Always give meaningful icons a `semanticLabel`, or put them in a widget that has one, such as an `IconButton` with a `tooltip`.

## 19.17 Buttons and user input widgets

Material 3 has a clear hierarchy of buttons, from most to least emphasis.

| Button | Look | Use for |
|---|---|---|
| `FilledButton` | Solid primary colour | The single main action on a screen ("Send request") |
| `FilledButton.tonal` | Soft tinted fill | Important but secondary actions |
| `ElevatedButton` | Tinted with a shadow | When it must stand out from a patterned background |
| `OutlinedButton` | Border, no fill | Secondary actions ("Cancel") |
| `TextButton` | Text only | Low-emphasis actions, dialog buttons |
| `IconButton` (and `.filled`, `.outlined`) | An icon | Toolbar actions; always add a `tooltip` |
| `FloatingActionButton` | Floating round or extended | The main action of a whole screen |
| `SegmentedButton` | A group of toggles | Choosing one of 2 to 5 options |

```dart
import 'package:flutter/material.dart';

class RequestActions extends StatelessWidget {
  const RequestActions({super.key, required this.canSend, required this.onSend});

  final bool canSend;
  final VoidCallback onSend; // typedef for void Function()

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 8,
      children: [
        FilledButton.icon(
          // onPressed: null DISABLES the button and greys it out automatically.
          onPressed: canSend ? onSend : null,
          icon: const Icon(Icons.send),
          label: const Text('Send request'),
        ),
        OutlinedButton(
          onPressed: () => Navigator.of(context).maybePop(),
          child: const Text('Cancel'),
        ),
        IconButton(
          tooltip: 'Share request',              // shown on long press, read by screen readers
          onPressed: () {},
          icon: const Icon(Icons.share),
        ),
      ],
    );
  }
}
```

### Styling buttons and `WidgetStateProperty`

For simple styling, use `styleFrom`. For values that change with the button's state (pressed, hovered, disabled), `ButtonStyle` uses **`WidgetStateProperty`** (formerly `MaterialStateProperty`).

```dart
import 'package:flutter/material.dart';

final dangerStyle = FilledButton.styleFrom(
  backgroundColor: Colors.red.shade700,
  foregroundColor: Colors.white,
  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
);

final stateAwareStyle = ButtonStyle(
  backgroundColor: WidgetStateProperty.resolveWith((states) {
    if (states.contains(WidgetState.disabled)) return Colors.grey.shade400;
    if (states.contains(WidgetState.pressed)) return Colors.red.shade900;
    return Colors.red.shade700;
  }),
);
```

> **Difference:** **`onPressed: null` vs an empty function.** `onPressed: null` tells Flutter the button is **disabled**: it is greyed out, ignores taps, and screen readers announce it as disabled. `onPressed: () {}` is an **enabled** button that does nothing, which confuses users. Disable buttons by passing `null`, for example while a form is invalid or a request is already being sent.

### Choice widgets

```dart
import 'package:flutter/material.dart';

enum Urgency { normal, urgent, critical }

class UrgencyPicker extends StatelessWidget {
  const UrgencyPicker({super.key, required this.value, required this.onChanged});

  final Urgency value;
  final ValueChanged<Urgency> onChanged;

  @override
  Widget build(BuildContext context) {
    return SegmentedButton<Urgency>(
      segments: const [
        ButtonSegment(value: Urgency.normal, label: Text('Normal')),
        ButtonSegment(value: Urgency.urgent, label: Text('Urgent')),
        ButtonSegment(value: Urgency.critical, label: Text('Critical')),
      ],
      selected: {value},                              // a Set: it supports multi-select too
      onSelectionChanged: (set) => onChanged(set.first),
    );
  }
}
```

Other common inputs are `Checkbox`, `Switch`, `Slider`, `ChoiceChip` and `FilterChip`, and their list-row versions `CheckboxListTile` and `SwitchListTile`, which make the whole row tappable. All of them follow the same pattern: **the parent owns the value**, passes it in, and updates it in the `onChanged` callback.

> **Key idea:** Flutter input widgets are **controlled**: a `Switch` does not remember whether it is on. You pass `value:` and update your own state in `onChanged`. If you do not update the state, the switch springs back.

## 19.18 Forms, validation, `TextEditingController` and focus

### `TextField` and `TextEditingController`

A `TextField` shows editable text. To read or change its text from code, give it a **`TextEditingController`**. The controller is an object that holds the current text and selection, and notifies listeners when they change.

```dart
import 'package:flutter/material.dart';

class ScamCheckInput extends StatefulWidget {
  const ScamCheckInput({super.key, required this.onCheck});

  final ValueChanged<String> onCheck;

  @override
  State<ScamCheckInput> createState() => _ScamCheckInputState();
}

class _ScamCheckInputState extends State<ScamCheckInput> {
  final _controller = TextEditingController(); // created once, with the State

  @override
  void dispose() {
    _controller.dispose(); // controllers hold listeners: always dispose
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        TextField(
          controller: _controller,
          minLines: 3,
          maxLines: 8,
          decoration: const InputDecoration(
            labelText: 'Paste the SMS or WhatsApp message',
            hintText: 'e.g. Congratulations! You won Rs 50,000...',
          ),
        ),
        const SizedBox(height: 12),
        FilledButton(
          onPressed: () => widget.onCheck(_controller.text.trim()),
          child: const Text('Check message'),
        ),
        TextButton(onPressed: _controller.clear, child: const Text('Clear')),
      ],
    );
  }
}
```

> **Difference:** **`TextEditingController` vs `onChanged`.** `onChanged` gives you each new value as the user types; it is enough when you only need to react to typing (such as live search). A `TextEditingController` lets you **read** the text at any moment, **set** it from code (`controller.text = 'O-'`), clear it, move the cursor, and listen to changes. Use a controller when code needs to control the field, and remember to dispose it.

> **Common mistake:** Creating the controller inside `build`: `TextField(controller: TextEditingController())`. Every rebuild creates a new, empty controller, so the text vanishes and the cursor jumps. Create controllers as fields of a `State` (or in `initState`) and dispose them in `dispose`.

### `Form` and `TextFormField`

For several fields with validation, wrap them in a **`Form`**. Each field becomes a `TextFormField` with a `validator` function that returns an error message, or `null` if the value is valid. A `GlobalKey<FormState>` lets you validate all fields at once.

```dart
import 'package:flutter/material.dart';
import 'package:flutter/services.dart'; // FilteringTextInputFormatter

class DonorSignUpForm extends StatefulWidget {
  const DonorSignUpForm({super.key});

  @override
  State<DonorSignUpForm> createState() => _DonorSignUpFormState();
}

class _DonorSignUpFormState extends State<DonorSignUpForm> {
  final _formKey = GlobalKey<FormState>();   // access to the FormState from outside
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _phoneFocus = FocusNode();           // lets us move the cursor to the phone field
  String? _bloodGroup;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _phoneFocus.dispose();
    super.dispose();
  }

  void _submit() {
    // validate() runs every validator and shows the error texts. true if all passed.
    if (!_formKey.currentState!.validate()) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Registered ${_nameCtrl.text} ($_bloodGroup)')),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Form(
      key: _formKey,
      autovalidateMode: AutovalidateMode.onUserInteraction, // re-check after the user edits
      child: Column(
        spacing: 16,
        children: [
          TextFormField(
            controller: _nameCtrl,
            textInputAction: TextInputAction.next,     // keyboard shows "next"
            onFieldSubmitted: (_) => _phoneFocus.requestFocus(),
            decoration: const InputDecoration(labelText: 'Full name'),
            validator: (value) {
              if (value == null || value.trim().isEmpty) return 'Please enter your name';
              if (value.trim().length < 3) return 'Name is too short';
              return null;                               // null means valid
            },
          ),
          TextFormField(
            controller: _phoneCtrl,
            focusNode: _phoneFocus,
            keyboardType: TextInputType.phone,          // a number pad keyboard
            inputFormatters: [FilteringTextInputFormatter.digitsOnly], // block non-digits
            maxLength: 11,
            decoration: const InputDecoration(labelText: 'Mobile (03XXXXXXXXX)'),
            validator: (value) {
              final v = value ?? '';
              if (!RegExp(r'^03\d{9}$').hasMatch(v)) {
                return 'Enter an 11-digit number starting 03';
              }
              return null;
            },
          ),
          DropdownButtonFormField<String>(
            initialValue: _bloodGroup,
            decoration: const InputDecoration(labelText: 'Blood group'),
            items: const ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
                .map((g) => DropdownMenuItem(value: g, child: Text(g)))
                .toList(),
            onChanged: (g) => setState(() => _bloodGroup = g),
            validator: (g) => g == null ? 'Choose your blood group' : null,
          ),
          FilledButton(onPressed: _submit, child: const Text('Register as donor')),
        ],
      ),
    );
  }
}
```

| `TextField` / `TextFormField` property | What it does |
|---|---|
| `keyboardType` | Which keyboard: `text`, `number`, `phone`, `emailAddress`, `multiline`, `url` |
| `textInputAction` | The keyboard's action key: `next`, `done`, `search`, `send` |
| `obscureText` | Hide input (passwords) |
| `inputFormatters` | Block or reshape input as it is typed |
| `maxLength` / `maxLines` / `minLines` | Limits and height |
| `autofillHints` | Lets the OS offer saved names, emails, passwords (`AutofillHints.email`) |
| `readOnly` / `enabled` | Show but do not edit / grey out completely |
| `onChanged` / `onFieldSubmitted` | React to typing / pressing the action key |

> **Difference:** **`TextField` vs `TextFormField`.** `TextField` is the basic editable text widget. `TextFormField` wraps a `TextField` in a `FormField`, so it takes part in a surrounding `Form`: it has a `validator`, shows the error text under the field, and responds to `FormState.validate()`, `save()` and `reset()`. Use `TextField` for a single search box, and `TextFormField` inside forms that need validation.

> **Warning:** Client-side validation is for **user experience only**. Anyone can call your NestJS API directly with any data, skipping the Flutter app. The server must validate again (Chapter 23, `ValidationPipe` and DTOs). In BloodBridge, the app checks the phone format for helpful messages, and the API checks it again before saving to PostgreSQL.

### Focus and the keyboard

A **`FocusNode`** represents a field's ability to receive keyboard input. Use it to move focus (`requestFocus()`), remove focus (`unfocus()`), or react when a field gains or loses focus. To close the keyboard when the user taps outside a field:

```dart
import 'package:flutter/material.dart';

class DismissKeyboard extends StatelessWidget {
  const DismissKeyboard({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,                      // catch taps on empty space too
      onTap: () => FocusManager.instance.primaryFocus?.unfocus(), // hide the keyboard
      child: child,
    );
  }
}
```

> **In one line:** Use a `Form` with a `GlobalKey<FormState>` and `TextFormField` validators for input that must be checked, controllers when code needs the text, `FocusNode`s to move between fields, and always dispose both.

## 19.19 Gestures

Many widgets already handle taps (`ListTile.onTap`, buttons). For custom touch handling, use **`GestureDetector`** or **`InkWell`**.

```dart
import 'package:flutter/material.dart';

class AlertTile extends StatelessWidget {
  const AlertTile({
    super.key,
    required this.title,
    required this.onOpen,
    required this.onMute,
  });

  final String title;
  final VoidCallback onOpen;
  final VoidCallback onMute;

  @override
  Widget build(BuildContext context) {
    return Card(
      clipBehavior: Clip.antiAlias, // keep the ripple inside the rounded corners
      child: InkWell(
        onTap: onOpen,         // a short tap
        onLongPress: onMute,   // press and hold
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Text(title),
        ),
      ),
    );
  }
}
```

`GestureDetector` recognises many gestures: `onTap`, `onDoubleTap`, `onLongPress`, `onVerticalDragUpdate`, `onHorizontalDragUpdate`, `onPanUpdate` (drag in any direction) and `onScaleUpdate` (pinch to zoom and rotate). When several detectors compete for the same touch, Flutter's **gesture arena** decides which one wins: for example, a horizontal swipe inside a vertical list goes to the horizontal recogniser.

```dart
import 'package:flutter/material.dart';

/// A draggable "slide to confirm" knob for NOX's remote lock action.
class DraggableKnob extends StatefulWidget {
  const DraggableKnob({super.key});

  @override
  State<DraggableKnob> createState() => _DraggableKnobState();
}

class _DraggableKnobState extends State<DraggableKnob> {
  double _dx = 0;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onHorizontalDragUpdate: (details) {
        setState(() => _dx = (_dx + details.delta.dx).clamp(0, 240)); // follow the finger
      },
      onHorizontalDragEnd: (_) => setState(() => _dx = _dx > 200 ? 240 : 0), // snap
      child: Transform.translate(
        offset: Offset(_dx, 0),
        child: const CircleAvatar(radius: 28, child: Icon(Icons.lock)),
      ),
    );
  }
}
```

### `Dismissible`: swipe to remove

```dart
import 'package:flutter/material.dart';

Widget dismissibleAlert(String id, String text, void Function(String id) onDismissed) {
  return Dismissible(
    key: ValueKey(id),                     // required: identifies the row
    direction: DismissDirection.endToStart,
    background: Container(
      color: Colors.red,
      alignment: AlignmentDirectional.centerEnd,
      padding: const EdgeInsetsDirectional.only(end: 16),
      child: const Icon(Icons.delete, color: Colors.white),
    ),
    onDismissed: (_) => onDismissed(id),   // you MUST remove the item from your list here
    child: ListTile(title: Text(text)),
  );
}
```

> **Difference:** **`GestureDetector` vs `InkWell`.** `GestureDetector` only detects gestures; it draws nothing, and it supports every gesture type, including drags and scales. `InkWell` is a Material widget that detects taps and long presses **and** shows the ripple effect, which gives the user visual feedback. `InkWell` needs a `Material` ancestor (such as a `Card` or `Scaffold`) to draw the ripple on. Use `InkWell` for tappable Material surfaces, and `GestureDetector` for custom gestures or non-Material visuals.

> **Tip:** Make every tap target at least **48 × 48** logical pixels, the size recommended by Material accessibility guidelines. A 20-pixel icon with a `GestureDetector` is hard to hit; an `IconButton` already has a 48-pixel touch area.

> **In one line:** Use built-in `onTap` callbacks where they exist, `InkWell` for tappable Material surfaces with a ripple, `GestureDetector` for drags and custom gestures, and `Dismissible` for swipe-to-delete.

## 19.20 Animations

Animation in Flutter means changing a value over time (a size, a colour, a position) and rebuilding with each new value, up to 60 or 120 times a second. Flutter gives you three levels, from easy to fully controlled.

```text
Do I need full control (repeat, reverse, sequence, react to a gesture)?
        │
   no ──┴── yes
   │          │
   ▼          ▼
IMPLICIT    EXPLICIT
AnimatedX   AnimationController + Tween + AnimatedBuilder / XTransition
widgets
   │
   └─ moving a widget between two screens?  →  HERO
```

### Implicit animations: just change the value

**Implicit** animation widgets animate automatically whenever one of their properties changes. You change the value with `setState`; the widget animates from the old value to the new one.

| Widget | Animates |
|---|---|
| `AnimatedContainer` | Size, colour, padding, decoration, alignment |
| `AnimatedOpacity` | Opacity (fade in and out) |
| `AnimatedAlign` / `AnimatedPositioned` | Position |
| `AnimatedPadding` | Padding |
| `AnimatedScale` / `AnimatedRotation` / `AnimatedSlide` | Scale, rotation, offset |
| `AnimatedSwitcher` | Cross-fades between two **different** children |
| `AnimatedCrossFade` | Cross-fades between two given children |
| `TweenAnimationBuilder` | Any value you choose, with a builder |

```dart
import 'package:flutter/material.dart';

class AvailabilityToggle extends StatefulWidget {
  const AvailabilityToggle({super.key});

  @override
  State<AvailabilityToggle> createState() => _AvailabilityToggleState();
}

class _AvailabilityToggleState extends State<AvailabilityToggle> {
  bool _available = true;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return GestureDetector(
      onTap: () => setState(() => _available = !_available),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 300),   // how long the animation takes
        curve: Curves.easeOutCubic,                    // the speed profile
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
        decoration: BoxDecoration(
          color: _available ? scheme.primary : scheme.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(_available ? 24 : 8),
        ),
        child: AnimatedSwitcher(
          duration: const Duration(milliseconds: 200),
          // A different key tells AnimatedSwitcher the child has changed.
          child: Text(
            _available ? 'Available to donate' : 'Not available',
            key: ValueKey(_available),
            style: TextStyle(color: _available ? scheme.onPrimary : scheme.onSurface),
          ),
        ),
      ),
    );
  }
}
```

A **curve** describes how the value moves between start and end. `Curves.linear` moves at constant speed; `Curves.easeInOut` starts and ends slowly; `Curves.easeOutBack` overshoots slightly and settles. Non-linear curves feel more natural.

### Explicit animations: `AnimationController`

**Explicit** animations give you a controller that you start, stop, repeat and reverse yourself. The pieces are:

| Piece | What it is |
|---|---|
| `AnimationController` | Produces a value from 0.0 to 1.0 over a `duration`, one step per frame |
| `vsync` / `TickerProviderStateMixin` | Connects the controller to the screen refresh, and pauses it when the widget is not visible |
| `Tween<T>` | Maps 0.0–1.0 to a range you want, such as 1.0–1.3 or red–orange |
| `CurvedAnimation` | Applies a curve to the controller |
| `AnimatedBuilder` or `XTransition` widgets | Rebuild only the animated part on each tick |

NOX shows a pulsing red ring around a vehicle that has triggered an alert.

```dart
import 'package:flutter/material.dart';

class PulsingAlertDot extends StatefulWidget {
  const PulsingAlertDot({super.key});

  @override
  State<PulsingAlertDot> createState() => _PulsingAlertDotState();
}

// SingleTickerProviderStateMixin supplies the `vsync` for ONE controller.
class _PulsingAlertDotState extends State<PulsingAlertDot>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double> _scale;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,                                   // ticks only while visible
      duration: const Duration(milliseconds: 900),
    )..repeat(reverse: true);                        // 0→1→0→1 ... forever

    _scale = Tween<double>(begin: 1.0, end: 1.4).animate(
      CurvedAnimation(parent: _controller, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _controller.dispose();                           // stop ticking, free resources
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // ScaleTransition rebuilds only itself on each tick, not this whole widget.
    return ScaleTransition(
      scale: _scale,
      child: Container(
        width: 20,
        height: 20,
        decoration: const BoxDecoration(color: Colors.red, shape: BoxShape.circle),
      ),
    );
  }
}
```

When no ready-made transition fits (`FadeTransition`, `SlideTransition`, `RotationTransition`, `SizeTransition`), use `AnimatedBuilder`. Pass widgets that do not animate as its `child`, so they are built once and not on every frame.

```dart
import 'dart:math' as math;

import 'package:flutter/material.dart';

Widget spinningIcon(Animation<double> animation) {
  return AnimatedBuilder(
    animation: animation,
    child: const Icon(Icons.sync, size: 32),   // built ONCE
    builder: (context, child) => Transform.rotate(
      angle: animation.value * 2 * math.pi,    // recomputed every frame
      child: child,
    ),
  );
}
```

> **Difference:** **Implicit vs explicit animations.** An implicit animation (`AnimatedContainer`, `AnimatedOpacity`) runs **by itself** whenever you change a property: you only set the target value. An explicit animation uses an `AnimationController` that **you** drive: start, stop, repeat, reverse, or link to a drag gesture. Use implicit animations for simple "from A to B" changes, which are most of them. Use explicit ones for looping, sequenced or gesture-driven motion.

> **Common mistake:** Using `SingleTickerProviderStateMixin` and creating **two** controllers, which throws an error. Use `TickerProviderStateMixin` for several controllers. Equally common: forgetting to dispose the controller, which leaks a ticker and prints "AnimationController.dispose() called... was not disposed" warnings in debug mode.

### `Hero`: shared element transitions

A **`Hero`** animates a widget from one screen to the next, such as a donor's avatar flying from the list into the details screen. Give the widget the **same `tag`** on both screens; Flutter does the rest during navigation.

```dart
import 'package:flutter/material.dart';

class DonorAvatar extends StatelessWidget {
  const DonorAvatar({super.key, required this.donorId, required this.group, this.radius = 20});

  final String donorId;
  final String group;
  final double radius;

  @override
  Widget build(BuildContext context) {
    return Hero(
      tag: 'donor-avatar-$donorId',  // must be unique per screen, identical on both screens
      child: CircleAvatar(radius: radius, child: Text(group)),
    );
  }
}

// List screen:     DonorAvatar(donorId: d.id, group: d.group)
// Details screen:  DonorAvatar(donorId: d.id, group: d.group, radius: 56)
// Navigate with:   Navigator.of(context).push(MaterialPageRoute(builder: (_) => Details(d)));
```

> **Warning:** Animations cost battery and can make some users feel unwell. Respect the system's reduce-motion setting: `MediaQuery.disableAnimationsOf(context)` returns `true` when the user asked for fewer animations, and you can then use `Duration.zero` or skip decorative motion. This is the Flutter equivalent of `prefers-reduced-motion`, which the reader's portfolio site already respects.

> **In one line:** Change a property of an `AnimatedX` widget for simple animations, use an `AnimationController` with a `Tween` and a transition widget for controlled ones, and use `Hero` with a shared tag to fly a widget between screens.

## 19.21 Performance

Flutter is fast by default. Most performance problems come from a handful of habits: rebuilding too much, building too much at once, decoding images that are too large, and doing heavy work on the UI thread.

### Debug, profile and release modes

Never judge performance in debug mode.

| Mode | Command | Compiled | Use for |
|---|---|---|---|
| **Debug** | `flutter run` | JIT, with assertions and debugging hooks | Development, hot reload. Slow by design |
| **Profile** | `flutter run --profile` | AOT, close to release, with performance tracing | Measuring performance on a **real device** |
| **Release** | `flutter run --release`, `flutter build apk` | AOT, fully optimised, no debugging | What users get |

> **Difference:** **Debug vs profile vs release.** Debug mode runs Dart in a JIT virtual machine with extra checks, which enables hot reload but makes the app noticeably slower, especially on the first run of each screen. Profile mode is compiled ahead of time like release, but keeps enough tracing for DevTools to measure frames. Release mode removes all debug tooling and is the fastest. Always profile on a real, preferably low-end, device in profile mode; the emulator and debug mode both give misleading numbers.

### Habit 1: `const` widgets

A `const` widget is created once at compile time. When the parent rebuilds, Flutter sees that the new widget is **the identical object** as the old one, and skips rebuilding that whole subtree.

```dart
import 'package:flutter/material.dart';

// Every rebuild of the parent creates a NEW Padding and Text, then compares them.
Widget withoutConst() => Padding(padding: EdgeInsets.all(16), child: Text('Nearby donors'));

// The same object every time: Flutter skips this subtree on rebuilds.
Widget withConst() => const Padding(padding: EdgeInsets.all(16), child: Text('Nearby donors'));
```

To make your own widgets usable with `const`, give them a `const` constructor and `final` fields, as every example in this chapter does. The `prefer_const_constructors` lint points out where you can add `const`.

### Habit 2: rebuild as little as possible

`setState` rebuilds the **whole `State`'s subtree**. If a timer in the app bar calls `setState` on the whole screen, the entire list rebuilds every second.

```text
BEFORE: setState high up              AFTER: state pushed down

DonorScreen (StatefulWidget) ◄ setState  DonorScreen (Stateless)
 ├─ AppBar                                ├─ AppBar
 │   └─ Text(clock)                       │   └─ ClockText (Stateful) ◄ setState
 └─ ListView (500 rows) ← rebuilt!        └─ ListView (500 rows) ← untouched
```

Practical rules:

- **Push state down.** Move changing state into the smallest widget that needs it (like `ClockText` above).
- **Split big `build` methods into widget classes**, not helper methods. A separate `StatelessWidget` class can be `const` and is rebuilt only when needed. A helper method `Widget _buildHeader()` is always re-run with its parent.
- **Pass unchanging subtrees as `child`** to builders (`AnimatedBuilder`, `ValueListenableBuilder`, `LayoutBuilder` patterns), so they are built once.
- **Use `ValueListenableBuilder` or a state library** (Chapter 20) so only the widgets that read a value rebuild when it changes.

```dart
import 'package:flutter/material.dart';

// A ValueNotifier holds one value and notifies listeners when it changes.
final unreadAlerts = ValueNotifier<int>(0);

class AlertBadge extends StatelessWidget {
  const AlertBadge({super.key});

  @override
  Widget build(BuildContext context) {
    // Only this builder re-runs when unreadAlerts.value changes.
    return ValueListenableBuilder<int>(
      valueListenable: unreadAlerts,
      builder: (context, count, child) => Badge(
        isLabelVisible: count > 0,
        label: Text('$count'),
        child: child,                 // the icon is built once and reused
      ),
      child: const Icon(Icons.notifications),
    );
  }
}
```

> **Difference:** **Helper method vs widget class.** A method like `Widget _buildDonorTile(Donor d)` is just code inside the parent's `build`: it runs every time the parent builds, it cannot be `const`, and it shares the parent's `BuildContext`. A separate `class DonorTile extends StatelessWidget` gets its own element and context, can be `const`, can be skipped when unchanged, and shows up by name in DevTools. Use widget classes for anything reusable or non-trivial.

### Habit 3: build lazily, decode small, compute elsewhere

- Use `ListView.builder` and slivers for long lists (section 19.12).
- Decode images at display size with `cacheWidth` (section 19.16).
- Avoid `Opacity` on large animated subtrees; prefer `AnimatedOpacity`/`FadeTransition` or a colour with alpha. Avoid `saveLayer`-heavy effects such as `ShaderMask` and large `BackdropFilter` blurs in lists.
- Move heavy Dart work (parsing a 5 MB JSON response, image processing) off the UI thread with `Isolate.run` or Flutter's `compute` (Chapter 18, section 18.21).
- Wrap a frequently repainting widget (a live chart in NOX) in a `RepaintBoundary` so its repaints do not force the rest of the screen to repaint.

### Flutter DevTools

Open DevTools with `v` in the `flutter run` terminal, or from VS Code's command palette ("Flutter: Open DevTools").

| DevTools tab | Use it to |
|---|---|
| **Widget Inspector** | See the widget tree, constraints and sizes; find layout bugs |
| **Performance** | See each frame's UI and raster time; slow frames are shown in red |
| **CPU Profiler** | Find which Dart functions take the time |
| **Memory** | Find leaks (undisposed controllers, growing lists, large images) |
| **Network** | See HTTP requests and responses |
| **Logging** | See `debugPrint` and framework logs |

In the Performance tab, turn on **"Track widget builds"** to see which widgets rebuild in each frame. The **Rebuild stats** in the Inspector count how many times each widget has rebuilt; a number that climbs every second points at unnecessary `setState` calls.

> **Real-world example:** In **NOX**, the dispatcher's vehicle list jank came from one `StatefulWidget` at the top of the screen that received every Socket.IO location update (several per second for hundreds of vehicles) and called `setState`, rebuilding the whole list. Profiling in DevTools showed the UI thread at 30+ ms per frame. The fix was moving each row's live data into its own small listener widget, adding `const` to static parts, and throttling updates to once per second per vehicle (Chapter 25). Frame times dropped well under 16 ms.

> **In one line:** Measure in profile mode on a real device, use `const`, keep `setState` low in the tree, split UI into widget classes, build lists lazily, and use DevTools to find what actually rebuilds.

> **From the past:** In 2012 Google announced **Project Butter** with Android 4.1 Jelly Bean. Android had a reputation for feeling laggy next to the iPhone, even on fast hardware. The team synchronised drawing with the screen's refresh signal (vsync), added triple buffering and used tools to find frames that missed the 60-frames-per-second target. Android scrolling and animations became visibly smoother without new phones. The lesson for you: users notice missed frames more than raw speed, and the fix starts with measuring frame times. Flutter's performance overlay and DevTools frame chart give you the same view that Google's engineers used.

> **Looking ahead:** Screens that refresh 90 or 120 times per second, once found only on expensive phones, are now common in mid-range phones too. At 120 Hz each frame has about 8 milliseconds, half the budget of a 60 Hz screen. Expect users to notice stutter more, because smooth phones make slow apps stand out. Expect performance work to matter more in every app, not just games. What to learn now: build the habits in this section, profile on a real high-refresh device, and treat any frame over budget as a bug.

## 19.22 Hot reload, hot restart and full restart

Flutter's development loop is one of its biggest strengths. In debug mode, Dart runs in a JIT virtual machine, so Flutter can inject changed code into the running app.

| Action | How | What happens | Keeps state? | Takes |
|---|---|---|---|---|
| **Hot reload** | Save the file (IDE), or `r` | Injects changed code and re-runs `build` from the root | **Yes**: `State` objects, scroll positions and form text survive | Under a second |
| **Hot restart** | `R`, or the restart button | Recompiles and restarts the Dart app from `main` | **No**: all state is reset | A few seconds |
| **Full restart** | Stop and `flutter run` again | Rebuilds the native app too | No | Longer |

What hot reload **cannot** apply, so you need a hot restart:

- Changes to `main()` or to code that runs only once at startup.
- Changes to `initState` of a `State` that already exists (it does not run again).
- Changes to the **initial values** of global or `static` variables (already initialised).
- Changing a `StatelessWidget` to a `StatefulWidget` or back, changing enum types or generic type parameters.

What needs a **full restart** (stop and run again):

- Adding or changing assets or fonts in `pubspec.yaml`.
- Adding a package that has native (Android/iOS) code, such as a plugin.
- Changes in `android/` or `ios/` (permissions, Gradle files, `Info.plist`).

> **Difference:** **Hot reload vs hot restart.** Hot reload updates the code and re-runs `build` but **keeps** the current `State`, so you can tweak a padding value on a screen deep inside the app without navigating back to it. Hot restart throws away all state and starts again from `main`, which is necessary when the change affects startup code, `initState`, global variables or types. If a change "does not show up", try hot restart before debugging.

> **Common mistake:** Adding a plugin such as `geolocator` and pressing `r`, then getting `MissingPluginException`. The plugin's native code is not inside the running app yet. Stop the app and run `flutter run` again.

> **In one line:** Hot reload keeps state and updates `build`, hot restart resets state and re-runs `main`, and native or asset changes need a full rebuild.

> **From the past:** In 2012 the designer and programmer **Bret Victor** gave a talk called "Inventing on Principle". He showed tools where changing a number in the code instantly changed a running game or drawing, with no restart. His point was that creators need an immediate connection to what they are making, and that long edit, compile and run loops kill ideas. The talk spread widely among programmers and influenced live-coding tools, including the Playgrounds feature Apple built for Swift. Flutter's stateful hot reload brings the same idea to app development. The lesson for you: a fast feedback loop is a real productivity tool, so keep your app in a state where hot reload works, and notice when a change forces a full restart.

> **Looking ahead:** For a long time stateful hot reload worked on mobile and desktop but not on Flutter web, where developers had to use hot restart. The Flutter team has been adding stateful hot reload for web builds. Expect it to become the default for web development, so the edit loop feels the same on every platform. Expect similar work on faster builds and quicker restarts. What to learn now: understand which changes hot reload can apply and which need a restart, because that rule will stay the same as the tools spread.

## 19.23 Putting it all together: the BloodBridge "Request blood" screen

Now we build one complete, realistic screen that uses most of this chapter: a theme with light and dark modes, a stateless/stateful split, a validated `Form` with controllers and focus, blood group chips with `Wrap`, a units selector, a `SegmentedButton`, a date picker, responsive width, an animated submit button, and a widget test. Networking is faked with `Future.delayed`; Chapter 20 replaces it with a real Dio call to the NestJS API.

### The files

```text
lib/
├── main.dart                               runApp
├── app.dart                                MaterialApp + themes
├── theme/
│   └── app_theme.dart                      AppTheme from section 19.15
└── features/
    └── requests/
        ├── blood_request.dart              a plain Dart model
        ├── request_blood_screen.dart       the screen and its form
        └── widgets/
            ├── blood_group_picker.dart     Wrap of ChoiceChips
            └── units_stepper.dart          − 2 units +
test/
└── request_blood_screen_test.dart          a widget test
```

### `main.dart` and `app.dart`

```dart
// lib/main.dart
import 'package:flutter/material.dart';

import 'app.dart';

void main() => runApp(const BloodBridgeApp());
```

```dart
// lib/app.dart
import 'package:flutter/material.dart';

import 'features/requests/request_blood_screen.dart';
import 'theme/app_theme.dart';

class BloodBridgeApp extends StatelessWidget {
  const BloodBridgeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'BloodBridge',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: ThemeMode.system,
      home: const RequestBloodScreen(),
    );
  }
}
```

### The model

```dart
// lib/features/requests/blood_request.dart
enum Urgency { normal, urgent, critical }

class BloodRequest {
  const BloodRequest({
    required this.patientName,
    required this.hospital,
    required this.bloodGroup,
    required this.units,
    required this.urgency,
    required this.neededBy,
  });

  final String patientName;
  final String hospital;
  final String bloodGroup;
  final int units;
  final Urgency urgency;
  final DateTime neededBy;

  // The JSON body the NestJS API will expect in Chapter 20.
  Map<String, dynamic> toJson() => {
        'patientName': patientName,
        'hospital': hospital,
        'bloodGroup': bloodGroup,
        'units': units,
        'urgency': urgency.name,
        'neededBy': neededBy.toUtc().toIso8601String(),
      };
}
```

### Two small stateless widgets

Both widgets are **controlled**: they receive the current value and report changes through a callback. The screen owns the state.

```dart
// lib/features/requests/widgets/blood_group_picker.dart
import 'package:flutter/material.dart';

class BloodGroupPicker extends StatelessWidget {
  const BloodGroupPicker({
    super.key,
    required this.value,
    required this.onChanged,
    this.errorText,
  });

  final String? value;
  final ValueChanged<String> onChanged;
  final String? errorText;

  static const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 8,
      children: [
        Text('Blood group', style: theme.textTheme.titleSmall),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final g in groups)
              ChoiceChip(
                key: ValueKey('group-$g'),          // also handy for finding it in tests
                label: Text(g),
                selected: g == value,
                onSelected: (_) => onChanged(g),
              ),
          ],
        ),
        if (errorText != null)
          Text(errorText!, style: TextStyle(color: theme.colorScheme.error)),
      ],
    );
  }
}
```

```dart
// lib/features/requests/widgets/units_stepper.dart
import 'package:flutter/material.dart';

class UnitsStepper extends StatelessWidget {
  const UnitsStepper({super.key, required this.value, required this.onChanged, this.max = 6});

  final int value;
  final ValueChanged<int> onChanged;
  final int max;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(child: Text('Units needed', style: Theme.of(context).textTheme.titleSmall)),
        IconButton.outlined(
          tooltip: 'Fewer units',
          onPressed: value > 1 ? () => onChanged(value - 1) : null, // disabled at 1
          icon: const Icon(Icons.remove),
        ),
        SizedBox(
          width: 48,
          child: Text('$value', textAlign: TextAlign.center, key: const Key('units-value')),
        ),
        IconButton.outlined(
          tooltip: 'More units',
          onPressed: value < max ? () => onChanged(value + 1) : null,
          icon: const Icon(Icons.add),
        ),
      ],
    );
  }
}
```

### The screen

```dart
// lib/features/requests/request_blood_screen.dart
import 'package:flutter/material.dart';

import 'blood_request.dart';
import 'widgets/blood_group_picker.dart';
import 'widgets/units_stepper.dart';

class RequestBloodScreen extends StatefulWidget {
  const RequestBloodScreen({super.key});

  @override
  State<RequestBloodScreen> createState() => _RequestBloodScreenState();
}

class _RequestBloodScreenState extends State<RequestBloodScreen> {
  final _formKey = GlobalKey<FormState>();
  final _patientCtrl = TextEditingController();
  final _hospitalCtrl = TextEditingController();
  final _hospitalFocus = FocusNode();

  String? _bloodGroup;
  String? _bloodGroupError;
  int _units = 1;
  Urgency _urgency = Urgency.urgent;
  DateTime _neededBy = DateTime.now().add(const Duration(hours: 6));
  bool _sending = false;

  @override
  void dispose() {
    _patientCtrl.dispose();
    _hospitalCtrl.dispose();
    _hospitalFocus.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _neededBy,
      firstDate: now,
      lastDate: now.add(const Duration(days: 30)),
    );
    if (picked != null && mounted) setState(() => _neededBy = picked);
  }

  Future<void> _submit() async {
    // Validate the text fields AND the custom blood group picker.
    final fieldsOk = _formKey.currentState!.validate();
    setState(() => _bloodGroupError = _bloodGroup == null ? 'Choose a blood group' : null);
    if (!fieldsOk || _bloodGroup == null) return;

    final request = BloodRequest(
      patientName: _patientCtrl.text.trim(),
      hospital: _hospitalCtrl.text.trim(),
      bloodGroup: _bloodGroup!,
      units: _units,
      urgency: _urgency,
      neededBy: _neededBy,
    );

    setState(() => _sending = true);
    // Chapter 20 replaces this with: await ref.read(requestRepository).create(request)
    await Future<void>.delayed(const Duration(milliseconds: 800));
    if (!mounted) return;                          // the user may have left the screen
    setState(() => _sending = false);

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Request sent: ${request.units} × ${request.bloodGroup}')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Request blood')),
      body: SafeArea(
        child: Center(
          // On tablets and the web, keep the form at a readable width.
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 560),
            child: Form(
              key: _formKey,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              // Scrollable so the form still works when the keyboard opens.
              // Not a ListView: see the Common mistake box below.
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text('Who needs blood?', style: theme.textTheme.headlineSmall),
                    const SizedBox(height: 16),
                    TextFormField(
                      key: const Key('patient-field'),
                      controller: _patientCtrl,
                      textInputAction: TextInputAction.next,
                      onFieldSubmitted: (_) => _hospitalFocus.requestFocus(),
                      decoration: const InputDecoration(labelText: 'Patient name'),
                      validator: (v) =>
                          (v == null || v.trim().length < 3) ? 'Enter the patient name' : null,
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      key: const Key('hospital-field'),
                      controller: _hospitalCtrl,
                      focusNode: _hospitalFocus,
                      textInputAction: TextInputAction.done,
                      decoration: const InputDecoration(
                        labelText: 'Hospital',
                        prefixIcon: Icon(Icons.local_hospital_outlined),
                      ),
                      validator: (v) =>
                          (v == null || v.trim().isEmpty) ? 'Enter the hospital' : null,
                    ),
                    const SizedBox(height: 24),
                    BloodGroupPicker(
                      value: _bloodGroup,
                      errorText: _bloodGroupError,
                      onChanged: (g) => setState(() {
                        _bloodGroup = g;
                        _bloodGroupError = null;
                      }),
                    ),
                    const SizedBox(height: 24),
                    UnitsStepper(value: _units, onChanged: (u) => setState(() => _units = u)),
                    const SizedBox(height: 24),
                    SegmentedButton<Urgency>(
                      segments: const [
                        ButtonSegment(value: Urgency.normal, label: Text('Normal')),
                        ButtonSegment(value: Urgency.urgent, label: Text('Urgent')),
                        ButtonSegment(value: Urgency.critical, label: Text('Critical')),
                      ],
                      selected: {_urgency},
                      onSelectionChanged: (s) => setState(() => _urgency = s.first),
                    ),
                    const SizedBox(height: 16),
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(Icons.event),
                      title: const Text('Needed by'),
                      subtitle: Text(
                        MaterialLocalizations.of(context).formatMediumDate(_neededBy),
                      ),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: _pickDate,
                    ),
                    const SizedBox(height: 24),
                    FilledButton(
                      key: const Key('submit-button'),
                      onPressed: _sending ? null : _submit,   // disabled while sending
                      child: AnimatedSwitcher(
                        duration: const Duration(milliseconds: 200),
                        child: _sending
                            ? const SizedBox(
                                key: ValueKey('progress'),
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              )
                            : const Text('Send request', key: ValueKey('label')),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
```

> **Common mistake:** Building a long form as a `ListView` of fields. `ListView` builds lazily, so fields scrolled far off screen are **disposed**, and `FormState.validate()` only checks the fields that currently exist. An invalid field below the fold can then pass validation unnoticed. For forms, use `SingleChildScrollView` with a `Column`, which keeps every field alive; keep `ListView.builder` for long lists of data.

### How the pieces connect

```text
main.dart ──runApp──► BloodBridgeApp (MaterialApp, AppTheme light/dark)
                            │ home
                            ▼
                RequestBloodScreen (StatefulWidget)
                _RequestBloodScreenState  ◄── owns ALL form state
                 ├─ TextFormField ×2   (controllers, FocusNode, validators)
                 ├─ BloodGroupPicker   value ▼   ▲ onChanged
                 ├─ UnitsStepper       value ▼   ▲ onChanged
                 ├─ SegmentedButton    value ▼   ▲ onSelectionChanged
                 ├─ ListTile → showDatePicker
                 └─ FilledButton → _submit()
                                    │ validate → BloodRequest → toJson()
                                    ▼
                     (Chapter 20) Dio POST /requests → NestJS → PostgreSQL
```

State flows **down** as values; events flow **up** as callbacks. The screen's `State` is the single owner of the data. Chapter 20 moves this state into a Riverpod notifier so other screens can see the new request.

### A widget test

Widget tests run your widgets in a fake environment without a device. They are fast and catch broken validation before it reaches users (Chapter 21 covers testing in depth).

```dart
// test/request_blood_screen_test.dart
import 'package:bloodbridge/features/requests/request_blood_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Future<void> pumpScreen(WidgetTester tester) async {
    await tester.pumpWidget(const MaterialApp(home: RequestBloodScreen()));
  }

  testWidgets('shows errors when submitting an empty form', (tester) async {
    await pumpScreen(tester);

    final submit = find.byKey(const Key('submit-button'));
    await tester.ensureVisible(submit);  // scroll it into view: the test screen is small
    await tester.tap(submit);
    await tester.pump();                 // rebuild after setState

    expect(find.text('Enter the patient name'), findsOneWidget);
    expect(find.text('Choose a blood group'), findsOneWidget);
  });

  testWidgets('units stepper increments and sends a valid request', (tester) async {
    await pumpScreen(tester);

    await tester.enterText(find.byKey(const Key('patient-field')), 'Ali Raza');
    await tester.enterText(find.byKey(const Key('hospital-field')), 'Mayo Hospital');
    final oNegative = find.byKey(const ValueKey('group-O-'));
    await tester.ensureVisible(oNegative);
    await tester.tap(oNegative);
    final more = find.byTooltip('More units');
    await tester.ensureVisible(more);
    await tester.tap(more);
    await tester.pump();
    expect(find.text('2'), findsOneWidget);

    final submit = find.byKey(const Key('submit-button'));
    await tester.ensureVisible(submit);
    await tester.tap(submit);
    await tester.pump();                             // _sending = true
    expect(find.byType(CircularProgressIndicator), findsOneWidget);

    await tester.pump(const Duration(seconds: 1));   // let the fake delay finish
    await tester.pumpAndSettle();                    // finish SnackBar animations
    expect(find.text('Request sent: 2 × O-'), findsOneWidget);
  });
}
```

Run it with:

```bash
flutter test test/request_blood_screen_test.dart
flutter analyze            # no warnings before you commit
flutter run -d chrome      # try the responsive layout by resizing the browser window
```

> **Real-world example:** This is close to the real **BloodBridge** request flow. In production, the API also enforces the rules the form only suggests: the blood group must be one of the eight values, units must be between 1 and 6, and the backend then finds eligible donors within the 10 km radius who have not donated in the last 90 days, and notifies them through Firebase Cloud Messaging (Chapter 21).

> **Try it:** Change the seed colour in `AppTheme`, hot reload, and watch every chip, button and field update while your form text stays in place. Then switch your phone or emulator to dark mode. Finally, set the system font size to the largest setting and check that nothing overflows.

## Flutter fundamentals cheat sheet

| Goal | Use |
|---|---|
| Check the setup | `flutter doctor -v` |
| New project | `flutter create --org com.willaye app_name` |
| Run / pick a device | `flutter run`, `flutter devices`, `flutter run -d chrome` |
| Add a package | `flutter pub add package_name` |
| Lint and test | `flutter analyze`, `flutter test` |
| Fixed gap | `SizedBox(height: 16)` or `spacing:` on `Row`/`Column` |
| Fill remaining space in a `Row`/`Column` | `Expanded(child: ...)` |
| Text that may be too long in a `Row` | `Expanded(child: Text(..., overflow: TextOverflow.ellipsis))` |
| Layers | `Stack` + `Positioned` |
| Long list | `ListView.builder` / `ListView.separated` |
| Collapsing header + list | `CustomScrollView` + `SliverAppBar` + `SliverList` |
| List inside a `Column` | Wrap the list in `Expanded` |
| Layout depends on available width | `LayoutBuilder` |
| Screen size, keyboard, notch | `MediaQuery.sizeOf`, `viewInsetsOf`, `paddingOf`, `SafeArea` |
| App colours | `Theme.of(context).colorScheme.primary` |
| Text styles | `Theme.of(context).textTheme.titleMedium` |
| Disable a button | `onPressed: null` |
| Form validation | `Form` + `GlobalKey<FormState>` + `TextFormField(validator:)` |
| Read or set field text | `TextEditingController` (dispose it) |
| Tap with ripple | `InkWell` inside a `Material`/`Card` |
| Simple animation | `AnimatedContainer`, `AnimatedOpacity`, `AnimatedSwitcher` |
| Controlled animation | `AnimationController` + `Tween` + `XTransition` |
| Keep state of moving list items | `key: ValueKey(item.id)` |
| Safe `setState` after `await` | `if (!mounted) return;` |
| See layout boxes | `p` in `flutter run`, or DevTools Inspector |
| Measure performance | `flutter run --profile` on a real device + DevTools |

## Chapter summary

- Flutter draws every pixel itself with its own engine (**Impeller**, or **Skia** on some platforms), so one Dart codebase looks and runs the same on Android, iOS, web and desktop without a bridge to native widgets.
- The **framework** (Dart) sits on the **engine** (C++), which sits on a small **embedder** per platform. Each frame has about 16 ms at 60 Hz for build, layout, paint and rasterisation.
- **Widgets** are cheap immutable descriptions; **elements** are long-lived and hold `State`; **render objects** do layout and painting. An element is reused when the new widget has the same **type and key**.
- `flutter doctor` checks your setup, `flutter create` makes a project, and your code lives in `lib/` with `pubspec.yaml` declaring dependencies, assets and fonts.
- `main` calls `runApp`; the root is usually a `MaterialApp`; screens are usually `Scaffold`s.
- **`StatelessWidget`** only describes from its inputs; **`StatefulWidget`** keeps a `State` that survives rebuilds and calls `setState` to rebuild.
- The lifecycle is `initState` → `didChangeDependencies` → `build` (many times) → `didUpdateWidget` when the parent changes it → `dispose`. Create in `initState`, clean up in `dispose`, check `mounted` after `await`.
- **`BuildContext`** is a widget's position in the tree; `X.of(context)` looks **up** for the nearest `X`.
- **Keys** (`ValueKey` with a stable ID) keep state attached to items that move, are inserted or removed.
- Layout rule: **constraints go down, sizes go up, parent sets position**. Most layout errors are unbounded constraints or content larger than its constraints.
- `Row`/`Column` with `Expanded`/`Flexible` share space; `Wrap` breaks lines; `Stack` layers; `ListView.builder`, `GridView.builder` and slivers scroll lazily.
- Responsive layouts use `LayoutBuilder`, `MediaQuery` and a few breakpoints; `SafeArea` avoids notches.
- Theme everything through **`ThemeData`** and **`ColorScheme.fromSeed`** with Material 3 roles, and provide `theme` plus `darkTheme`.
- Forms use `Form`, `GlobalKey<FormState>`, `TextFormField` validators, `TextEditingController` and `FocusNode`. Validate again on the server.
- `InkWell` gives tappable Material feedback; `GestureDetector` handles custom gestures.
- Implicit animations change by themselves when values change; explicit ones use an `AnimationController`; `Hero` animates between screens.
- Performance comes from `const`, pushing `setState` down, widget classes over helper methods, lazy lists, small image decoding and profiling in **profile mode** with **DevTools**.
- **Hot reload** keeps state; **hot restart** resets it; native and asset changes need a full rebuild.

## Key terms

| Term | Simple meaning |
|---|---|
| Widget | An immutable description of part of the UI |
| Element | The long-lived object that places a widget in the tree and holds its `State` |
| Render object | The object that measures, positions and paints (usually a `RenderBox`) |
| Engine | Flutter's C++ core that runs Dart and draws with the GPU |
| Embedder | The small native app per platform that hosts the engine |
| Impeller / Skia | Flutter's graphics renderers; Impeller is the newer default on mobile |
| Jank | Visible stutter caused by frames that take too long |
| `StatelessWidget` | A widget with no changing data of its own |
| `StatefulWidget` / `State` | A widget whose long-lived `State` holds data that changes |
| `setState` | Updates state and schedules a rebuild of that `State`'s subtree |
| Lifecycle | The fixed order of `State` methods from `initState` to `dispose` |
| `mounted` | Whether a `State` is still in the tree |
| `BuildContext` | A widget's location in the element tree, used for lookups |
| `InheritedWidget` | A widget that shares data with its whole subtree (`Theme`, `MediaQuery`) |
| Key | An identity that lets Flutter match old and new widgets |
| Constraints | The min and max width and height a parent gives a child |
| Tight / loose constraints | No choice of size / any size up to a maximum |
| Unbounded | A maximum of infinity, as in the main axis of a scroll view |
| Flex | The `Row`/`Column` layout model, with `Expanded` and `Flexible` |
| Sliver | A piece of a scrollable area with its own layout protocol |
| Logical pixel | A device-independent unit, about 1/160 of an inch |
| `ColorScheme` | The set of Material 3 colour roles generated from a seed colour |
| `ThemeExtension` | Your own typed values added to the theme |
| Asset | A file bundled in the app, declared in `pubspec.yaml` |
| `TextEditingController` | An object that holds and controls a text field's text |
| `FocusNode` | Represents a widget's ability to receive keyboard focus |
| Implicit animation | An `AnimatedX` widget that animates when a property changes |
| `AnimationController` | A driver that produces values from 0 to 1 over time |
| `Tween` | Maps 0–1 to the range of values you want |
| `Hero` | A widget that flies between two screens during navigation |
| Hot reload / hot restart | Update code keeping state / restart the app from `main` |
| Profile mode | An optimised build with tracing, for measuring performance |
| DevTools | Flutter's browser-based debugging and profiling suite |

## Exercises

1. Run `flutter doctor -v` and write down which platforms you can build for. Fix one missing item (for example, accept the Android licences).
2. Create a project with `flutter create --org com.yourname --empty hello_flutter`. List every top-level folder and write one sentence on what each is for.
3. Run the two `Container` examples from section 19.10 (with and without `Center`). Explain the difference in your own words using the terms "tight" and "loose".
4. Build a `DonorCard` `StatelessWidget` showing a blood group badge, a name, a distance and a "Call" `IconButton`. Make the name truncate with an ellipsis when it is long, and make the widget usable with `const`.
5. Put a `ListView.builder` of 100 items directly inside a `Column` under a title. Read the error, then fix it in two different ways and explain which one keeps lazy building.
6. Write a `StatefulWidget` that counts down from 60 seconds with a `Timer`, shows the remaining time, and turns red under 10 seconds. Prove with `debugPrint` in `dispose` that the timer is cancelled when you navigate away.
7. Create a list of 5 stateful "expandable" tiles. Delete the first item with a button. Show the wrong behaviour without keys, then fix it with `ValueKey`.
8. Build a responsive donors page: under 600 px a single list; at 840 px and above a list on the left and a details panel on the right. Use `LayoutBuilder`, and test it by resizing a Chrome or desktop window.
9. Create an `AppTheme` with light and dark themes from one seed colour, set `themeMode: ThemeMode.system`, and remove every hard-coded colour from your screens. Add a `ThemeExtension` with an "online" and "offline" colour.
10. Build a login form with email and password `TextFormField`s, validators, a show/hide password toggle, `TextInputAction.next` to move focus, and a submit button disabled while a fake 1-second request runs.
11. Make a "pulse" animation for a NOX alert dot with an `AnimationController`, then rebuild the same effect with `TweenAnimationBuilder`. Compare how much code each needs and when you would choose each.
12. Add a `Hero` animation from a donor list avatar to a details screen opened with `Navigator.push`.
13. Profile a list of 1,000 rows with images in **profile mode** on a real phone. Use DevTools to find the slowest frame, then improve it with `const`, `cacheWidth` and pushing state down. Record the frame times before and after.
14. Build the full "Request blood" screen from section 19.23, run its widget tests, then add one more test: tapping "Fewer units" at 1 unit must do nothing (the button is disabled).

## Interview questions

> **Interview:** How does Flutter render its UI, and how is that different from React Native?

Flutter does not use the platform's native UI components. The framework, written in Dart, builds a tree of widgets, elements and render objects; the render objects lay themselves out and paint into a layer tree, and the C++ engine rasterises that with its own renderer (Impeller, or Skia on some platforms) directly to the GPU. The platform only provides a surface to draw on, input events and plugin access. React Native, by contrast, describes the UI in JavaScript and maps it to real native views provided by Android and iOS. Flutter therefore gives pixel-identical UI and avoids a JavaScript-to-native bridge on every frame, at the cost of re-implementing platform widgets and a larger base app size.

> **Interview:** Explain the widget, element and render trees.

Widgets are immutable, lightweight configuration objects that are recreated on every rebuild. Elements are the long-lived instances that sit at each position in the tree; they hold `State` for stateful widgets, hold the link to the render object, and on a rebuild compare the new widget with the old one. If the runtime type and key match (`Widget.canUpdate`), the element is kept and its render object is updated; otherwise the old subtree is unmounted and a new one is created. Render objects perform layout, painting and hit testing. This split is why rebuilding is cheap: only the small widget objects are recreated, while the expensive layout and paint objects are reused.

> **Interview:** What is the difference between a `StatelessWidget` and a `StatefulWidget`, and why does a `StatefulWidget` need a separate `State` class?

A `StatelessWidget` is a pure function of its constructor arguments and inherited data, and has no mutable data of its own. A `StatefulWidget` has data that changes over its lifetime. Because widgets are immutable and recreated whenever the parent rebuilds, mutable data cannot live in the widget itself. It lives in a `State` object created by `createState`, owned by the element, which survives parent rebuilds as long as the widget's type and key at that position stay the same. The `State` exposes the current configuration through `widget` and triggers rebuilds with `setState`.

> **Interview:** Walk me through the `State` lifecycle and where you would put a stream subscription.

`createState` creates the `State`, then `initState` runs once, then `didChangeDependencies` runs after it and whenever an inherited widget used by the `State` changes. `build` runs after those, after every `setState`, and after `didUpdateWidget`, which is called when the parent provides a new widget with the same type and key, so you can compare `oldWidget` with `widget`. When the widget is removed, `deactivate` and then `dispose` run. A stream subscription is created in `initState` (or re-created in `didUpdateWidget` if its source in the configuration changes) and cancelled in `dispose`. After any `await`, you check `mounted` before calling `setState` or using `context`.

> **Interview:** Explain "constraints go down, sizes go up, parent sets position".

Layout in Flutter is a single pass down and up the render tree. Each parent passes `BoxConstraints`, the minimum and maximum width and height, to each child. The child chooses its size within those constraints, after laying out its own children the same way, and returns that size. The parent then decides the child's offset. A consequence is that a widget cannot have any size it wants: `Container(width: 100)` under a tight constraint still fills the space. Another consequence is that widgets that try to be as large as possible fail inside unbounded constraints, such as a `ListView` inside a `Column`, which is fixed by giving it a bound with `Expanded` or a fixed height.

> **Interview:** When do you need keys, and which key would you use for a list of items from an API?

Keys matter when sibling widgets of the same type are reordered, inserted or removed, and they have state, such as a `StatefulWidget`, a text field or an animation. Without keys, Flutter matches by position, so state stays at an index and ends up attached to the wrong item. For items from an API, use `ValueKey(item.id)` with the stable database ID. Do not use the index, which is just position again, and do not create a `UniqueKey` in `build`, which recreates the state on every rebuild. `GlobalKey` is for accessing a `State` from elsewhere, such as `FormState`, and should be used sparingly.

> **Interview:** How would you find and fix a janky scrolling list in Flutter?

First reproduce it in profile mode on a real, ideally low-end device, because debug mode and emulators are misleading. In DevTools, open the Performance view and see whether the UI thread or the raster thread exceeds the frame budget. For the UI thread, enable widget build tracking to see what rebuilds; common fixes are using `ListView.builder`, adding `const`, pushing `setState` into small widgets, using widget classes rather than helper methods, and moving heavy parsing to an isolate. For the raster thread, look for expensive effects such as `saveLayer` from `Opacity`, clips and blurs, and for oversized images, which you fix with `cacheWidth` or server thumbnails. Then measure again to confirm.

> **Interview:** What is the difference between hot reload and hot restart?

Both are available in debug mode because Dart runs on a JIT virtual machine. Hot reload injects the updated source into the running isolate and rebuilds the widget tree, preserving the existing `State` objects, so you see UI changes in about a second without losing your place. Hot restart recompiles and restarts the Dart program from `main`, discarding all state. You need hot restart for changes to `main`, `initState` of existing states, global and static initialisers, and some type changes. Changes to native code, plugins or assets need a full rebuild of the app.

> **Interview:** How do you handle theming and dark mode in a Flutter app?

Define a `ThemeData` built from a `ColorScheme`, usually with `ColorScheme.fromSeed` and a brand seed colour, for both light and dark brightness. Configure default component styles in the theme (`appBarTheme`, `cardTheme`, `filledButtonTheme`, `inputDecorationTheme`) and the text styles in `textTheme`, then pass `theme`, `darkTheme` and `themeMode` to `MaterialApp`. Widgets read `Theme.of(context).colorScheme` roles such as `primary`, `surface` and `onSurface` instead of hard-coded colours, so they adapt automatically. App-specific values that Material has no slot for go into a `ThemeExtension`.
