# PyPass Mobile (Expo / React Native)

This folder is a complete, standalone **Expo + React Native** project for **PyPass**.

## How to run in Expo Go

```bash
cd expo-app
npm install
npx expo install --fix
npx expo start
```

Then scan the QR code with the **Expo Go** app on iOS or Android (or press `a` / `i` / `w` for an emulator or browser preview).

## Included packages

- `expo` (`~52.0.0`)
- `react-native` (`0.76.3`)
- `expo-crypto` — cryptographically secure random numbers on device
- `expo-clipboard` — native clipboard copy
- `@react-native-community/slider` — length, word count, and batch sliders

## Why is this in `expo-app/`?

The repository root stays a Vite + React web app so the live browser preview keeps working. `expo-app/` holds the real runnable React Native / Expo project.
