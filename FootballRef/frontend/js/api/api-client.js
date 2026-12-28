// Jedino mesto odakle se zove server. Greske su uvek ApiError, sa porukom
// koja moze da se prikaze korisniku; status 0 znaci da server nije dostupan.
// fields: { imePolja: poruka } kad server odbije pojedina polja forme.
export class ApiError extends Error {
  constructor(status, detail, fields = {}) {
    super(detail ?? Object.values(fields)[0] ?? DEFAULT_MESSAGES[status] ?? "Something went wrong. Try again.");
    this.status = status;
    this.fields = fields;
  }
}

// Razlika izmedju sata servera i ovog uredjaja, iz zaglavlja Date (tacno na sekundu).
// Manja od 2 sekunde se zanemaruje, da sat na mecu ne skakuce posle svakog zahteva.
let clockOffset = 0;

function syncClock(response) {
  const offset = Date.parse(response.headers.get("date")) - Date.now();
  if (Math.abs(offset - clockOffset) > 2000) clockOffset = offset;
}

export const serverNow = () => Date.now() + clockOffset;

const DEFAULT_MESSAGES = {
  0: "The server is not available. Try again later.",
  403: "You are not allowed to do this.",
  404: "Not found.",
  429: "Too many attempts. Try again in a minute.",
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

  syncClock(response);
  if (response.ok) return response.status === 204 ? null : response.json();

  // Vite vraca 5xx kad backend nije pokrenut
  if (response.status >= 500) throw new ApiError(0);

  // Prijava je istekla usred rada -> nazad na login (login i "ko sam ja" sami obradjuju 401)
  if (response.status === 401 && !path.startsWith("/auth/")) location.replace("/");

  const problem = await response.json().catch(() => null);
  const fields = Object.fromEntries(
    Object.entries(problem?.errors ?? {}).map(([name, messages]) => [name, messages[0]])
  );
  throw new ApiError(response.status, problem?.detail, fields);
}
