# PropFinder — Real Estate Platform

Next.js frontend and Express/MongoDB API for property listings, saved homes, inquiries, chat, and moderation.

## Project structure

```text
Real-Estate-Platform/
├── frontend/
│   ├── public/
│   │   ├── images/
│   │   └── logo.png
│   ├── src/
│   │   ├── app/                 # Home, auth, properties, dashboard, favorites, messages, admin
│   │   ├── components/          # Navigation, cards, filters, map, gallery, chat
│   │   ├── services/            # Auth, property, chat, and API clients
│   │   ├── context/             # Authentication state
│   │   └── styles/
│   │       └── globals.css
│   ├── package.json
│   └── next.config.js
├── backend/
│   ├── config/                  # Persistent database and Cloudinary
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── sockets/
│   ├── utils/
│   ├── server.js
│   ├── .env
│   └── package.json
└── README.md
```

## Setup

Install dependencies in both folders:

```powershell
cd backend
npm install
cd ..\frontend
npm install
```

## Running locally

Terminal 1 (backend + local MongoDB):

```powershell
cd backend
npm run dev
```

Terminal 2 (frontend):

```powershell
cd frontend
npm run dev
```

Open http://localhost:3000 (API health check: http://localhost:5000/health).

Run backend tests:

```powershell
cd backend
npm test
```

The backend starts a local, file-backed MongoDB automatically. On Windows, its database files are stored at `%LOCALAPPDATA%\PropFinder\mongodb` in the `realestate` database. Data remains after the backend stops.

If you want demo accounts and listings in a fresh database, run `npm run seed` from `backend` before starting `npm run dev`. Seeding replaces existing demo users and property listings.

Property images work locally without Cloudinary: uploaded images are processed and stored under `backend/public/uploads`. Configure Cloudinary environment variables to use Cloudinary instead.

Demo accounts: `admin@demo.com / admin123`, `agent@demo.com / agent123`, `buyer@demo.com / buyer123`.
