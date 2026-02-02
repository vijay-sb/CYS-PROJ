# SecureKeyRing

SecureKeyRing is a secure secret management system designed to help teams manage and share sensitive configuration data (like API keys and environment variables) securely.

## 🚀 Quick Start

### Prerequisites
- **Docker** (for the database)
- **Bun** (recommended) or **Node.js**

### 1. Start the Database
```bash
docker-compose up -d
```

### 2. Start the Backend
```bash
cd backend
bun install
cp .env.example .env
bun run prisma migrate dev
bun run index.ts
```

### 3. Start the Frontend
```bash
cd frontend
bun install
bun run dev
```

Visit `http://localhost:5173` (or the URL shown in your terminal) to access the application.

## 🛠️ Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS (via App.css/index.css patterns), Lucide Icons.
- **Backend:** Bun, Express, Prisma ORM, PostgreSQL.
- **Security:** AES encryption for secrets, JWT authentication, MFA (TOTP).

## 📚 Documentation

For detailed development instructions, setup guides, and environment variable configuration, please refer to the [Development Documentation](docs/DEVELOPMENT.md).

## License

[MIT](LICENSE)
