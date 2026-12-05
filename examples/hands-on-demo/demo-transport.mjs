export function consoleText(value) {
  return String(value).replace(/[\p{Cc}\u2028\u2029]/gu, (character) =>
    "\\u" + character.charCodeAt(0).toString(16).padStart(4, "0")
  );
}

export function createGatewayClient(value, token) {
  let baseUrl;
  try {
    baseUrl = new URL(value || "http://127.0.0.1:8787");
  } catch {
    throw new Error("PALO_GATEWAY_URL is invalid");
  }
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(baseUrl.hostname);
  if ((baseUrl.protocol !== "https:" && !(baseUrl.protocol === "http:" && loopback))
      || baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash) {
    throw new Error("PALO_GATEWAY_URL must be an HTTPS URL or a loopback HTTP URL without credentials, query, or fragment");
  }
  const url = baseUrl.href.endsWith("/") ? baseUrl.href.slice(0, -1) : baseUrl.href;

  async function gateway(pathname, { method = "GET", body } = {}) {
    const response = await fetch(url + pathname, {
      method,
      redirect: "error",
      headers: {
        authorization: "Bearer " + token,
        ...(body ? { "content-type": "application/json" } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = consoleText(payload.message || payload.error || "unknown error");
      throw new Error(`${method} ${pathname} returned HTTP ${response.status}: ${detail}`);
    }
    return payload;
  }

  return { url, gateway };
}
