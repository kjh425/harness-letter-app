# Time Letter

Time Letter is a mobile app for writing private letters to your future self.

The core rule is simple: a letter can be written now, but its body must stay locked until the selected unlock time. Before that time, the app may show the title and unlock date, but the backend must never return the letter body.

## What This App Does

- Create an account with minimal personal information.
- Log in with username and password.
- Write a future letter with a title, body, date, and time.
- View a list of saved letters.
- Open a letter detail screen.
- Hide locked letter bodies until `unlock_at`.
- Show unlocked letter bodies after `unlock_at`.

## Current MVP Status

Implemented:

- Expo React Native mobile app
- FastAPI backend
- PostgreSQL database
- Username/password authentication
- JWT access token login
- Letter creation
- Letter list
- Letter detail
- Server-side locked letter protection
- Local Docker Compose PostgreSQL
- Backend tests for locked/unlocked letter serialization
- Basic AI development harness rules in `AGENTS.md`

Not implemented yet:

- Production AWS deployment
- Database migrations with Alembic
- Push notification delivery
- App Store / Play Store production builds
- Password reset
- Email or phone verification
- App-level encryption for letter body

## Tech Stack

### Mobile

- Expo SDK: `54.0.35`
- React Native: `0.81.5`
- React: `19.1.0`
- TypeScript
- Expo Go compatible development flow
- Date/time picker: `@react-native-community/datetimepicker`

### Backend

- Python: `3.12`
- FastAPI
- SQLAlchemy 2
- PostgreSQL driver: `psycopg`
- JWT: `python-jose`
- Password hashing: `passlib[bcrypt]` with `bcrypt<5`
- Test runner: `pytest`
- Linter: `ruff`

### Database

- PostgreSQL 16 for local development
- AWS PostgreSQL target for production, likely Amazon RDS

## Project Structure

```text
time-letter/
├── AGENTS.md
├── README.md
├── docker-compose.yml
├── docs/
│   └── product.md
├── backend/
│   ├── app/
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── letters.py
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── security.py
│   ├── tests/
│   │   └── test_letters.py
│   └── pyproject.toml
└── mobile/
    ├── App.tsx
    ├── app.json
    ├── package.json
    ├── package-lock.json
    ├── tsconfig.json
    └── src/
        └── api/
            └── client.ts
```

## Environment Variables

Copy `.env.example` when setting up local secrets.

```bash
cp .env.example .env
```

Variables:

```text
DATABASE_URL=postgresql+psycopg://timeletter:timeletter@localhost:5432/timeletter
JWT_SECRET=change-this-in-local-only
ACCESS_TOKEN_EXPIRE_MINUTES=60
EXPO_PUBLIC_API_BASE_URL=http://localhost:8000
```

For real deployment, never commit production values.

## Local Development

### 1. Start PostgreSQL

From the repository root:

```bash
docker compose up -d postgres
```

This starts a local PostgreSQL 16 database:

- Database: `timeletter`
- User: `timeletter`
- Password: `timeletter`
- Port: `5432`

### 2. Start Backend

```bash
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -e ".[dev]"
.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Health check:

```bash
curl http://localhost:8000/health
```

Expected response:

```json
{"status":"ok"}
```

### 3. Start Mobile

```bash
cd mobile
npm install
EXPO_PUBLIC_API_BASE_URL=http://localhost:8000 npm run start
```

For testing on a phone when WSL or NAT networking blocks local access, expose the backend with a temporary tunnel and pass that URL:

```bash
npx localtunnel --port 8000
EXPO_PUBLIC_API_BASE_URL=https://your-temporary-url.loca.lt npm run start -- --tunnel
```

## Verification

Backend:

```bash
cd backend
.venv/bin/python -m pytest tests
.venv/bin/ruff check app tests
```

Mobile:

```bash
cd mobile
npm run typecheck
npm run lint
```

Current verified state:

- Backend tests pass.
- Backend lint passes.
- Mobile TypeScript check passes.
- Mobile lint passes.
- Local backend health check passes.
- Letter creation returns `body: null` while locked.

## API Summary

### Health

```text
GET /health
```

Returns:

```json
{"status":"ok"}
```

### Register

```text
POST /auth/register
```

Body:

```json
{
  "username": "user1",
  "password": "password123",
  "name": "User Name",
  "phone": "01000000000",
  "email": "user@example.com"
}
```

### Login

```text
POST /auth/login
```

Returns a JWT access token:

```json
{
  "access_token": "...",
  "token_type": "bearer"
}
```

### Current User

```text
GET /me
Authorization: Bearer <token>
```

### Create Letter

```text
POST /letters
Authorization: Bearer <token>
```

Body:

```json
{
  "title": "To future me",
  "body": "You made it this far.",
  "unlock_at": "2026-12-31T00:00:00Z"
}
```

If the letter is still locked, the response includes `body: null`.

### List Letters

```text
GET /letters
Authorization: Bearer <token>
```

Returns letter metadata only:

```json
[
  {
    "id": "letter-id",
    "title": "To future me",
    "unlock_at": "2026-12-31T00:00:00Z",
    "created_at": "2026-06-05T00:00:00Z",
    "is_unlocked": false
  }
]
```

### Get Letter

```text
GET /letters/{letter_id}
Authorization: Bearer <token>
```

Locked response:

```json
{
  "id": "letter-id",
  "title": "To future me",
  "unlock_at": "2026-12-31T00:00:00Z",
  "created_at": "2026-06-05T00:00:00Z",
  "is_unlocked": false,
  "body": null
}
```

Unlocked response:

```json
{
  "id": "letter-id",
  "title": "To future me",
  "unlock_at": "2026-01-01T00:00:00Z",
  "created_at": "2026-06-05T00:00:00Z",
  "is_unlocked": true,
  "body": "You made it this far."
}
```

## Database Tables

The current MVP uses SQLAlchemy models and creates tables automatically at startup. Production should replace this with Alembic migrations.

### users

Stores account data.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | `varchar(36)` | yes | UUID string primary key |
| `username` | `varchar(64)` | yes | Unique login username |
| `password_hash` | `varchar(255)` | yes | Hashed password only |
| `name` | `varchar(120)` | yes | Display/user name |
| `phone` | `varchar(40)` | yes | Minimal phone field |
| `email` | `varchar(255)` | yes | Unique email |
| `created_at` | `timestamp with time zone` | yes | Server default |

Indexes:

- Primary key on `id`
- Unique index on `username`
- Unique index on `email`

### letters

Stores future letters.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | `varchar(36)` | yes | UUID string primary key |
| `owner_id` | `varchar(36)` | yes | Foreign key to `users.id` |
| `title` | `varchar(160)` | yes | Letter title |
| `body` | `text` | yes | Full letter body |
| `unlock_at` | `timestamp with time zone` | yes | Time when body may be shown |
| `created_at` | `timestamp with time zone` | yes | Server default |

Indexes:

- Primary key on `id`
- Index on `owner_id`
- Index on `unlock_at`

Relationship:

- `letters.owner_id` references `users.id`
- A user can have many letters.

## Database DDL Reference

This is the equivalent PostgreSQL table shape for the current MVP:

```sql
CREATE TABLE users (
  id varchar(36) PRIMARY KEY,
  username varchar(64) NOT NULL UNIQUE,
  password_hash varchar(255) NOT NULL,
  name varchar(120) NOT NULL,
  phone varchar(40) NOT NULL,
  email varchar(255) NOT NULL UNIQUE,
  created_at timestamptz DEFAULT now() NOT NULL
);

CREATE TABLE letters (
  id varchar(36) PRIMARY KEY,
  owner_id varchar(36) NOT NULL REFERENCES users(id),
  title varchar(160) NOT NULL,
  body text NOT NULL,
  unlock_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX ix_letters_owner_id ON letters(owner_id);
CREATE INDEX ix_letters_unlock_at ON letters(unlock_at);
```

## Security Rules

- The backend must enforce the locked letter rule.
- The mobile app must never be trusted to hide letter content by itself.
- Locked letter API responses must return `body: null`.
- Users may only access their own letters.
- Passwords must be hashed.
- Real secrets must not be committed.
- Production should use HTTPS only.
- Production should use proper migrations, backups, and database access controls.

## AWS Deployment Direction

Planned production direction:

- Backend: AWS App Runner, ECS Fargate, or Lambda container
- Database: Amazon RDS for PostgreSQL
- Secrets: AWS Secrets Manager or SSM Parameter Store
- Mobile builds: EAS Build for Android and iOS
- Push notifications: Expo push service first, then direct FCM/APNs if needed

## AI Harness Notes

This project is being built with an AI-assisted development workflow. `AGENTS.md` defines the local rules for safe work:

- Read relevant files before editing.
- Keep changes small.
- Run tests and lint checks after changes.
- Protect locked letter content on the backend.
- Do not deploy, migrate production data, or run destructive commands without explicit approval.

