// Jedino mesto odakle se zove server. Greske su uvek ApiError, sa porukom
// koja moze da se prikaze korisniku; status 0 znaci da server nije dostupan.
export class ApiError extends Error {
  constructor(status, detail) {
    super(detail ?? DEFAULT_MESSAGES[status] ?? "Something went wrong. Try again.");
    this.status = status;
  }
}

const DEFAULT_MESSAGES = {
  0: "The server is not available. Try again later.",
  403: "You are not allowed to do this.",
  404: "Not found.",
};

export async function apiFetch(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0);
  }

  if (response.ok) return response.status === 204 ? null : response.json();

  // Vite vraca 5xx kad backend nije pokrenut
  if (response.status >= 500) throw new ApiError(0);

  // Prijava je istekla usred rada -> nazad na login (login i "ko sam ja" sami obradjuju 401)
  if (response.status === 401 && !path.startsWith("/auth/")) location.replace("/");

  const problem = await response.json().catch(() => null);
  throw new ApiError(response.status, problem?.detail);
}
