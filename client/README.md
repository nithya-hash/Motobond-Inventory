# Motobond Industries — Frontend Client

React + Vite frontend for the Motobond Industries Automotive Tape Inventory Management System.

## Setup & Running

1. Copy `.env.example` to `.env` (leave `VITE_API_URL` empty in development to use the Vite `/api` proxy to `http://localhost:5001`):

   ```bash
   cp .env.example .env
   ```

2. Install dependencies and start the dev server (runs on port `5173`):

   ```bash
   cd client
   npm install
   npm run dev
   ```

3. Make sure the backend server is running on port `5001` (`cd server && npm run dev`).

## Available Scripts

- `npm run dev` — Start Vite development server on `http://localhost:5173`
- `npm run build` — Build production bundle to `client/dist/`
- `npm run preview` — Preview the production build locally
