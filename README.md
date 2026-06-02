# OrchestratorX - Containerized React & .NET Web API Stack

A modern containerized application stack featuring a Vite-powered **React frontend** and an **ASP.NET Core Web API backend**, orchestrated together locally and in production via **Docker Compose**. 

The frontend implements a stunning, glassmorphic DevOps Dashboard to monitor stack metrics, logs, and simulated service cluster states.

---

## Technical Stack & Architecture

- **Frontend**: React 19, TypeScript, Vite, CSS (custom Glassmorphic Theme)
- **Backend**: ASP.NET Core 10.0 Web API
- **Reverse Proxy**: Nginx (serving static frontend assets and routing API requests)
- **Containerization**: Multi-Stage Dockerfiles (Node.js/Nginx & .NET SDK/Runtime)
- **Orchestration**: Docker Compose (bridged application network)

```
                       [ Docker Compose Stack ]
                                  │
  Client (Browser) ──> Nginx Web Server (Port 8080)
                             │
            ┌────────────────┴────────────────┐
     (Static Assets)                   (API Proxy Pass)
            ▼                                 ▼
   [frontend-react]                  [backend-dotnet]
(Node.js Build / Nginx)           (.NET 10.0 Kestrel API)
                                              │
                                       (In-Memory DB)
```

---

## Getting Started

### Prerequisites

Ensure you have the following installed:
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (for containerized setup)
- [.NET 10 SDK](https://dotnet.microsoft.com/download) (for host run)
- [Node.js v20+](https://nodejs.org/) (for host run)

---

## Deployment & Running Guides

### Option A: Running with Docker Compose (Production Environment)

To build and spin up the complete containerized microservices stack:

1. Launch the cluster:
   ```bash
   docker compose up --build -d
   ```
2. View the container logs:
   ```bash
   docker compose logs -f
   ```
3. Access the dashboard: Open [http://localhost:8080](http://localhost:8080) in your web browser.
4. Stop the cluster:
   ```bash
   docker compose down
   ```

### Option B: Running Locally (Host Development Environment)

If you are developing locally without Docker:

1. **Start the Backend Web API**:
   ```bash
   cd backend
   dotnet run
   ```
   *The API will start listening on `http://localhost:5094`.*

2. **Start the Frontend Client**:
   ```bash
   cd frontend
   npm run dev
   ```
   *The client will launch on [http://localhost:8080](http://localhost:8080) and automatically proxy `/api` calls to the local .NET port.*

---

## Project Structure

```
├── backend/
│   ├── Properties/
│   │   └── launchSettings.json  # Profiles/ports configuration
│   ├── Program.cs               # API Routing, status & task endpoints
│   └── Dockerfile               # Multi-stage SDK to Runtime build
├── frontend/
│   ├── src/
│   │   ├── App.tsx              # React dashboard layout & fetch logic
│   │   ├── App.css              # Main component layout styles
│   │   └── index.css            # Base HSL colors & glassmorphic system
│   ├── nginx.conf               # Web server & API routing configuration
│   ├── vite.config.ts           # Local Dev server and Proxy settings
│   └── Dockerfile               # React build & Nginx hosting
└── docker-compose.yml           # Microservice orchestration descriptor

```
<img width="1902" height="854" alt="image" src="https://github.com/user-attachments/assets/5595550d-da4f-42f7-8c5a-e0a3206f0b7a" />
<img width="1118" height="504" alt="image" src="https://github.com/user-attachments/assets/59b02cd8-195f-4d24-b317-cf4804adef23" />


