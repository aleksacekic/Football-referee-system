// Jedino mesto odakle se zove server. Greske su uvek ApiError;
// status 0 znaci da server nije dostupan.
export class ApiError extends Error {
  constructor(status) {
    super(`API error ${status}`);
    this.status = status;
  }
}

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

  // Vite vraca 5xx kad backend nije pokrenut
  if (!response.ok) throw new ApiError(response.status >= 500 ? 0 : response.status);
  return response.status === 204 ? null : response.json();
}
