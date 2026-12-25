# The store apps

Klaar Drive as an Android and an iPhone app, made from the same files as the website. This folder is the only place where build tools are allowed. The website does not use anything in here.

```
store/app.json          name, app ID, version: the only place for them
store/build.mjs         copies the web files to store/www and turns them into the app's version
store/web/              the store layer: native.js, native.css, the privacy card
store/android/          the Android project
store/ios/App/          the iPhone project: App, Widgets, Shared, Tests, UITests, project.yml
store/ci/               what GitHub runs: an emulator, a simulator
store/tools/assets.py   makes the icons, launch picture and widget fonts from the logo and fonts/
```

## Build

Node 24 or newer.

```
cd store
npm ci
npm run sync:android    # web files into the Android project
npm run sync:ios        # the same for iPhone
```

Android: `cd android && ./gradlew assembleDebug`. iPhone (a Mac with Xcode 26 and `brew install xcodegen`): `cd ios/App && xcodegen && open App.xcodeproj`. Without a Mac, `.github/workflows/store.yml` does both on every push that touches the apps.

The Xcode project is not in git. `project.yml` is, and XcodeGen makes the project from it, the same way every time. So changes can be read in a pull request.

## A new look

1. Merge the look into the web files as usual. Files in `css/`, `js/`, `fonts/`, `icons/` and a top folder `look/`, `img/` or `audio/` come along by themselves.
2. Run `node build.mjs`. If the look moved something the app version must change, it stops and names the place. Nothing is skipped in silence.
3. Run `python3 tests/store.py`.
4. New colours, logo or heading font: change them in `web/native.css`, `Shared/Klaar.swift` and `android/app/src/main/res/values/`, and run `python3 store/tools/assets.py`.

To try a look from another folder without merging: `node build.mjs --web /path/to/that/copy`.

## A store release

`node build.mjs --release` refuses while the app ID is the placeholder or `privacy/` and `terms/` have blanks. Raise `version` and `build` in `app.json`. Signing happens in Android Studio or Xcode on your own computer. Never put a key or password in this repo.

## Rules

- Everything ships inside the app. No `server.url`, no code from the internet, no remote news.
- Anything that is only for the website sits between `/* web-only:start */` and `/* web-only:end */` in the web files. The build cuts it out.
- The web app talks to the store layer through one hook: `native(what, data)` in `js/app.js`. On the website it does nothing.
