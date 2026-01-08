# 🚗 Ionic Car Manager

A full-featured cross-platform mobile application for managing a car inventory, built with Ionic React and Node.js. Features offline-first architecture, real-time updates, and native camera/GPS integration.

## ✨ Features

- 🔐 **JWT Authentication** - Secure user login with token-based auth
- 📡 **Offline Support** - Full functionality without internet connection
- 🔄 **Auto Sync** - Automatic synchronization when back online
- ⚡ **Real-time Updates** - WebSocket integration for live data updates
- 📸 **Photo Capture** - Native camera access and gallery picker
- 📍 **Geolocation** - GPS tracking with interactive map (Leaflet)
- 📄 **Infinite Scroll** - Server-side pagination for large datasets
- 🔍 **Search & Filter** - Real-time search with multiple filters
- 🎨 **Beautiful UI** - Smooth animations and responsive design
- 📱 **Cross-platform** - Runs on iOS, Android, and Web

## 🛠️ Tech Stack

### Frontend
- **Ionic React 7** - Mobile UI framework
- **React 18** - UI library
- **TypeScript** - Type-safe development
- **Capacitor 5** - Native device access
- **Leaflet** - Interactive maps
- **Axios** - HTTP client
- **WebSocket** - Real-time communication

### Backend
- **Node.js** - JavaScript runtime
- **Koa.js** - Web framework
- **JWT** - Authentication
- **WebSocket** - Real-time server
- **Multer** - File uploads

## 📋 Prerequisites

- Node.js 18+
- npm 9+
- iOS development: macOS with Xcode 15+
- Android development: Android Studio

## 🚀 Quick Start

### 1. Clone Repository
```bash
git clone https://github.com/MihaiAdomnitei/IonicApp.git
cd IonicApp/Ionic1
START BACKEND
cd my-node-server
npm install
npm start
# Server runs on http://localhost:3000
START FRONTEND
cd my-ionic-app
npm install
npm run dev
# App runs on http://localhost:5173

