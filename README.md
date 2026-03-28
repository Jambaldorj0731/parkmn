# ParkGo Structured Frontend + Real Backend

This package keeps the uploaded v5 UI/UX look, but restructures the frontend into separate files and connects it to a real Node/Express backend with persistent JSON storage.

## Frontend structure
- `frontend/app.html`
- `frontend/login.html`
- `frontend/signup.html`
- `frontend/forgot-password.html`
- `frontend/splash.html`
- `frontend/assets/css/app.css`
- `frontend/assets/css/auth.css`
- `frontend/assets/js/app.js`
- `frontend/assets/js/auth.js`

## Backend
- `backend/src/server.js`
- `backend/src/routes/auth.js`
- `backend/src/routes/app.js`
- `backend/src/lib/store.js`
- `backend/data/db.json` is auto-created on first run

## Run

### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
python -m http.server 5500
```

Open:
```bash
http://localhost:5500/splash.html
```

## Notes
- The main app UI is still the uploaded design, moved into structured files.
- Backend stores users, wallet, vehicles, session, and history in a JSON file.
- Auth token format is demo-style for local development.
