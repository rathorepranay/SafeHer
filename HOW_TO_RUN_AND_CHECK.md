# SafeHer - How to Run & Check Everything

Complete step-by-step guide to run and verify all components.

---

## 🔧 **SETUP (First Time Only)**

### 1. Install Node/NPM/pnpm

```bash
# Check if Node is installed
node --version    # Should be v18+
npm --version

# Install pnpm globally
npm install -g pnpm

# Verify installation
pnpm --version    # Should show something like 8.0.0+
```

### 2. Clone/Navigate to Project

```bash
cd /d/SafeHer
```

### 3. Install All Dependencies

```bash
# This installs dependencies for ALL packages (takes 2-3 minutes)
pnpm install

# If you get errors, try:
pnpm install --force
```

### 4. Verify Installation

```bash
# Check that all packages were installed
ls packages/*/node_modules | head -5

# Should see: backend, mobile, shared, web directories
ls packages/
```

---

## 🧪 **OPTION 1: Run & Test Backend (Flask)**

### Step 1: Navigate to Backend

```bash
cd packages/backend
```

### Step 2: Create Python Virtual Environment

```bash
# Create virtual environment
python -m venv venv

# Activate it
# On Mac/Linux:
source venv/bin/activate

# On Windows (PowerShell):
.\venv\Scripts\Activate.ps1

# On Windows (CMD):
venv\Scripts\activate.bat

# Verify activation (should show (venv) prefix in terminal)
```

### Step 3: Install Python Dependencies

```bash
pip install -r requirements.txt

# Should install:
# - Flask
# - Flask-CORS
# - requests
# - pandas
# - Shapely
# - gzip-stream
```

### Step 4: Check if crime_risk_map.geojson Exists

```bash
# List files in backend directory
ls -lh

# If you see "crime_risk_map.geojson" (~32MB), great!
# If not, the app will still work but with limited data
```

### Step 5: Start Flask Server

```bash
python app_enhanced.py

# You should see:
# [INFO] SafeHer API Server starting...
# [INFO] Available endpoints:
#   GET  /health
#   GET  /crime-map
#   GET  /safest-route
#   GET  /api/offline-bundle-metadata
#   ...
# WARNING: This is a development server. Do not use it in production.
# Running on http://127.0.0.1:5000
```

### Step 6: Test Backend in NEW TERMINAL (keep Flask running)

```bash
# Test health endpoint
curl http://127.0.0.1:5000/health

# Expected response:
# {
#   "status": "ok",
#   "service": "SafeHer API",
#   "version": "1.0.0",
#   "districts_loaded": 635
# }

# Test crime map endpoint
curl http://127.0.0.1:5000/crime-map 2>/dev/null | head -20

# Should show GeoJSON data

# Test route finding
curl "http://127.0.0.1:5000/safest-route?start_lat=20.1&start_lon=78.1&end_lat=20.3&end_lon=78.3&time_of_day=day" 2>/dev/null | python -m json.tool | head -30

# Should show route with risk scores
```

---

## 🌐 **OPTION 2: Run Web App (React)**

### Step 1: Open New Terminal, Navigate to Web

```bash
# Close Flask terminal (Ctrl+C) OR open NEW terminal
cd /d/SafeHer/packages/web
```

### Step 2: Start Development Server

```bash
pnpm dev

# You should see:
# VITE v7.3.1  ready in XX ms
# ➜  Local:   http://127.0.0.1:5173/
# ➜  Press h to show help
```

### Step 3: Open in Browser

```bash
# Click the link or open in browser:
http://127.0.0.1:5173/

# You should see:
# - Map of India centered on middle
# - "Safety Navigator" panel on left
# - Green "+" marker (start point)
# - Option to search origin/destination
# - Time of day toggle (Day/Night)
```

### Step 4: Test Web App Manually

1. **Check Start Point:**
   - You should see "My Local Position (GPS)" as default start
   - Or click "Set" button next to origin input

2. **Set Destination:**
   - Type a city name: "Mumbai", "Bangalore", "Delhi"
   - Click "Set" button
   - Map should show red pin

3. **Find Route:**
   - Click "Start Journey" button
   - Wait 2-3 seconds
   - Should show route with distance and time
   - Blue line on map = safest route
   - Shows police/CCTV/light icons

4. **Test Night Mode:**
   - Toggle "Night" radio button
   - Click "Start Journey" again
   - Notice different route (more cautious)
   - Lights (💡) appear on map only in night mode

### Step 5: Check Browser Console for Errors

```
Press F12 → Developer Tools → Console tab

Should be clean (no red errors)
Only blue info messages like:
[useRoute] Finding route...
[useRoute] Route found...
```

---

## 📱 **OPTION 3: Run Mobile App (React Native)**

### Prerequisites

```bash
# You need either:
# - Android Studio + Android Emulator, OR
# - Expo Go app on physical phone

# Check if you have Android emulator:
emulator -list-avds

# If you see an AVD listed, good!
# If not, open Android Studio and create one
```

### Step 1: Navigate to Mobile

```bash
cd /d/SafeHer/packages/mobile
```

### Step 2: Start Expo Development Server

```bash
pnpm dev

# You should see:
# Waiting for connection from Expo on your machine...
# ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
#
# › Metro waiting on exp://xxx
# › Press 's' for simulator
# › Press 'a' for Android
# › Press 'w' for web
# › Press 'j' to open debugger
```

### Step 3: Launch on Android Emulator

```bash
# Press 'a' in the terminal above

# First time takes 2-5 minutes
# Then you should see:
# ✓ Compiled successfully
# 🎉 App opened on your Android emulator!
```

### Step 4: See App Loading

- Android emulator opens
- Shows Expo splash screen
- App loads showing map of India
- Bottom sheet with form
- "🟢 Online" status indicator

### Step 5: Test Mobile App

1. **Set Start Point:**
   - Should auto-detect GPS location (shows 20.5937, 78.9629)
   - Or tap on map to set manually

2. **Set End Point:**
   - Tap on map again to set destination
   - Or type in search box

3. **Find Route:**
   - Tap "Find Safest Route"
   - Should show:
     - Distance in km
     - Estimated time
     - Risk score
     - Districts crossed
   - Blue line on map = route

4. **Test Online/Offline:**
   - Status shows "🟢 Online" (uses backend API)
   - See last sync time
   - "Sync Now" button available

5. **Test Night Mode:**
   - Toggle "Night Mode" switch
   - Route changes to safer path

### Step 6: View Debug Logs

```bash
# In terminal, you'll see logs:
[useOfflineRoute] Finding route...
[useOfflineRoute] Fetching from backend...
[useOfflineRoute] Route fetched from backend
[useOfflineRoute] Failed to fetch POIs...
```

---

## 🧪 **OPTION 4: Run Tests**

### Test 1: RiskEngine Unit Tests

```bash
cd /d/SafeHer/packages/shared

# Run tests
pnpm test

# Or with watch mode (auto-reruns when files change):
pnpm test --watch

# You should see:
# PASS  src/__tests__/riskEngine.test.ts (2.3s)
#  RiskEngine
#    initialization
#      ✓ should load district cache successfully (45ms)
#      ✓ should throw error if not initialized (8ms)
#    route evaluation
#      ✓ should evaluate route through high-risk district (12ms)
#      ✓ should evaluate route through safe district (10ms)
#      ✓ should give safety bonus near POIs (11ms)
#      ✓ should calculate different scores for day vs night (15ms)
#      ✓ hybrid score should be between 0 and 1 (9ms)
#    ... (19 tests total)
#
# Test Suites: 1 passed, 1 total
# Tests:       19 passed, 19 total
```

### Test 2: Offline Routing Integration Tests

```bash
cd /d/SafeHer/packages/mobile

# Run tests
pnpm test

# You should see:
# PASS  src/__tests__/offlineRouting.test.ts (1.8s)
#  OfflineRoutingEngine Integration
#    offline-first routing
#      ✓ should find route offline without network (45ms)
#      ✓ should cache routes for quick retrieval (8ms)
#      ✓ should work with day and night modes (12ms)
#    cache management
#      ✓ should track cache size (10ms)
#      ✓ should clear cache (11ms)
#    route evaluation
#      ✓ should evaluate multiple routes and rank them (15ms)
#    ... (14 tests total)
#
# Test Suites: 1 passed, 1 total
# Tests:       14 passed, 14 total
```

---

## ✅ **VERIFICATION CHECKLIST**

Use this checklist to verify everything works:

```bash
# 1. BACKEND
[ ] Backend running on http://127.0.0.1:5000
[ ] curl http://127.0.0.1:5000/health returns {status: "ok"}
[ ] curl http://127.0.0.1:5000/crime-map returns GeoJSON
[ ] curl /safest-route endpoint returns route with risk scores

# 2. WEB APP
[ ] Open http://127.0.0.1:5173 in browser
[ ] See map of India
[ ] Can set origin point
[ ] Can set destination point
[ ] Can find route (shows distance, time, risk)
[ ] Night mode works (different route)
[ ] Console has no red errors (F12)

# 3. MOBILE APP
[ ] Expo development server running
[ ] App launches on Android
[ ] See map of India
[ ] Can set origin/destination
[ ] Can find route
[ ] Shows "🟢 Online" status
[ ] Can toggle night mode
[ ] No console errors (press 'j' for debugger)

# 4. TESTS
[ ] RiskEngine tests: 19 passed
[ ] Offline routing tests: 14 passed
[ ] Total: 33/33 tests passing
```

---

## 🐛 **TROUBLESHOOTING**

### Issue: "Cannot find module @safeher/shared"

**Solution:**
```bash
cd /d/SafeHer/packages/shared
pnpm build

# Then try running web/mobile again
```

### Issue: Backend returns "crime_risk_map.geojson not found"

**Solution:**
```bash
# App still works but with minimal data
# To generate data:
cd packages/backend
python generate_india_data.py

# Or run the risk engine bundler if you have data
python offline_data_bundler.py
```

### Issue: Web app doesn't connect to backend

**Solution:**
```bash
# Check if backend is running:
curl http://127.0.0.1:5000/health

# If not:
cd packages/backend
python app_enhanced.py

# Make sure no firewall is blocking port 5000
```

### Issue: Mobile app shows white screen

**Solution:**
```bash
# Press 'j' in terminal for debugger
# Or try:
pnpm dev
# Then press 'a' again to reload

# If still stuck:
cd packages/mobile
rm -rf node_modules
pnpm install
pnpm dev
```

### Issue: Tests fail with "ReferenceError: fetch is not defined"

**Solution:**
```bash
# Make sure Node.js version is 18+
node --version

# If older, update Node.js
# Then try tests again
```

---

## 📊 **EXPECTED OUTPUT SUMMARY**

### Backend Console
```
[INFO] SafeHer API Server starting...
[INFO] Loaded 635 districts
[INFO] Available endpoints:
  GET  /health
  GET  /crime-map
  GET  /safest-route
  GET  /api/offline-bundle-metadata
  ...
Running on http://127.0.0.1:5000 (Press CTRL+C to quit)
```

### Web Console
```
✓ http://127.0.0.1:5173/
✓ Map loads with district colors (green/orange/red)
✓ Can search and find routes
✓ Shows police/CCTV/light icons
```

### Mobile Console
```
✓ App launches on Android emulator
✓ Shows map of India
✓ Can interact with form
✓ Find routes work
✓ Status shows online/offline
```

### Test Console
```
PASS  riskEngine.test.ts
  ✓ 19 tests passed

PASS  offlineRouting.test.ts
  ✓ 14 tests passed

Total: 33/33 tests passing ✅
```

---

## 🎯 **QUICK REFERENCE COMMANDS**

```bash
# Setup (first time)
pnpm install

# Run everything in parallel (one terminal each)
Terminal 1: cd packages/backend && python app_enhanced.py
Terminal 2: cd packages/web && pnpm dev
Terminal 3: cd packages/mobile && pnpm dev

# Tests
pnpm test --filter @safeher/shared          # RiskEngine tests
pnpm test --filter mobile                    # Offline routing tests

# Build
pnpm build --filter @safeher/shared         # Build shared package

# Build for Android
cd packages/mobile && eas build --platform android

# Clean up
pnpm -r clean
pnpm install --force
```

---

**You're all set! Follow the steps above to run and verify SafeHer.** ✅

Start with Backend, then Web, then Mobile. Check the verification checklist to confirm everything works!

