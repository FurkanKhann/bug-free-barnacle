# Barnacle (Hyperlocal Social Engine) - Dev Guide

## Architecture Overview
Barnacle connects users instantly with individuals inside a localized 10-kilometer radius utilizing Mongoose Geospatial indices (`$near`), integrated with a live React frontend. 

**Stack:**
- **Frontend**: Next.js (App Router), TailwindCSS, Axios, Socket.IO Client, Leaflet.
- **Backend**: Node.js, Express, MongoDB, Socket.IO, Multer, JWT Authentication.

---

## Technical Paradigms & Quirks

### Local Environment Startup
1. Run MongoDB locally or connect your Atlas URI in `.env`: `MONGO_URI`, `JWT_SECRET`, `PORT=5000`.
2. Backend: `cd server && npm install && npm run dev` (Boots on port 5000).
3. Frontend: `cd client && npm install && npm run dev` (Boots on port 3000).

### Core Systems
1. **Stories Engine:** The `Story (24h)` feature relies on Mongo's `$gte` timestamp evaluations. Inside the feed UI, the Stories horizontally ring up *above* the sticky Navigation bar so they aren't hidden by it. Live stories automatically sync via the `new_post` socket without getting queue-blocked!
2. **Reverse Geocoding:** Navigating `location` sets a `locationName` string by calling `nominatim.openstreetmap.org`. Make sure any mapping coordinates are structured exactly as GeoJSON parameters `[longitude, latitude]`. 
3. **Database Objects vs Strings:** In the frontend, `user.friends` and `user.friendRequests` are fully `.populate()`-ed objects via the `AuthContext` retrieval! Standard matching should look like `.some(f => f._id === targetId)` instead of `.includes()`. Any unpopulated arrays can natively `.includes()`.

### Notable Routes
- `POST /api/users/:id/friend-request`: Triggers a connection. If mirrored mutually, auto-accepts to prevent overlap bugs!
- `POST /api/users/:id/unfriend`: Gracefully yanks standard object ID connections from both profiles permanently.
- `GET /api/posts/nearby`: Takes `longitude` & `latitude`. Requires both users to have matching proximity to see data!
