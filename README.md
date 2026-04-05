# Bug-Free Barnacle 🗺️

A modern, addictive, hyper-local social media platform focused on real-time, location-based content sharing and discovery.

## 🌟 Product Vision
This product is designed to be highly addictive and community-driven. Through real-time interactions, geo-based discovery, and continuous engagement loops, it brings users closer to their surroundings. Experience the thrill of live nearby activity, instant notifications, and hyper-local personalization.

## 🚀 Features
- **Authentication**: Secure email/password login (with Google OAuth & Mobile OTP planned).
- **Core Geo-Based Posts**: Upload photos/videos with precise GPS coordinates.
- **Smart Privacy System**: Posts visible only within selected radius (e.g., 1–10 km).
- **Interactive Feed**: Real-time nearby feed and map view with Leaflet.
- **Engagement**: Likes, comments, emoji reactions, and real-time interactions.

## 🛠 Tech Stack
- **Frontend**: Next.js (App Router), Tailwind CSS, React-Leaflet
- **Backend**: Node.js, Express, Socket.io
- **Database**: MongoDB (Mongoose, utilizing 2dsphere geo-indexing)
- **Authentication**: JWT token-based auth

## 📦 Setup Instructions

*(Ensure you have Node.js and MongoDB available)*

### Backend (Server)
1. Navigate to `server` folder: `cd server`
2. Install dependencies: `npm install`
3. Create a `.env` file containing your `MONGO_URI` and `JWT_SECRET`.
4. Run development server: `npm run dev`

### Frontend (Client)
1. Navigate to `client` folder: `cd client`
2. Install dependencies: `npm install`
3. Run development server: `npm run dev`

## 📁 Folder Structure
- `/client`: Next.js frontend application.
- `/server`: Express + Socket.io backend API.

## 🛣 Future Roadmap
- Geofencing (Posts tied to specific places)
- Memory Rewind
- "Seen Nearby" Analytics
- Stories (24h visibility)
- Activity Heatmaps
