# City Bus Pass and Route Management API

REST API for bus routes and stops, monthly pass applications with approval, and pass issuing.
Backend Development Fundamentals, Section 307, Learning Group 2.

Phase 1 (tag `v1-sqlite`): Node.js, Express, SQLite (better-sqlite3).
Phase 2 (tag `v2-mongodb`): MongoDB with Mongoose. The current application uses MongoDB.

## Setup

Requirements: Node.js 20 or newer and npm.

1. Clone the repository and open the folder.
2. Install packages: `npm install`
3. Create a MongoDB database and obtain a connection URI.
4. Copy `.env.example` to `.env`, set your own `JWT_SECRET` and your `MONGODB_URI` (MongoDB Atlas, and allow your IP address under Network Access).
5. Create the staff accounts (public registration only creates commuters):
   - `node src/utils/seedUser.js "Admin User" admin@buspass.com Admin@12345 admin`
   - `node src/utils/seedUser.js "Depot Clerk" clerk@buspass.com Clerk@12345 depot_clerk`
6. Start the server: `npm run dev` (or `npm start`). It listens on http://localhost:3000
7. Check it works: open http://localhost:3000/health

The `logs/` folder and the `passes/` folder are created automatically where required.

## Environment variables

| Variable | Meaning | Example |
|---|---|---|
| PORT | Port the server listens on | 3000 |
| JWT_SECRET | Secret used to sign login tokens (keep private) | a long random text |
| JWT_EXPIRES_IN | Token lifetime | 1h |
| MONGODB_URI | MongoDB connection URI | mongodb://localhost:27017/buspass |

## Roles

| Role | Can do |
|---|---|
| admin | Everything, including deleting records and expiring or deleting passes |
| depot_clerk | Create and update stops, routes, buses and route stops; review applications; import timetables |
| commuter | Read data; apply for, edit and cancel own pending applications; view own passes |

## Endpoints

All paths start with `/api/v1`. Every endpoint except `/health`, `/auth/register` and `/auth/login` needs the header `Authorization: Bearer <token>`.

| Method | Path | Who | Owner |
|---|---|---|---|
| POST | /auth/register | public | Sushmitha |
| POST | /auth/login | public | Sushmitha |
| GET | /auth/me | any logged in user | Sushmitha |
| GET | /stops | any logged in user | Sushmitha |
| POST | /stops | admin, depot_clerk | Sushmitha |
| GET | /stops/:id | any logged in user | Sushmitha |
| PUT | /stops/:id | admin, depot_clerk | Sushmitha |
| DELETE | /stops/:id | admin | Sushmitha |
| GET | /routes | any logged in user | Naga Sai |
| POST | /routes | admin, depot_clerk | Naga Sai |
| GET | /routes/:id | any logged in user | Naga Sai |
| PUT | /routes/:id | admin, depot_clerk | Naga Sai |
| DELETE | /routes/:id | admin | Naga Sai |
| GET | /routes/:routeId/stops | any logged in user (JOIN) | Geetha Sree |
| POST | /routes/:routeId/stops | admin, depot_clerk | Geetha Sree |
| DELETE | /routes/:routeId/stops/:stopId | admin, depot_clerk | Geetha Sree |
| GET | /stops/:stopId/routes | any logged in user (JOIN) | Geetha Sree |
| POST | /timetable/import | admin, depot_clerk (CSV stream) | Geetha Sree |
| GET | /buses | any logged in user | Navaneeth |
| POST | /buses | admin, depot_clerk | Navaneeth |
| GET | /buses/:id | any logged in user | Navaneeth |
| PUT | /buses/:id | admin, depot_clerk | Navaneeth |
| DELETE | /buses/:id | admin | Navaneeth |
| GET | /applications | any logged in user (commuters see their own) | Jahnavi |
| POST | /applications | commuter | Jahnavi |
| GET | /applications/:id | owner or staff | Jahnavi |
| PUT | /applications/:id | commuter (pending only) | Jahnavi |
| PATCH | /applications/:id/review | admin, depot_clerk | Jahnavi |
| DELETE | /applications/:id | commuter, admin (pending only) | Jahnavi |
| GET | /passes | any logged in user (commuters see their own) | Yashwanth |
| GET | /passes/:id | owner or staff | Yashwanth |
| GET | /passes/:id/file | owner or staff (reads the pass text file) | Yashwanth |
| PATCH | /passes/:id/status | admin | Yashwanth |
| DELETE | /passes/:id | admin | Yashwanth |
| GET | /health | public (outside /api/v1) | Navaneeth |

## Response format

Success: `{ "success": true, "message": "...", "data": ... }`
Error: `{ "success": false, "message": "...", "details": [...] }`

Status codes used: 200, 201, 204, 400, 401, 403, 404, 409, 500.

## Timetable import (stream task)

`POST /api/v1/timetable/import` with `Content-Type: text/csv` and the CSV as the request body.
Header row: `route_number,stop_name,stop_order,arrival_time`. A sample file is in `data/sample-timetable.csv`.
The file is processed with `pipeline`: request stream, line splitter (Transform), row parser (Transform), database writer (Writable).
Rejected rows are written to `logs/timetable-rejects.csv` with the line number and the reason.
Command line use: `node src/streams/importTimetable.js data/sample-timetable.csv`

## Pass files (file task)

When a clerk approves an application, a pass is stored in the database and a text file `passes/<pass number>.txt` is written with the `fs/promises` API.

## Logs

- `logs/access.log`: one line per request
- `logs/error.log`: every error handled by the central error handler

## Testing

Import `postman-export/city-bus-pass-api.postman_collection.json` into Postman and run the collection with the server running.
It covers success and failure cases (400, 401, 403, 404, 409) for every endpoint. The Auth folder runs first and saves the tokens.

## Route query endpoint (MongoDB)

`GET /api/v1/routes` needs a login token and supports these query parameters together:

| Parameter | Meaning | Example |
|---|---|---|
| search | Case-insensitive search on stop name, route name or route number | `search=ameer` |
| depot | Depot name, case-insensitive | `depot=Hyderabad Depot` |
| bus_type | ordinary, express or ac | `bus_type=express` |
| sort | route_number, length_km, -length_km, first_departure, -first_departure | `sort=-length_km` |
| page, limit | Pagination (limit 1 to 100, default 10) | `page=2&limit=5` |

The response is `{ items, pagination: { page, limit, total, pages } }` inside `data`.

## Phase 2 notes

The SQLite version is kept in the tag `v1-sqlite`. This version stores users, stops, routes, route stops, buses, applications and passes in MongoDB with Mongoose schemas. Route stops reference both routes and stops with ObjectIds and use `populate`.

Tests: the Postman collection in `postman-export` has 239 tests (success and failure cases, role checks, query endpoint) and all pass.
