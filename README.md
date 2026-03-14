## HabitFlow – Habit Tracker Dashboard

**HabitFlow** is a modern, responsive habit tracking dashboard built with **React**, **Vite**, **TailwindCSS**, **Firebase (Auth + Firestore + Hosting)**, and **Recharts**.

It supports email/password authentication, habit CRUD, daily check-ins, weekly/monthly charts, and a clean dashboard layout.

### 1. Prerequisites

- Node.js 18+ and npm
- A Firebase project with:
  - Email/Password authentication enabled
  - Cloud Firestore in production or test mode
  - Firebase Hosting set up

### 2. Environment configuration

Create a `.env` file in the project root with your Firebase config:

```bash
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

You can copy these values from your Firebase console under **Project settings → General → Your apps (Web)**.

### 3. Install & run locally

```bash
npm install
npm run dev
```

Open the local URL printed in the terminal (usually `http://localhost:5173`).

### 4. Core flows

- **Signup / Login**: Email + password authentication with clear error messages.
- **Protected routes**: `/dashboard` and `/profile` are only available for authenticated users.
- **Habit management**:
  - Create habits with name, frequency (daily/weekly), start date, and active flag
  - Edit and delete habits (with delete confirmation)
  - Active/inactive state visually indicated
- **Daily check-ins**:
  - Checkbox next to each habit to mark it complete for the current day
  - Stored as dated log documents in Firestore
  - History is used to compute streaks and charts
- **Progress visualization**:
  - Weekly bar chart of completed habits
  - Monthly line chart of total completions
  - Summary stats: completion %, best streak, best habit
- **Profile & settings**:
  - View basic profile (name, email)
  - Update email and password (Firebase Auth)

### 5. Firebase Hosting deployment

1. Install and log into the Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
```

2. Initialize hosting (run in project root):

```bash
firebase init hosting
```

- Select your Firebase project
- Choose `dist` as the public directory
- Configure as a single-page app (rewrite all URLs to `index.html`)

3. Build and deploy:

```bash
npm run build
firebase deploy --only hosting
```

After deployment, your app will be available at the Hosting URL shown in the terminal.

