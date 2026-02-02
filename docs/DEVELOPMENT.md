# Development Documentation

This document provides detailed instructions for setting up the KeyFortress development environment.

## Prerequisites

- **Node.js** (v18+ recommended) or **Bun** (v1.0+)
- **Docker** and **Docker Compose** (for the database)
- **Git**

## Project Structure

```
KeyFortress/
├── backend/            # Express.js API server (Bun runtime)
├── frontend/           # React + Vite frontend
├── docker-compose.yml  # PostgreSQL database configuration
└── docs/               # Documentation
```

## Setup Guide

### 1. Database Setup

Start the PostgreSQL database using Docker Compose:

```bash
# From the root directory
docker-compose up -d
```

This will start a Postgres instance on port `5432` with the default credentials:
- **User:** `admin`
- **Password:** `password123`
- **Database:** `keyfortress`

### 2. Backend Setup

The backend handles API requests, authentication, and database interactions.

1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```

2.  Install dependencies:
    ```bash
    bun install
    # OR if using npm
    npm install
    ```

3.  Configure Environment Variables:
    Copy the example environment file:
    ```bash
    cp .env.example .env
    ```
    *Note: The default values in `.env.example` are configured to work with the Docker database setup.*

4.  Run Database Migrations:
    Initialize the database schema using Prisma:
    ```bash
    bun run prisma migrate dev
    # OR
    npx prisma migrate dev
    ```

5.  Start the Development Server:
    ```bash
    bun run index.ts
    # OR
    npm run dev
    ```
    The server will start on `http://localhost:3000`.

### 3. Frontend Setup

The frontend is a React application built with Vite.

1.  Navigate to the frontend directory:
    ```bash
    cd frontend
    ```

2.  Install dependencies:
    ```bash
    bun install
    # OR
    npm install
    ```

3.  Start the Development Server:
    ```bash
    bun run dev
    # OR
    npm run dev
    ```
    The application will typically start on `http://localhost:5173`.

## Environment Variables Reference

### Backend (`backend/.env`)

| Variable | Description | Default / Example |
|----------|-------------|-------------------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://admin:password123@localhost:5432/keyfortress?schema=public` |
| `PORT` | API Server port | `3000` |
| `JWT_SECRET` | Secret key for signing JWTs | `change-me` |
| `ENCRYPTION_KEY` | 32-char key for secret encryption | `12345678901234567890123456789012` |
| `SMTP_HOST` | SMTP server host | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP server port | `587` |
| `SMTP_USER` | SMTP username | `user@example.com` |
| `SMTP_PASS` | SMTP password | `password` |
| `SMTP_FROM` | Sender address | `"KeyFortress" <noreply@keyfortress.com>` |

### Frontend

Currently, the frontend expects the backend to be running at `http://localhost:3000`.

## Troubleshooting

-   **Database Connection Failed:** Ensure Docker is running and the container is up (`docker ps`). Check if port 5432 is available.
-   **Prisma Errors:** Try generating the client manually: `bun run prisma generate`.
