const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

type RegisterPayload = {
  username: string;
  password: string;
  name: string;
  phone: string;
  email: string;
};

type LoginPayload = {
  username: string;
  password: string;
};

type TokenResponse = {
  access_token: string;
  token_type: string;
};

type CreateLetterPayload = {
  title: string;
  body: string;
  unlock_at: string;
};

export type LetterListItem = {
  id: string;
  title: string;
  unlock_at: string;
  created_at: string;
  is_unlocked: boolean;
};

export type LetterDetail = LetterListItem & {
  body: string | null;
};

async function request<T>(path: string, options: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export function register(payload: RegisterPayload) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function login(payload: LoginPayload) {
  return request<TokenResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function createLetter(token: string, payload: CreateLetterPayload) {
  return request("/letters", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
}

export function listLetters(token: string) {
  return request<LetterListItem[]>("/letters", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

export function getLetter(token: string, letterId: string) {
  return request<LetterDetail>(`/letters/${letterId}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}
