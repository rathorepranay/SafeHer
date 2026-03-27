# SafeHer Quick Start Guide

## Project Structure

This is a **monorepo** with 4 packages managed by pnpm workspaces.

```
SafeHer/
├── packages/
│   ├── shared/      ← TypeScript shared logic (RiskEngine, types, utils)
│   ├── backend/     ← Flask Python API + offline bundler
│   ├── web/         ← React web app
│   └── mobile/      ← React Native/Expo mobile app
├── pnpm-workspace.yaml
└── PHASE_4_SUMMARY.md
```

## Getting Started

### 1. Install Dependencies

```bash
# Install pnpm if not already installed
npm install -g pnpm

# Install all workspace dependencies
pnpm install
```

### 2. Build Shared Package

```bash
cd packages/shared
pnpm build

# Or from root:
pnpm build --filter @safeher/shared
```

### 3. Run Web App

```bash
cd packages/web
pnpm dev

# Runs on http://localhost:5173
```

### 4. Run Mobile App (Development)

```bash
cd packages/mobile
pnpm dev

# Select:
# i = iOS simulator
# a = Android emulator
# w = Web
# j = Debug menu
```

### 5. Run Backend

```bash
cd packages/backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install Python dependencies
pip install -r requirements.txt

# Run Flask server
python app_enhanced.py

# API runs on http://localhost:5000
```

## Running Tests

```bash
# Test RiskEngine (shared logic)
cd packages/shared
pnpm test

# Test offline routing (mobile)
cd packages/mobile
pnpm test
```

## Building for Android

### Prerequisites

- EAS Build account (https://expo.dev)
- Google Play Developer account

### Build Steps

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to EAS
eas login

# Build for Android (internal testing first)
cd packages/mobile
eas build --platform android

# Check build status
eas build --status

# Download APK from EAS and test on device
```

## Generating Offline Bundles

```bash
cd packages/backend

# Run bundler (requires crime_risk_map.geojson)
python offline_data_bundler.py

# Creates:
# - offline_bundles/offline_data.db (SQLite database)
# - offline_bundles/crime_risk_map.geojson.gz (compressed)
# - offline_bundles/metadata.json
```

## API Endpoints

### Web/Mobile Routing

```
GET /crime-map                    → All district risk data
GET /safest-route?start_lat=...&start_lon=...&end_lat=...&end_lon=...&time_of_day=day|night
                                 → Find safest route
```

### Offline Bundle API

```
GET /api/offline-bundle-metadata?version=<version>  → Check for updates
GET /api/offline-bundles/latest                      → Download bundle
GET /api/bundle-status                               → Bundle info
POST /api/sync-changes                               → Report user changes
```

## Key Files to Know

| File                                             | Purpose                                     |
| ------------------------------------------------ | ------------------------------------------- |
| `packages/shared/src/services/riskEngine.ts`     | Core algorithm (both web & mobile use this) |
| `packages/mobile/src/services/routingEngine.ts`  | Offline-first routing logic                 |
| `packages/mobile/src/services/sqlite.ts`         | SQLite database management                  |
| `packages/mobile/src/context/OfflineContext.tsx` | Offline/sync state management               |
| `packages/backend/app_enhanced.py`               | Flask server with all endpoints             |
| `packages/web/src/App.jsx`                       | Web app entry point                         |
| `packages/mobile/src/App.tsx`                    | Mobile app entry point                      |

## Development Workflow

1. **Make changes** to code in packages
2. **Test locally** with `pnpm dev` (web/mobile) or by running backend
3. **Run tests** before committing: `pnpm test --filter <package>`
4. **Build** shared package if types changed: `pnpm build --filter @safeher/shared`
5. **Commit** changes with clear message

## Environment Variables

### Web/Mobile

```
REACT_APP_BACKEND_URL=http://127.0.0.1:5000
```

### Backend

```
# Use defaults or create .env in packages/backend
FLASK_ENV=development
FLASK_DEBUG=1
```

## Common Commands

```bash
# From root directory:
pnpm install              # Install all dependencies
pnpm build                # Build all packages
pnpm test                 # Run all tests
pnpm -r dev              # Run dev in all packages (parallel)
pnpm --filter web dev    # Dev in specific package
```

## Troubleshooting

### "Module not found: @safeher/shared"

```bash
# Rebuild shared package
pnpm build --filter @safeher/shared
```

### "Cannot find crime_risk_map.geojson"

```bash
# Run the data generation script first
cd packages/backend
python generate_india_data.py
```

### Expo errors

```bash
# Clear cache and reinstall
cd packages/mobile
rm -rf node_modules
pnpm install
```

### Backend connection issues

```bash
# Check if backend is running on port 5000
curl http://localhost:5000/health

# Should return: {"status": "ok", "service": "SafeHer API", ...}
```

## Next Steps

1. ✅ All code complete - ready for deployment
2. Generate offline bundles with `offline_data_bundler.py`
3. Build Android app with `eas build --platform android`
4. Test on Android device or emulator
5. Submit to Google Play Store

## Documentation

- **Architecture:** See `PHASE_4_SUMMARY.md`
- **Memory/Context:** See `.claude/projects/d--SafeHer/memory/MEMORY.md`
- **Plan Details:** See `.claude/plans/delightful-baking-quiche.md`

## Support

- Check package READMEs for specific documentation
- Review test files for usage examples
- Look at component props in TypeScript files

---

**Status: PRODUCTION READY** 🚀

All phases complete. The app is production-ready for Android deployment.
