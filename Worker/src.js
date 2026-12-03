
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json; charset=utf-8"
    }
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

// Persönliche Zugangskontrolle

const validTokens = [
  env.RECIPIENT_1_TOKEN,
  env.RECIPIENT_2_TOKEN
].filter(token =>
  typeof token === "string" && token.length > 0
);

const accessToken = url.searchParams.get("token");

const savedToken = (request.headers.get("Cookie") || "")
  .split(";")
  .map(cookie => cookie.trim())
  .find(cookie => cookie.startsWith("wishlist_access="))
  ?.slice("wishlist_access=".length);

const securityHeaders = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow"
};

// Persönlichen Zugangslink prüfen

if (url.searchParams.has("token")) {
  if (!validTokens.includes(accessToken)) {
    return new Response("Ungültiger Zugangslink.", {
      status: 403,
      headers: securityHeaders
    });
  }

  url.searchParams.delete("token");

  return new Response(null, {
    status: 303,
    headers: {
      ...securityHeaders,
      "Location": url.toString(),
      "Set-Cookie":
        "wishlist_access=" +
        encodeURIComponent(accessToken) +
        "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000"
    }
  });
}

// Zugang bei weiteren Seitenaufrufen prüfen

if (!savedToken || !validTokens.some(
  token => encodeURIComponent(token) === savedToken
)) {
  return new Response(
    "Diese Weihnachtswunschliste ist privat. Bitte verwende deinen persönlichen Zugangslink.",
    {
      status: 403,
      headers: {
        ...securityHeaders,
        "Content-Type": "text/plain; charset=utf-8"
      }
    }
  );
}

// Reservierungen weiterhin pausieren

if (url.pathname === "/reservations") {
  return new Response(
    JSON.stringify({ error: "Reservierungen pausiert." }),
    {
      status: 503,
      headers: {
        ...securityHeaders,
        "Content-Type": "application/json; charset=utf-8"
      }
    }
  );
}

// Geschützte Website ausliefern

const assetResponse = await env.ASSETS.fetch(request);
const assetHeaders = new Headers(assetResponse.headers);

for (const [key, value] of Object.entries(securityHeaders)) {
  assetHeaders.set(key, value);
}

return new Response(assetResponse.body, {
  status: assetResponse.status,
  headers: assetHeaders
});

    if (url.pathname === "/reservations") {
      if (request.method === "OPTIONS") {
        return new Response(null, { headers: cors });
      }

      if (request.method === "GET") {
        const { results } = await env.DB
          .prepare("SELECT product_id, name FROM reservations")
          .all();

        return json(
          Object.fromEntries(
            results.map(r => [r.product_id, { name: r.name }])
          )
        );
      }

      if (request.method === "POST") {
        let body;

        try {
          body = await request.json();
        } catch {
          return json({ error: "Ungültige Anfrage." }, 400);
        }

        const allowed = new Set([
          "bademantel",
          "weltkarte",
          "schaeler",
          "handtuecher",
          "muetze",
          "ps5-headset",
          "pfannen",
          "schneidebrett",
          "daempfeinsatz",
          "raumluftfilter",
          "pokerkarten",
          "buecher",
          "bettwaesche",
          "sonos-speaker",
          "sonos-soundbar",
          "delonghi-siebtraeger"
        ]);

        const productId = String(body.productId || "");
        const name = String(body.name || "").trim().slice(0, 40);
        const note = String(body.note || "").trim().slice(0, 120);

        if (!allowed.has(productId) || !name) {
          return json({
            error: "Bitte einen gültigen Wunsch und Namen angeben."
          }, 400);
        }

        try {
          await env.DB
            .prepare(
              "INSERT INTO reservations (product_id, name, note) VALUES (?, ?, ?)"
            )
            .bind(productId, name, note)
            .run();

          return json({ ok: true }, 201);
        } catch {
          return json({
            error: "Dieser Wunsch wurde gerade bereits reserviert."
          }, 409);
        }
      }

      return json({ error: "Methode nicht erlaubt." }, 405);
    }

    return env.ASSETS.fetch(request);
  }
};
