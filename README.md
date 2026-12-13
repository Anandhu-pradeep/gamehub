# GameHub – Personal Browser Gaming Platform

Hosted at `gamehub.anandhupradeep.com`.

A lightweight, premium browser gaming launcher built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, Socket.IO, and PostgreSQL.

## Features

- **Visitor Welcome Flow**: Prompts for a visitor display name on every visit/refresh, saves it in `localStorage`, and shows previous names only as placeholder text on return visits.
- **Launcher Dashboard**: Cinematic hero spotlight, Recently Played strip (up to 10 deduplicated games in `localStorage`), instant search (title, author, category, description, tags), category filtering, and a responsive 4/3/2-column game grid.
- **PostgreSQL Game Catalogue**: Persistent catalogue auto-initialized and seeded from `src/data/games.ts` on first run.
- **Play With Friends (Socket.IO)**: Private 6-digit rooms (up to 6 players), host promotion on disconnect, inactivity auto-expiration, and live multiplayer game sync (`Grid Duel: Overdrive` and `Pulse Reflex Arena`).
- **Protected Game Publishing Studio**: Subtle controller-plus icon in the header, server-verified admin password (`STUDIO_ADMIN_PASSWORD`) with rate limiting, HTTPS external game validation, and live add/edit/delete without redeployment.

## Local Development

1. Copy `.env.example` to `.env.local` and configure `DATABASE_URL` and `STUDIO_ADMIN_PASSWORD`:
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies and start the Next.js + Socket.IO server:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:3000`.

## Deployment on Oracle Cloud Ubuntu VM (Docker + Nginx)

1. Ensure Docker Engine, Docker Compose, and firewall rules (ports `80` and `443` in Oracle Cloud Security List + `ufw`) are open.
2. Clone the repository to the VM and create a `.env` file:
   ```env
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=strong-postgres-password
   POSTGRES_DB=gamehub
   STUDIO_ADMIN_PASSWORD=strong-studio-admin-password
   STUDIO_SESSION_SECRET=long-random-64-char-hex-secret
   NEXT_PUBLIC_SITE_URL=https://gamehub.anandhupradeep.com
   ```
3. Build and start the stack:
   ```bash
   docker compose up -d --build
   ```
4. Verify container health:
   ```bash
   docker compose ps
   curl http://localhost/api/health
   ```
5. Enable HTTPS with Certbot on the host (or mount `/etc/letsencrypt` into `nginx/nginx.conf` for TLS termination).
