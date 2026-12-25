# Job Application Tracker

A simple MERN application for recording job applications and tracking each opportunity from application through offer or rejection.

## Features

- Add, view, edit, and delete job applications.
- Search by company or role and filter by application status.
- View counts for Applied, Interview, Offer, and Rejected.
- Validate company, role, status, date, job link, and notes.
- Accept today's date in the user's local timezone while rejecting future dates.
- Show field-level validation messages and confirm before deleting.

## Technologies

- **Frontend:** React, Vite, plain JavaScript, and plain CSS.
- **Backend:** Node.js, Express, and Mongoose.
- **Database:** MongoDB.
- **API tests:** Vitest, Supertest, and mongodb-memory-server.
- **Configuration:** dotenv.

No TypeScript, Redux, authentication, or UI component libraries are used.

## Architecture and request flow

```text
Browser
  React page and components
       |
       | fetch from client/src/api/applications.js
       v
  Vite development proxy (/api)
       |
       v
  Express app (server/app.js)
       |
       v
  Routes -> Controllers -> Application model (Mongoose)
                                  |
                                  v
                               MongoDB

JSON response or { message, errors }
  -> fetch API module -> React state -> page and components
```

`server/app.js` configures the app without starting a listener; `server/server.js` loads environment variables, connects to MongoDB, and starts the server. In development, Vite forwards `/api` requests to `http://localhost:5000`.

## API

Base path: `/api/applications`

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/applications?search=&status=` | List applications; search matches company or role, and either query is optional. |
| GET | `/api/applications/stats` | Return counts for each status, including zero counts. |
| GET | `/api/applications/:id` | Get one application. |
| POST | `/api/applications` | Create an application. |
| PUT | `/api/applications/:id` | Update supplied application fields. |
| DELETE | `/api/applications/:id` | Delete an application. |

An application has `company` and `role` (required, trimmed, up to 100 characters), `status` (`Applied`, `Interview`, `Offer`, or `Rejected`; defaults to `Applied`), `appliedDate` (required, `YYYY-MM-DD`, not in the future), optional `jobLink` (HTTP or HTTPS), optional `notes` (up to 500 characters), and timestamps.

Create requests include `X-Client-Timezone` because `appliedDate` is required. Updates include that header when changing `appliedDate`. Use an IANA timezone such as `America/New_York`. Errors have the shape `{ "message": "...", "errors": null }`; validation errors include field details in `errors`.

## Setup

Install Node.js 22.12 or newer and have MongoDB running locally, or use a MongoDB connection URI.

From the repository root, copy the example environment file:

```powershell
Copy-Item server/.env.example server/.env
```

Edit `server/.env` and set `MONGODB_URI` and `PORT`. The example values connect to a local database named `job-application-tracker` and use port `5000`.

Install dependencies:

```powershell
npm --prefix server install
npm --prefix client install
```

## Run

Start the backend in one terminal:

```powershell
npm --prefix server start
```

Start the Vite frontend in a second terminal:

```powershell
npm --prefix client run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`. The development proxy expects the backend at `http://localhost:5000`.

## Test and build

Run the backend API tests:

```powershell
npm --prefix server test
```

Build the frontend for production:

```powershell
npm --prefix client run build
```

## Screenshots

### Application form and dashboard

![Application tracker dashboard and form](docs/screenshots/Screenshot%20%281756%29.png)

### Application list

![Application tracker with an application in the list](docs/screenshots/Screenshot%20%281757%29.png)

### Empty state

![Application tracker empty state](docs/screenshots/Screenshot%20%281758%29.png)

## AI development experience (Code0)

### Planning

Planned the tracker features, Application fields and rules, folder layout, and API routes before implementation.

**What I verified:**

### Backend APIs

Implemented the Express and Mongoose API, database configuration, application validation, search, filters, status counts, and centralized errors.

**What I verified:**

### React frontend

Implemented the Vite application page, reusable form and list components, fetch API module, development proxy, and responsive CSS.

**What I verified:**

### Review and debugging with tests

Added API regression tests and fixed issues found during review, including error statuses, partial updates, and clearing job links.

**What I verified:**

### Dependency upgrades

Updated backend dependencies following the dependency audit and adjusted the Mongoose update option for the upgraded version.

**What I verified:**

## Known limitations

- The application list and status counts use the full collection without pagination. This is sufficient for the assessment-sized dataset, but large collections may increase response time and memory use.
- There is no authentication; this is a single-user application.
