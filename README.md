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

## Deploying to Vercel

In Vercel **Project Settings → Build and Deployment**, set **Root Directory** to `frontend` (enable including files outside the root directory if prompted). The repository root has no `package.json`; Vercel must build the Next.js app from `frontend`. Leave the framework preset as Next.js and use the default install/build commands.

The Vercel deployment is the Next.js frontend; the Express API must run on a separate Node.js host with a persistent MongoDB database. To deploy the API on Render, create a new Blueprint from this repository and use the included `render.yaml`. When prompted, provide `MONGO_URI` from your hosted MongoDB database. The Blueprint configures the service to start from `backend`, use production mode, generate a JWT secret, and allow the Vercel site origin.

Alternatively, deploy the `backend` directory as a long-running Node.js service and configure its environment:

- `NODE_ENV=production`
- `MONGO_URI` to your hosted MongoDB connection string
- `USE_EMBEDDED_MONGO=false`
- `JWT_SECRET` to a strong, private secret
- `CLIENT_URL` to the exact Vercel site origin, such as `https://your-site.vercel.app` (no trailing slash)

In Vercel, set `NEXT_PUBLIC_API_URL` to the public HTTPS URL of that backend, including `/api` (for example, `https://your-api.example.com/api`). Set it for the environments you deploy and redeploy after changing it. The API health check should respond at `https://your-api.example.com/health`. Vercel preview domains must also be included in the backend's `CLIENT_URL` allowlist if you want authentication to work on previews.
