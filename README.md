# CollabU — React + Local SQLite App

Turn Ideas Into Teams — built with React, React Router, Vite, and a local Node + SQLite database.

## Project Structure

```text
ideathon/
├── index.html
├── package.json
├── vite.config.js          # Proxies /api requests to localhost:3001
├── server/
│   ├── index.js            # Local REST API (/api/auth/*, /api/projects, /api/students, /api/requests/*)
│   ├── db.js               # Node built-in SQLite (server/data/teamup.db) + initial seed data
│   └── auth.js             # Scrypt password hashing & HMAC session tokens
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── api.js
    ├── styles.css
    ├── data/mockData.js
    ├── pages/
    │   ├── HomePage.jsx
    │   ├── SignUpPage.jsx
    │   ├── LoginPage.jsx
    │   └── ProfilePage.jsx
    └── components/
        ├── CtaSection.jsx
        ├── Hero.jsx
        ├── HowItWorks.jsx
        ├── Icon.jsx
        ├── Navbar.jsx
        ├── ProjectsSection.jsx
        ├── TeammatesSection.jsx
        └── Toast.jsx
```

## Running Locally

From the `ideathon/` folder:

```powershell
npm.cmd install
npm.cmd run dev
```

This starts both:
- **React (Vite):** `http://localhost:5173`
- **Local SQLite API server:** `http://localhost:3001` (database file saved at `server/data/teamup.db`)
