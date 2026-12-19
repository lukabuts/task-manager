export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function apiFetch<T>(
  path: string,
  options?: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    body?: unknown;
    formData?: FormData;
  }
): Promise<T> {
  const url = path.startsWith("/api/") ? path : `/api/proxy${path}`;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  let body: BodyInit | undefined;
  if (options?.formData) {
    body = options.formData;
  } else if (options?.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  const res = await fetch(url, {
    method: options?.method || "GET",
    headers,
    body,
    credentials: "same-origin",
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { message: text || "Request failed" };
  }

  if (!res.ok) {
    const firstFieldError =
      json.errors && typeof json.errors === "object"
        ? Object.values(json.errors as Record<string, string[]>)[0]?.[0]
        : undefined;
    throw new ApiError(
      firstFieldError || (json.message as string) || "Request failed",
      res.status,
      json.errors as Record<string, string[]> | undefined
    );
  }

  return json as T;
}
