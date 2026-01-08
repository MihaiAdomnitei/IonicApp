Aplicatia gestioneaza obiecte de tip Book, cu urmatoarele atribute:
   id- string
   title - string
   price - int
   date - date
   sold - boolean

Am implementat functionalitatea de add Book si edit Book in care se poate edita titlul unei carti.


How to run this project

Prerequisites

- Node.js 18+ and npm installed (https://nodejs.org)
- Two terminals or two terminal tabs

1) Start the backend (Node/Koa) – runs on http://localhost:3000
- Open a terminal
- cd my-node-server
- npm install
- npm start

2) Start the frontend (Ionic React + Vite) – runs on http://localhost:5173
- Open a second terminal
- cd my-ionic-app
- npm install
- npm run dev
- Open http://localhost:5173 in your browser

Configuration
- The API base URL is set in src\todo\itemApi.tsx as localhost:3000 for both HTTP and WebSocket.
  If you run the server on a different host/port, update baseUrl accordingly.

Available scripts
Frontend (my-ionic-app):
- npm run dev        # start Vite dev server
- npm run build      # production build
- npm run preview    # preview the production build locally
- npm run test.unit  # run unit tests (Vitest)
- npm run test.e2e   # run e2e tests (Cypress; ensure app and API are running)

Backend (my-node-server):
- npm start          # starts the Koa server with nodemon on port 3000

Troubleshooting
- If the app does not load data, make sure the backend is running on port 3000.
- If port 3000 or 5173 is in use, stop the conflicting process or change the ports (and update itemApi.tsx if you change the API port).


How to demo the features in iOS (Capacitor)

Prerequisites (iOS)
- A Mac with macOS and Xcode 15+ installed (from the App Store)
- CocoaPods installed: sudo gem install cocoapods
- Node.js 18+ and npm (see run instructions above)

Important notes
- The backend runs on http://localhost:3000 by default (my-node-server).
- For the iOS Simulator, http://localhost:3000 works as-is.
- For a real iPhone/iPad, replace localhost:3000 with your Mac’s local IP (e.g., 192.168.1.10:3000) in my-ionic-app\src\todo\itemApi.tsx (baseUrl variable). Ensure the device and Mac are on the same Wi‑Fi network.

A) Run on iOS Simulator (recommended for quick demo)
1) Start the backend
   - Open a terminal
   - cd my-node-server
   - npm install
   - npm start   # runs on http://localhost:3000
2) Prepare the frontend web assets for Capacitor
   - Open a second terminal
   - cd my-ionic-app
   - npm install
   - npm run build
3) Add/sync the iOS platform (first time you do this in the repo)
   - npx cap add ios      # only the first time
   - npx cap sync ios     # copy web assets to the iOS project
4) Open in Xcode and run on a simulator
   - npx cap open ios
   - In Xcode: select an iPhone simulator (e.g., iPhone 15) and press Run ▶

B) Optional: Live Reload in Simulator (faster UI iteration)
1) Keep backend running (step A.1).
2) Start the Vite dev server for the frontend
   - cd my-ionic-app
   - npm run dev
3) In a new terminal, run the app with live reload
   - cd my-ionic-app
   - npx cap run ios -l --external
   This will point the native app to your dev server. If you change UI code, it reloads automatically.

C) Run on a real iOS device (over USB)
1) Update API base URL (only needed for real device)
   - Edit my-ionic-app\src\todo\itemApi.tsx and set baseUrl to your Mac’s local IP, e.g. const baseUrl = '192.168.1.10:3000';
   - Make sure both device and Mac are on the same Wi‑Fi network.
2) Rebuild and sync
   - cd my-ionic-app
   - npm run build
   - npx cap sync ios
3) Open in Xcode and configure signing
   - npx cap open ios
   - In Xcode, select your Team under Signing & Capabilities for the target, connect your iPhone via USB, select it as the run destination, then press Run ▶
4) App Transport Security (ATS) for HTTP (if needed)
   - Because the backend uses HTTP (not HTTPS), iOS may block requests on a real device.
   - In Xcode, select the iOS app target → Info → add “App Transport Security Settings” (dictionary):
     • Allow Arbitrary Loads = YES (for quick demo), or
     • Add an Exception Domain for your Mac’s IP (e.g., 192.168.1.10) and set “Allow Insecure HTTP Loads” = YES.
   - Re-run the app after changing ATS settings.

Troubleshooting (iOS)
- Blank list / no data: confirm the backend is running on port 3000 and reachable from the simulator/device.
- Real device can’t reach backend: use your Mac’s IP instead of localhost in itemApi.tsx; ensure the phone and Mac are on the same network; check firewall rules on macOS.
- WebSocket not connecting: the app uses ws://<host>:3000; make sure the same host/IP works in a browser from the device; keep the backend terminal open to see connection logs.
- Changes don’t show up after build: run npx cap sync ios again, or use Live Reload (section B).
- CocoaPods errors: run pod repo update inside ios/App, or from project root run npx cap sync ios again after installing CocoaPods.
