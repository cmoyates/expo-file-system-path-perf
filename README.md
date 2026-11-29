# expo-file-system path cost repro

Minimal reproduction for slow `File` / `Directory` construction and `.name` / `.extension` reads in `expo-file-system` (SDK 58). Related issue: expo/expo#54469.

`PathUtilities.join`, `basename` and `extname` parse every URI with `new URL()`. In Hermes, `URL` is a JS polyfill. This app builds 1,000 objects in a loop and never touches the disk, so the timings are pure JS path handling.

## Run

```sh
npm install   # or: bun install (tested)
npx expo start --no-dev --minify
```

Open it in Expo Go on an iOS simulator and tap **Run benchmark**. Use a production bundle (`--no-dev --minify`); the dev bundle is slower for unrelated reasons.

## Result

Expo Go, SDK 58 (expo-file-system 58.0.15), iPad Pro 11-inch (M5) simulator, iOS 27.2, production bundle:

| 1,000 iterations | Time per iteration |
| --- | --- |
| `new Directory(Paths.document, 'users', 'u1', 'sessions', id)` | 652 µs |
| `new File(directory, 'index.json')`, including its `Directory` | 983 µs |
| `new File(Paths.document, name)` + `.name` + `.extension` | 904 µs |
| Control: the same URIs built by string concatenation | 2 µs |

With a string fast path for plain `file:///` URIs in `PathUtilities` (proposed fix), the same three rows drop to 41 µs, 51 µs and 41 µs.
