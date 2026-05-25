# TaskPulse | Premium Team Task Manager

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Ravi-Rajhans/TaskPulse)

TaskPulse is a state-of-the-art, full-stack team collaboration and task management platform. Built with a unified monorepo design, it serves a highly interactive React SPA served by a robust Express API backed by Prisma ORM.

## 🚀 Key Features

- **JWT Authentication**: Secured signup/login flow with tokens and user context state.
- **Glassmorphic UI**: High-fidelity dark mode visual styling leveraging backdrop filters, border glows, Harmonious HSL colors, and micro-interactions.
- **Project & Team Collaboration**: Users can create projects, add teammates by email, and assign roles (Admin/Member).
- **Role-Based Access Control (RBAC)**:
  - **Project Owners / Admins**: Edit/delete projects, manage team member emails, alter roles, and manage tasks.
  - **Project Members**: View task updates, update status, and manage tasks assigned to them.
- **Overdue Task Tracking**: System detects tasks that have crossed their due date and highlights them in the user dashboard.
- **Unified Analytics**: Personal dashboard featuring stats on total tasks, statuses, priorities, and team activities.

---

## 🛠️ Tech Stack & Architecture

- **Frontend**: React 18, TypeScript, Vite, Vanilla CSS Variables, Lucide Icons
- **Backend**: Node.js, Express, TypeScript, Zod validations, JSON Web Token (JWT), BCryptJS
- **Database**: Prisma ORM, PostgreSQL (SQLite for local testing)
- **Monorepo Structure**: Serving static React builds from Express in production to run on a single web service.

---

## 📂 Project Structure

```
├── package.json               # Monorepo orchestrations (build, start, installs)
├── server/                    # Express Backend
│   ├── src/
│   │   ├── app.ts             # App & Routing registration
│   │   ├── index.ts           # Server start & Graceful shutdown
│   │   ├── controllers/       # HTTP controllers (Auth, Projects, Tasks, Dashboard)
│   │   ├── middleware/        # JWT auth & Zod body validation middlewares
│   │   ├── routes/            # Route maps
│   │   ├── utils/             # ApiError custom classes
│   │   └── validations/       # Zod Schemas
│   ├── prisma/
│   │   └── schema.prisma      # DB Schema model definitions
│   └── prepare-db.js          # DB adapter script (auto-swaps SQLite/PostgreSQL)
└── client/                    # React Frontend SPA
    └── src/
        ├── main.tsx
        ├── App.tsx            # Main router and PrivateRoute guards
        ├── context/           # AuthContext (token persistence & apiFetch helper)
        ├── components/        # Sidebar, modals, spinner views
        ├── pages/             # Dashboard, Login, Register, ProjectDetails
        └── styles/            # Theme, glassmorphism, responsive styles
```

---

## 💻 Local Quick Start

TaskPulse automatically sets up a SQLite database locally so you don't need a PostgreSQL server installed.

### 1. Clone & Install Dependencies
From the root directory:
```bash
# Installs root, client, and server dependencies
npm run postinstall
```

### 2. Set Up Database Schema
Generate the client and push the schema to SQLite:
```bash
npm run prisma:migrate
```
*Note: This automatically creates a `server/.env` file and a `dev.db` SQLite database.*

### 3. Run Development Servers
Start both backend (port 5000) and frontend Vite development server (port 3000):
```bash
# In terminal 1 (start API server)
npm run dev:server

# In terminal 2 (start Vite frontend)
npm run dev:client
```
*Browse to `http://localhost:3000` to interact with the application. Vite proxies `/api/*` requests to port 5000 automatically.*

### 4. Build and Test Production Mode
To compile the React files and serve it directly from Express:
```bash
# Build client and server
npm run build

# Start production server
npm run start
```
*Browse to `http://localhost:5000` to test the production bundle.*

---

## 🌐 Railway Deployment (Step-by-Step)

The monorepo structure allows TaskPulse to be deployed to Railway in one click as a single web service with a PostgreSQL database addon.

### Step 1: Push Code to GitHub
Create a repository on GitHub and push the code:
```bash
git init
git add .
git commit -m "Initial commit of TaskPulse Task Manager"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

### Step 2: Create a Railway Project
1. Log in to [Railway.app](https://railway.app/).
2. Click **New Project** -> **Deploy from GitHub repo**.
3. Select your repository.
4. Click **Add Variable** and create a **PostgreSQL** database database service inside your project. (This automatically creates a `DATABASE_URL` environment variable for your web container).

### Step 3: Configure Web Service Variables
Select your web service container on Railway, navigate to **Variables**, and configure:
- `JWT_SECRET`: Any random string (e.g. `your-super-secret-key-goes-here`)
- `NODE_ENV`: `production`
- `PORT`: `5000` (optional, Railway handles this automatically)

### Step 4: Deploy 🚀
Railway will detect `package.json` in the root and automatically build the monorepo using the configured `postinstall`, `build`, and `start` scripts:
1. `npm install` is executed, installing both frontend and backend dependencies.
2. `npm run build` compiles both the React SPA into static assets and the Express server code.
3. `npm run start` is executed:
   - Our `prepare-db.js` script detects the PostgreSQL string in `DATABASE_URL`.
   - It rewrites `schema.prisma` to use the `postgresql` provider.
   - It runs `prisma db push` to generate the Postgres tables dynamically.
   - Starts the Express backend which serves the React assets on the root domain.
4. Your application is live! Click **Generate Domain** in Railway settings to access the live app.
