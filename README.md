# Ride Matching WebSocket Server

A real-time notification service for a ride-matching backend. It tracks connected drivers and delivers new ride requests (or removes stale requests) over Socket.IO, while HTTP endpoints let the ride-matching API trigger those updates.

This service is designed to work alongside the [ride-matching backend](https://github.com/Ayhampt/ride-matching-engine).

## What it does

- Maintains driver-to-socket connections in Redis so the API can address a driver by ID.
- Sends ride request notifications to selected, currently connected drivers.
- Removes ride notifications when a request is no longer available.
- Reports which requested drivers were reached and which were unavailable.
- Includes a small browser-based driver demo in `public.html`.

## Architecture

```mermaid
flowchart LR
    API[Ride-matching API] -->|POST notification request| HTTP[Express API]
    HTTP -->|look up driver socket| Redis[(Redis)]
    HTTP -->|emit to selected socket| Socket[Socket.IO]
    Driver[Driver client] <-->|login and ride events| Socket
    Driver -->|register driver ID| Redis
```

The driver client connects over Socket.IO and registers its driver ID. The API calls this service over HTTP with a ride ID, ride details, and target driver IDs. Redis maps driver IDs to active socket IDs, allowing the service to deliver each notification directly.

## Tech stack

- Node.js (CommonJS)
- Express 5
- Socket.IO 4
- Redis

## Requirements

- Node.js 18 or later
- A Redis server reachable at the default local address (`localhost:6379`), unless Redis connection configuration is added to the application
- The ride-matching backend on port `3000` only if you want to use the included demo page's login and ride-confirmation flow

## Run locally

```bash
npm install
node server.js
```

The WebSocket server listens on port `3001` by default. Set `PORT` to use another port:

```powershell
$env:PORT = "3002"
node server.js
```

Redis must be running before connecting drivers. The Redis client currently uses the Node Redis default connection settings.

Open [http://localhost:3001/public.html](http://localhost:3001/public.html) to view the demo driver page. It expects the companion API to be available at `http://localhost:3000` for login and booking confirmation. Use valid credentials from that API; the demo page is not a standalone authentication service.

## HTTP API

All endpoints are mounted under `/api`.

### `POST /api/notify-drivers`

Sends a `new-ride-notification` event to each connected driver in `driverIds`.

```json
{
  "rideId": "booking-id",
  "rideInfo": {
    "source": {
      "latitude": 40.7128,
      "longitude": -74.006
    },
    "destination": {
      "latitude": 40.7306,
      "longitude": -73.9352
    },
    "estimatedFare": 18.5
  },
  "driverIds": ["driver-id-1", "driver-id-2"]
}
```

The response includes `notifiedDrivers`, `failedDrivers`, and `totalNotified`. A driver is reported as failed if no active socket is available for that ID.

### `POST /api/remove-ride-notification`

Sends a `remove-ride-notification` event to the specified drivers.

```json
{
  "rideId": "booking-id",
  "driverIds": ["driver-id-1", "driver-id-2"]
}
```

`rideId` and an array of `driverIds` are required. The response includes the notified and unavailable drivers.

## Socket.IO events

| Direction | Event | Payload / behavior |
| --- | --- | --- |
| Client → server | `driver-login` | `{ "driverId": "driver-id" }`; registers the driver's socket in Redis |
| Server → client | `login-success` | Confirms registration and returns the `driverId` |
| Server → client | `new-ride-notification` | `{ "rideId": "...", "rideInfo": {}, "timeStamp": "..." }` |
| Server → client | `remove-ride-notification` | `{ "rideId": "...", "timestamp": "..." }` |
| Client → server | `disconnect` | Removes the driver's socket mapping from Redis |

