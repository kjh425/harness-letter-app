# Product Notes

## Concept

Users can write a private letter to their future self when they are having a difficult time. The user chooses an unlock date and time. Until then, the app must not show the letter body. When the unlock time arrives, the user receives a phone notification and can open the letter.

## Initial MVP

- Account registration with username, password, name, phone number, and email.
- Login with username and password.
- Create a letter with title, body, and unlock time.
- List letters without exposing locked content.
- Read letter content only after unlock time.
- Show locked state and remaining time in the mobile app.
- Send unlock notification after the selected time.

## Non-Negotiable Privacy Rules

- Letter content must be protected on the server side.
- The mobile app must not receive locked letter content.
- Users can only access their own letters.
- Passwords must be hashed.
- Secrets must be stored outside source code.

## Later Decisions

- Whether to encrypt letter content at rest with app-level encryption.
- Whether phone number is required or optional.
- Whether notification delivery uses Expo Push Notifications first or native APNs/FCM directly.
- AWS architecture: ECS/Fargate, App Runner, or Lambda container.

