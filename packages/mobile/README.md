# SafeHer Mobile App

React Native mobile application for SafeHer - Women's Safety Navigation.

## Features

- **Offline-First Routing**: Works with or without internet connection
- **Safety-Aware Navigation**: Routes that prioritize safety over distance
- **Real-Time Infrastructure Mapping**: Police stations, CCTV, street lights
- **Time-of-Day Routing**: Different algorithms for day/night travel
- **Background Sync**: Automatic updates when network is available

## Tech Stack

- **Framework**: React Native with Expo
- **Maps**: react-native-maps with Google Maps
- **Storage**: SQLite for offline data
- **Navigation**: React Navigation
- **State Management**: React Context API

## Getting Started

### Prerequisites

- Node.js 18+ and pnpm
- Expo CLI: `npm install -g expo-cli`
- iOS: Xcode (Mac only)
- Android: Android Studio and SDK

### Installation

```bash
# Install dependencies
pnpm install

# Build shared package
pnpm build --filter @safeher/shared

# Start development server
pnpm dev
# or for specific platform:
# pnpm android
# pnpm ios
```

## Project Structure

```
src/
  ├── screens/         # Navigation screens
  ├── components/      # Reusable components
  ├── hooks/          # Custom React hooks
  ├── services/       # Business logic services
  ├── context/        # React Context providers
  ├── utils/          # Utility functions
  └── __tests__/      # Test files
```

## Building for Production

### Android

```bash
pnpm build:android
```

### iOS

```bash
pnpm build:ios
```

Uses EAS Build for streamlined app building.

## Offline Functionality

The app automatically:

- Caches offline data bundles (SQLite + compressed GeoJSON)
- Detects network status and switches modes
- Queues changes while offline
- Syncs when connection returns

## Performance

- Offline bundle: ~15MB per region
- Route finding: <2 seconds (online or offline)
- Map interactions: 60 FPS

## Contributing

See root-level CONTRIBUTING.md

## License

MIT
