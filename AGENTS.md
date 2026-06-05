# Codex Harness Rules

This project is an AI-assisted product build. Follow these rules for every change.

## Scope
- Product: mobile time-locked letter app.
- Mobile: Expo React Native for Android and iOS.
- Backend: Python FastAPI.
- Database: PostgreSQL, later hosted on AWS.
- Deployment: app stores for mobile, AWS for backend and database.

## Safety Rules
- Do not expose locked letter content before `unlock_at`.
- Enforce letter locking on the backend, not only in the mobile UI.
- Do not log passwords, JWTs, letter content, phone numbers, or emails.
- Do not add destructive data operations without explicit user approval.
- Do not run production deploy, database migration against production, or app store submission without explicit user approval.
- Keep personal data minimal. Do not add extra profile fields unless requested.

## Development Loop
- Read the relevant files before editing.
- Keep changes small and tied to a concrete feature.
- Prefer tests for backend behavior that affects auth, privacy, or locked letters.
- After backend changes, run `pytest` when dependencies are available.
- After mobile changes, run `npm run lint` and `npm run typecheck` when dependencies are available.
- Before any release, production build must pass.

## Verification Gates
- Backend auth and letter access must have tests.
- Locked letter retrieval must return metadata only and never include content.
- Unlocked letter retrieval may include content only for the owning user.
- Cross-user access must return not found or forbidden.
- Build and config files must not contain real secrets.

