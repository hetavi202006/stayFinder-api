# StayFinder — Distributed Hotel Booking Platform
[![CI](https://github.com/hetavi202006/stayFinder-api/actions/workflows/ci.yml/badge.svg)](https://github.com/hetavi202006/stayFinder-api/actions/workflows/ci.yml)
A containerized hotel search and booking platform built with **Node.js, Express, PostgreSQL and Redis**. An API Gateway routes requests to independently runnable Inventory and Booking services. Booking availability is protected by PostgreSQL transactions and row locking.

## Architecture
- **API Gateway (port 3000):** single public entry point; proxies hotel and booking API traffic to domain services.
- **Inventory Service (port 3001):** hotel search and hotel management, with Redis response caching.
- **Booking Service (port 3002):** reservation creation, lookup and cancellation; retains the PostgreSQL row-locking transaction to prevent concurrent overbooking.
- **PostgreSQL:** shared relational persistence for this first service decomposition. Database ownership and independent schemas are a future migration, not claimed as complete.
- **Redis:** optional 60-second hotel search cache with graceful fallback when Redis is unavailable.

The gateway and domain services are separate Node.js processes and Docker containers. The existing `/api/hotels` and `/api/bookings` public routes remain unchanged.

## Features
- Search hotels by city and maximum price
- Optional Redis caching for hotel search responses (60-second TTL) with cache invalidation when a hotel is created; API continues to work if Redis is unavailable
- Create bookings with date validation and room-availability checks
- Overbooking prevention using `SELECT ... FOR UPDATE` inside a transaction
- Cancel bookings (frees the room for those dates)
- Relational schema with foreign keys, CHECK constraints and indexes

## Tech stack
Node.js, Express, PostgreSQL, Redis, HTTP Proxy, Jest, Supertest, Docker, Docker Compose, GitHub Actions

## Service development
Run the gateway with `npm start`, or start the domain processes independently with `npm run start:inventory` and `npm run start:booking`. Each service expects PostgreSQL to be available and the schema to have been initialized.

## Redis cache
Docker Compose starts Redis automatically. Hotel search responses are cached for 60 seconds and hotel creation invalidates the search cache. Set `REDIS_URL` to enable caching; if Redis is unavailable, requests fall back to PostgreSQL.

## Run with Docker
```bash
docker compose up --build
```
The public API and web frontend are available through the gateway at http://localhost:3000. Docker Compose starts PostgreSQL, runs a one-time schema initializer, starts Redis, then starts the Inventory and Booking services behind the gateway.

To stop the stack: `docker compose down`. To also remove local database data: `docker compose down -v`.
API runs at http://localhost:3000

## Run locally
```bash
docker compose up -d db      # start PostgreSQL only
cp .env.example .env
npm install
npm start
```

## Run tests
Tests use a separate database (`stayfinder_test`), created automatically by Docker Compose.
```bash
docker compose up -d db
npm test
```

## API
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/api/hotels?city=&maxPrice=` | Search hotels |
| GET | `/api/hotels/:id` | Get one hotel |
| POST | `/api/hotels` | Create a hotel |
| POST | `/api/bookings` | Create a booking |
| GET | `/api/bookings/:id` | Get a booking |
| DELETE | `/api/bookings/:id` | Cancel a booking |

### Example
```bash
curl -X POST localhost:3000/api/hotels -H "Content-Type: application/json" \
  -d '{"name":"Sea View","city":"Goa","pricePerNight":2500,"totalRooms":2,"rating":4.5}'

curl -X POST localhost:3000/api/bookings -H "Content-Type: application/json" \
  -d '{"hotelId":1,"guestName":"Asha","guestEmail":"asha@example.com","checkIn":"2026-12-01","checkOut":"2026-12-05"}'
```

## CI
Every push runs the test suite against a PostgreSQL service container, then builds the Docker image
(`.github/workflows/ci.yml`).
