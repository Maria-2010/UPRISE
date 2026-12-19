# UPRISE

**Rise beyond yesterday.**

UPRISE is a student productivity and study-management web app built for planning work, recording real study time, setting measurable goals, and reviewing progress.

## Features

- **Dashboard:** daily overview, upcoming work, overdue tasks, study streak, and weekly activity.
- **Study Planner:** create, edit, complete, delete, search, filter, and sort tasks by date, priority, and status.
- **Study Sessions:** run a live study timer or manually log a session; edit, search, filter, and remove records.
- **Goals:** set daily, weekly, monthly, or custom goals for study time, completed tasks, and focus sessions.
- **Weekly Timetable:** create recurring study and break blocks, with overlap checks.
- **Study History:** review, search, filter, edit, and remove recorded activity.
- **Focus Mode:** timed focus sessions and short/long breaks.
- **Progress:** daily, weekly, monthly, subject, streak, and task summaries.
- **Settings:** themes, optional browser reminders, JSON backup export/import, data clearing, and reset.

## Privacy and storage

UPRISE does not require an account. Records are stored in the browser's local storage on the device being used. Data does not automatically sync between devices or browsers. Use the JSON backup feature to move or preserve records.

Browser notifications are optional and depend on browser support and permission. Reminders only run while the app is open in a browser tab.

## Run locally

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

## Technology

- React 18
- Vite 5
- JavaScript
- CSS
- Lucide React icons
- Browser Local Storage and Notifications APIs

## Project structure

- `src/pages` — app screens
- `src/components` — shared UI components
- `src/lib` — app state, storage, date, reminder, and statistics helpers
- `src/index.css` — responsive interface and themes

---

Built as a student-focused productivity project for the IAIB 2026 Buildathon.
