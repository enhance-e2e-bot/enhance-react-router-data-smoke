const BACKEND_PORT = 8115;
const FRONTEND_ORIGIN = "http://localhost:4195";
const SECRET = "backend-secret-react-router-data-8115";

let accountCount = 0;
let reportCount = 0;
let postCount = 0;

const corsHeaders = {
  "Access-Control-Allow-Origin": FRONTEND_ORIGIN,
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Smoke-Route",
};

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function text(body: string) {
  return new Response(body, {
    headers: {
      ...corsHeaders,
      "Content-Type": "text/plain",
    },
  });
}

Bun.serve({
  port: BACKEND_PORT,
  fetch(request, server) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (url.pathname === "/socket") {
      if (server.upgrade(request)) {
        return undefined;
      }
      return new Response("Upgrade required", { status: 426, headers: corsHeaders });
    }

    if (url.pathname === "/events") {
      return new Response("event: route\ndata: real backend router event stream\n\n", {
        headers: {
          ...corsHeaders,
          "Content-Type": "text/event-stream",
        },
      });
    }

    if (url.pathname === "/api/account") {
      accountCount += 1;
      return json({
        label: `real backend router account #${accountCount}`,
        locale: "Montréal Zürich 東京",
        secretShouldNotLeak: SECRET,
      });
    }

    if (url.pathname === "/api/report") {
      reportCount += 1;
      return json({
        label: `real backend nested report #${reportCount}`,
        detail: "quarterly route data from backend",
        secretShouldNotLeak: SECRET,
      });
    }

    if (url.pathname === "/api/slow") {
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve(
            json({
              label: "real backend slow loader data",
              secretShouldNotLeak: SECRET,
            })
          );
        }, 350);
      });
    }

    if (url.pathname === "/api/submit" && request.method === "POST") {
      postCount += 1;
      return json({
        label: `real backend form submit #${postCount}`,
        secretShouldNotLeak: SECRET,
      });
    }

    if (url.pathname === "/worker-data") {
      return text("real backend worker route data");
    }

    if (url.pathname === "/oauth/start") {
      const callback = new URL("http://localhost:4195/auth/callback");
      callback.searchParams.set("code", "router-secret-code-8115");
      callback.searchParams.set("session_token", "router-session-token-8115");
      callback.searchParams.set("state", "router-state-ok");
      callback.hash = "access_token=router-access-token-8115&safe=kept";
      return Response.redirect(callback.toString(), 302);
    }

    return new Response("Not found", { status: 404, headers: corsHeaders });
  },
  websocket: {
    open(ws) {
      ws.send("real backend router websocket");
    },
    message(ws, message) {
      ws.send(`backend echo ${message}`);
    },
  },
});

console.log(`react-router-data backend listening on ${BACKEND_PORT}`);
