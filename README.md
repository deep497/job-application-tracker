# job-application-tracker
MERN app to track job applications and their status

## Backend setup

1. Install Node.js and MongoDB.
2. In `server`, copy `.env.example` to `.env` and set `MONGODB_URI` and `PORT`.
3. Run `npm install`, then `npm start` from the `server` directory.
4. The API is available at `http://localhost:5000/api/applications` by default.

For create and update requests, send a JSON body and an `X-Client-Timezone` header containing an IANA timezone such as `America/New_York`. Send `appliedDate` as `YYYY-MM-DD`; the API saves it as a date-only value and accepts today's date in that timezone.

## Application API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/applications?status=Applied&search=company` | List applications; status and company/role search are optional. |
| GET | `/api/applications/stats` | Count applications for each status. |
| GET | `/api/applications/:id` | Get one application. |
| POST | `/api/applications` | Create an application. |
| PUT | `/api/applications/:id` | Update supplied application fields. |
| DELETE | `/api/applications/:id` | Delete an application. |

Errors use `{ "message": "...", "errors": null }`; validation and request errors include details in `errors`.

## Frontend setup

1. In a separate terminal, open `client` and run `npm install`.
2. Start the backend with the steps above, then run `npm run dev` from `client`.
3. Open the Vite URL shown in the terminal (usually `http://localhost:5173`). Vite proxies `/api` requests to the backend at `http://localhost:5000`.
4. To create a production build, run `npm run build` from `client`.

## Known limitations

- The application list and status counts use the full collection without pagination. This is sufficient for the assessment-sized dataset, but large collections may increase response time and memory use.
