# Ride Matching WebSocket Server

> A real-time notification microservice that connects ride-matching systems with
> available drivers using **Node.js, Express, Socket.IO, and Redis**.

This project demonstrates event-driven communication in a ride-sharing
platform. It maintains a live registry of connected drivers, delivers targeted
ride requests over WebSockets, and removes stale ride notifications when a
booking is no longer available.

The service is designed to work with a separate ride-matching backend and
includes a browser-based driver interface for demonstrating the complete
notification flow.

## Why This Project Matters

Ride-matching systems need to notify nearby drivers quickly and reliably without
exposing every ride request to every connected user. This service provides a
focused notification layer that:

- Maps a driver's application ID to an active WebSocket connection.
- Sends ride requests only to selected driver connections.
- Reports successful and unavailable deliveries.
- Removes notifications when a ride is cancelled or assigned.
- Separates real-time Socket.IO communication from HTTP API integration.
- Keeps driver/socket state in Redis for centralized access.

## Features

- Real-time driver registration with `driver-login`
- Targeted ride notifications for one or more drivers
- Notification removal for cancelled or unavailable rides
- Redis-backed driver-to-socket and socket-to-driver mappings
- Automatic Redis cleanup when a client disconnects
- REST endpoints for backend integration
- HTTP delivery status for successful and unavailable drivers
- Browser demo for login, connection, ride display, and ride confirmation
- Configurable server port through the `PORT` environment variable

## Technology Stack

| Area | Technology |
| --- | --- |
| Runtime | Node.js |
| HTTP server | Express |
| Real-time communication | Socket.IO |
| Shared connection state | Redis |
| Demo client | HTML, CSS, and JavaScript |
| Module format | CommonJS |

## Architecture

```mermaid
flowchart LR
    Backend[Ride-matching backend] -->|POST ride data| API[Express REST API]
    API --> Redis[(Redis)]
    API -->|Targeted socket event| IO[Socket.IO server]
    Redis -->|Driver/socket lookup| API
    IO --> Driver[Connected driver]
    Driver -->|driver-login| IO
    Driver -->|Disconnect| IO
    IO -->|Remove Redis mappings| Redis
```

### Connection Flow

1. A driver authenticates with the companion ride-matching backend.
2. The demo client obtains the driver's application ID.
3. The client opens a Socket.IO connection and emits `driver-login`.
4. The server stores both the driver-to-socket and socket-to-driver mappings in Redis.
5. The ride-matching backend sends ride data to a notification HTTP endpoint.
6. The server resolves each driver ID to an active Socket.IO socket.
7. The server emits the ride event directly to available drivers.

### Redis State

| Redis structure | Purpose |
| --- | --- |
| `driver_sockets` hash | Maps a driver ID to a Socket.IO socket ID |
| `socket:<socketId>` string | Maps a socket ID back to a driver ID |

The reverse mapping enables reliable cleanup after a driver disconnects.


## API Overview

The HTTP API is mounted at `/api`.

### Notify connected drivers

```http
POST /api/notify-drivers
Content-Type: application/json
```

```json
{
  "rideId": "ride-101",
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
  "driverIds": ["driver-001", "driver-002"]
}
```

The server emits `new-ride-notification` to available sockets and returns both
`notifiedDrivers` and `failedDrivers`.

### Remove a ride notification

```http
POST /api/remove-ride-notification
Content-Type: application/json
```

```json
{
  "rideId": "ride-101",
  "driverIds": ["driver-001", "driver-002"]
}
```

The server emits `remove-ride-notification` to available drivers and reports
how many notification deliveries succeeded.

## Socket.IO Events

| Direction | Event | Purpose |
| --- | --- | --- |
| Client → Server | `driver-login` | Associates a driver ID with its active socket |
| Server → Client | `login-success` | Confirms successful driver registration |
| Server → Client | `new-ride-notification` | Sends a targeted ride request |
| Server → Client | `remove-ride-notification` | Removes a ride request from the driver's view |
| Server → Client | `error` | Reports a driver registration failure |
| Client → Server | `disconnect` | Triggers Redis mapping cleanup |

## Getting Started

### Prerequisites

- Node.js 18 or later
- Redis running on `localhost:6379`
- The companion ride-matching backend for the demo's login and confirmation flow

### Installation

```bash
npm install
```

Start Redis, then start the WebSocket server:

```bash
node server.js
```

The server uses port `3001` by default.

```powershell
$env:PORT = "3002"
node server.js
```

### Run the Demo

1. Start Redis.
2. Start the companion backend on port `3000`.
3. Start this server.
4. Open `http://localhost:3001/public.html`.
5. Log in with valid backend credentials.
6. Receive ride requests through Socket.IO and confirm a booking.

The demo uses:

- `POST http://localhost:3000/api/v1/auth/login`
- `POST http://localhost:3000/api/v1/driver/confirm`

## Technical Highlights

- **Targeted delivery:** Redis resolves application-level driver IDs to active
  socket IDs before emitting events.
- **Delivery visibility:** API responses distinguish notified drivers from
  unavailable drivers.
- **Connection cleanup:** Disconnect events remove both Redis mappings for the
  disconnected socket.
- **Backend decoupling:** HTTP endpoints allow an existing ride-matching backend
  to trigger real-time notifications.
- **Simple integration:** Socket.IO events provide a clear contract for drivers
  and notification producers.

## Production Considerations

This repository is a functional prototype and should be hardened before public
deployment:

- Authenticate and authorize notification API requests.
- Restrict CORS and Socket.IO origins.
- Validate every HTTP request body and Socket.IO payload.
- Configure Redis host, port, credentials, and TLS.
- Add structured logging and health checks.
- Implement Redis reconnection and application-level error handling.
- Add automated unit and integration tests.
- Consider horizontal scaling with the Socket.IO Redis adapter.
