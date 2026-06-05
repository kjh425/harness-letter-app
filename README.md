# Time Letter

Time Letter는 사용자가 미래의 나에게 편지를 쓰고, 정해둔 시간이 되기 전까지는 편지 내용을 절대 볼 수 없게 만드는 모바일 앱입니다.

핵심 규칙은 하나입니다.

```text
unlock_at 시간이 되기 전에는 편지 본문을 사용자에게 내려주지 않는다.
```

이 규칙은 모바일 화면에서만 숨기는 것이 아니라, 백엔드 API 응답에서 직접 강제합니다. 잠긴 편지는 제목과 열람 가능 시간만 조회할 수 있고, 본문은 `body: null`로 내려갑니다.

## 현재 구현된 기능

- 회원가입
- 로그인
- JWT 기반 인증
- 미래 편지 작성
- 날짜/시간 선택 UI
- 저장된 편지 목록 조회
- 편지 상세 조회
- 잠긴 편지 본문 숨김
- 열람 시간이 지난 편지 본문 표시
- PostgreSQL 연동
- 로컬 개발용 Docker Compose
- 백엔드 테스트
- 모바일 TypeScript/lint 검증
- AI 개발 하네스 규칙 문서화

## 아직 구현되지 않은 기능

- AWS 운영 배포
- Alembic 기반 DB 마이그레이션
- 푸시 알림 발송
- App Store / Play Store 배포 빌드
- 비밀번호 재설정
- 이메일/전화번호 인증
- 편지 본문 애플리케이션 레벨 암호화
- 운영용 모니터링/로그/백업

## 기술 스택

### 모바일 앱

| 항목 | 사용 기술 |
| --- | --- |
| 프레임워크 | Expo React Native |
| Expo SDK | `54.0.35` |
| React Native | `0.81.5` |
| React | `19.1.0` |
| 언어 | TypeScript |
| 날짜/시간 선택 | `@react-native-community/datetimepicker` |
| 개발 테스트 | Expo Go |

Expo Go 호환 문제 때문에 현재는 SDK 54 기준으로 맞춰져 있습니다.

### 백엔드

| 항목 | 사용 기술 |
| --- | --- |
| 언어 | Python `3.12` |
| 웹 프레임워크 | FastAPI |
| ORM | SQLAlchemy 2 |
| DB 드라이버 | `psycopg` |
| 인증 토큰 | JWT, `python-jose` |
| 비밀번호 해싱 | `passlib[bcrypt]`, `bcrypt<5` |
| 테스트 | pytest |
| 린트 | ruff |

### 데이터베이스

| 환경 | DB |
| --- | --- |
| 로컬 개발 | PostgreSQL 16, Docker Compose |
| 운영 목표 | AWS RDS for PostgreSQL |

## 프로젝트 구조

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

## 환경 변수

루트의 `.env.example`을 기준으로 `.env`를 만들면 됩니다.

```bash
cp .env.example .env
```

현재 필요한 값:

```text
DATABASE_URL=postgresql+psycopg://timeletter:timeletter@localhost:5432/timeletter
JWT_SECRET=change-this-in-local-only
ACCESS_TOKEN_EXPIRE_MINUTES=60
EXPO_PUBLIC_API_BASE_URL=http://localhost:8000
```

운영 환경에서는 실제 비밀값을 절대 Git에 커밋하면 안 됩니다.

## 로컬 실행 방법

### 1. PostgreSQL 실행

프로젝트 루트에서 실행합니다.

```bash
docker compose up -d postgres
```

로컬 DB 정보:

| 항목 | 값 |
| --- | --- |
| DB | `timeletter` |
| User | `timeletter` |
| Password | `timeletter` |
| Port | `5432` |

### 2. 백엔드 실행

```bash
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -e ".[dev]"
.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
```

헬스 체크:

```bash
curl http://localhost:8000/health
```

정상 응답:

```json
{"status":"ok"}
```

### 3. 모바일 앱 실행

```bash
cd mobile
npm install
EXPO_PUBLIC_API_BASE_URL=http://localhost:8000 npm run start
```

WSL, NAT, 방화벽 때문에 휴대폰에서 로컬 백엔드에 접근이 안 될 수 있습니다. 그럴 때는 백엔드를 임시 터널로 열고 Expo도 터널 모드로 실행합니다.

```bash
npx localtunnel --port 8000
EXPO_PUBLIC_API_BASE_URL=https://your-temporary-url.loca.lt npm run start -- --tunnel
```

## 검증 명령

### 백엔드

```bash
cd backend
.venv/bin/python -m pytest tests
.venv/bin/ruff check app tests
```

### 모바일

```bash
cd mobile
npm run typecheck
npm run lint
```

현재 확인된 상태:

- 백엔드 테스트 통과
- 백엔드 ruff 통과
- 모바일 TypeScript 검사 통과
- 모바일 lint 통과
- 로컬 백엔드 health check 통과
- 잠긴 편지 생성/조회 시 `body: null` 응답 확인

## API 요약

### Health

```text
GET /health
```

응답:

```json
{"status":"ok"}
```

### 회원가입

```text
POST /auth/register
```

요청:

```json
{
  "username": "user1",
  "password": "password123",
  "name": "홍길동",
  "phone": "01000000000",
  "email": "user@example.com"
}
```

### 로그인

```text
POST /auth/login
```

요청:

```json
{
  "username": "user1",
  "password": "password123"
}
```

응답:

```json
{
  "access_token": "...",
  "token_type": "bearer"
}
```

### 내 정보 조회

```text
GET /me
Authorization: Bearer <token>
```

### 편지 생성

```text
POST /letters
Authorization: Bearer <token>
```

요청:

```json
{
  "title": "미래의 나에게",
  "body": "오늘을 잊지 말자.",
  "unlock_at": "2026-12-31T00:00:00Z"
}
```

주의할 점:

- `unlock_at`은 현재 시간보다 미래여야 합니다.
- 생성 직후 아직 잠긴 상태라면 응답의 `body`는 `null`입니다.

### 편지 목록 조회

```text
GET /letters
Authorization: Bearer <token>
```

응답 예시:

```json
[
  {
    "id": "letter-id",
    "title": "미래의 나에게",
    "unlock_at": "2026-12-31T00:00:00Z",
    "created_at": "2026-06-05T00:00:00Z",
    "is_unlocked": false
  }
]
```

목록 API는 편지 본문을 내려주지 않습니다.

### 편지 상세 조회

```text
GET /letters/{letter_id}
Authorization: Bearer <token>
```

잠긴 편지 응답:

```json
{
  "id": "letter-id",
  "title": "미래의 나에게",
  "unlock_at": "2026-12-31T00:00:00Z",
  "created_at": "2026-06-05T00:00:00Z",
  "is_unlocked": false,
  "body": null
}
```

열린 편지 응답:

```json
{
  "id": "letter-id",
  "title": "미래의 나에게",
  "unlock_at": "2026-01-01T00:00:00Z",
  "created_at": "2026-06-05T00:00:00Z",
  "is_unlocked": true,
  "body": "오늘을 잊지 말자."
}
```

## DB 테이블 구조

현재 MVP는 SQLAlchemy 모델 기준으로 앱 시작 시 테이블을 자동 생성합니다. 운영 환경에서는 Alembic 마이그레이션으로 전환해야 합니다.

### users

사용자 계정 정보를 저장합니다.

| 컬럼 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `id` | `varchar(36)` | 예 | UUID 문자열, PK |
| `username` | `varchar(64)` | 예 | 로그인 아이디, unique |
| `password_hash` | `varchar(255)` | 예 | 해싱된 비밀번호 |
| `name` | `varchar(120)` | 예 | 사용자 이름 |
| `phone` | `varchar(40)` | 예 | 전화번호 |
| `email` | `varchar(255)` | 예 | 이메일, unique |
| `created_at` | `timestamptz` | 예 | 생성 시각 |

인덱스:

- `id` primary key
- `username` unique index
- `email` unique index

### letters

미래 편지를 저장합니다.

| 컬럼 | 타입 | 필수 | 설명 |
| --- | --- | --- | --- |
| `id` | `varchar(36)` | 예 | UUID 문자열, PK |
| `owner_id` | `varchar(36)` | 예 | `users.id` FK |
| `title` | `varchar(160)` | 예 | 편지 제목 |
| `body` | `text` | 예 | 편지 본문 |
| `unlock_at` | `timestamptz` | 예 | 열람 가능 시각 |
| `created_at` | `timestamptz` | 예 | 생성 시각 |

인덱스:

- `id` primary key
- `owner_id` index
- `unlock_at` index

관계:

- 사용자 1명은 여러 편지를 가질 수 있습니다.
- `letters.owner_id`는 `users.id`를 참조합니다.

## DB DDL 참고

현재 모델을 PostgreSQL DDL로 표현하면 아래와 같습니다.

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

## 보안 규칙

- 편지 잠금 규칙은 반드시 백엔드에서 강제합니다.
- 모바일 UI만 믿고 본문을 숨기면 안 됩니다.
- 잠긴 편지 응답은 반드시 `body: null`이어야 합니다.
- 사용자는 자신의 편지만 조회할 수 있어야 합니다.
- 비밀번호 원문은 저장하지 않습니다.
- 운영 비밀값은 Git에 커밋하지 않습니다.
- 운영 환경은 HTTPS를 사용해야 합니다.
- 운영 DB는 백업, 접근 제어, 마이그레이션 체계를 갖춰야 합니다.

## AWS 배포 방향

아직 배포는 구현하지 않았지만, 목표 구조는 아래와 같습니다.

| 영역 | 후보 |
| --- | --- |
| 백엔드 | AWS App Runner, ECS Fargate, Lambda Container |
| DB | Amazon RDS for PostgreSQL |
| 비밀값 | AWS Secrets Manager 또는 SSM Parameter Store |
| 모바일 빌드 | EAS Build |
| Android 배포 | Google Play Store |
| iOS 배포 | Apple App Store |
| 알림 | Expo Push Service 우선 검토 |

## AI 하네스 엔지니어링 규칙

이 프로젝트는 AI로 개발하되, AI가 임의로 위험한 작업을 하지 않도록 하네스를 둡니다. 기본 규칙은 `AGENTS.md`에 있습니다.

주요 원칙:

- 관련 파일을 먼저 읽고 수정합니다.
- 작은 기능 단위로 구현합니다.
- 변경 후 테스트와 린트를 실행합니다.
- 잠긴 편지 본문 보호 규칙을 최우선으로 둡니다.
- 운영 배포, 운영 DB 마이그레이션, 삭제성 명령은 명시적 승인 없이 하지 않습니다.

