# Project Context 🗺️

## Vision & Goals
A highly addictive, hyperlocal social media platform focused on real-time, geo-based content discovery. It aims to maximize retention and session time through instant notifications and localized interactions (1-10km discovery radius).

## Current Progress
- `[x]` Monorepo workspace initialized
- `[x]` README.md and context.md created
- `[ ]` Client setup (Next.js + Tailwind)
- `[ ]` Server setup (Node.js + Express)
- `[ ]` Auth implementation (Email/Password & JWT)
- `[ ]` Map interface (React Leaflet)
- `[ ]` Posts & Feed logic

## Pending Features
- User Auth System.
- Geo-location Post creation with photos/videos.
- Near Me Feed (Sorting by location proximity).
- Leaflet Map viewing nearby pins.
- Smart Privacy control (radius limitation on posts).
- Likes, Comments, Chat (Sockets).

## Architecture Decisions
- **Monorepo setup**: `/client` and `/server`, which allows to run them parallelly yet keep isolated packages.
- **Frontend Framework**: Next.js App Router for optimized modern rendering. Styling with Tailwind CSS for rapid prototyping and aesthetics.
- **Backend Framework**: Node + Express.js APIs for simpleREST architectures.
- **Database**: MongoDB with Mongoose. Important: Use `2dsphere` indexes on location fields for efficient querying via `$near`.
- **Mapping**: Leaflet through `react-leaflet`. It offers great open-source capabilities without API keys.
- **State Management**: React Context / Hooks since the MVP needs are fairly localized to feed lists and map coordinates. 
- **Sockets**: Socket.io will be brought in for real-time engagement limits and feed updating.

## Database Schema Overview (Proposed)
1. **User**: `_id`, `username`, `email`, `passwordHash`, `bio`, `profilePicture`, `location` (Point).
2. **Post**: `_id`, `userId`, `mediaUrl`, `caption`, `location` (Point), `radiusVisibility` (in meters), `createdAt`, `likes`, `comments`.

## Coding Conventions
1. **Frontend**: Functional components, Tailwind utility classes exclusively. Keep components small, use `src/` directory convention.
2. **Backend**: Controllers and Routes split logically. Example: `routes/post.routes.js` to `controllers/post.controller.js`.
3. **Commit styling**: Meaningful commits (`feat: ...`, `fix: ...`, `chore: ...`).

⚠️ *This document must be updated continuously after implementing each major milestone or feature.*
