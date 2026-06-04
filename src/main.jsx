import React, { Suspense, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Await,
  Form,
  Link,
  Outlet,
  RouterProvider,
  createBrowserRouter,
  useActionData,
  useLoaderData,
  useLocation,
  useNavigation,
  useRouteError,
} from "react-router";
import { copy } from "./copy.js";
import "./style.css";

const BACKEND_URL = "http://localhost:8115";

async function fetchJson(path, init) {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Smoke-Route": "react-router-data",
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    throw new Error(`Backend request failed on ${path}`);
  }
  return response.json();
}

async function rootLoader() {
  const account = await fetchJson("/api/account");
  return {
    account,
    generatedAt: Date.now(),
  };
}

async function reportLoader({ params }) {
  const report = await fetchJson("/api/report");
  return {
    report,
    params,
  };
}

async function slowLoader() {
  return {
    slow: fetchJson("/api/slow"),
  };
}

async function submitAction() {
  return fetchJson("/api/submit", { method: "POST", body: JSON.stringify({ kind: "router-form" }) });
}

function RootLayout() {
  const { account } = useLoaderData();
  const actionData = useActionData();
  const navigation = useNavigation();
  const location = useLocation();
  const [socketText, setSocketText] = useState("socket waiting");
  const [eventText, setEventText] = useState("event waiting");
  const [inputValue, setInputValue] = useState("");
  const [workerText, setWorkerText] = useState("worker waiting");

  useEffect(() => {
    const socket = new WebSocket("ws://localhost:8115/socket");
    socket.addEventListener("message", (event) => setSocketText(event.data));
    return () => socket.close();
  }, []);

  useEffect(() => {
    const source = new EventSource("http://localhost:8115/events");
    source.addEventListener("route", (event) => setEventText(event.data));
    return () => source.close();
  }, []);

  useEffect(() => {
    const worker = new Worker(new URL("./worker/route-worker.js", import.meta.url), { type: "module" });
    worker.addEventListener("message", (event) => setWorkerText(event.data));
    worker.postMessage({ label: copy.worker });
    return () => worker.terminate();
  }, []);

  const safeRouteText = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const codeStatus = params.has("code") ? "credential params present but masked" : "ordinary route";
    const hashText = location.hash.includes("=") ? "#credentials=masked" : location.hash;
    return `${location.pathname}${hashText} · ${codeStatus}`;
  }, [location]);

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">React Router Data Smoke</p>
          <h1 id="frontend-message">{copy.main}</h1>
        </div>
        <nav aria-label="Smoke routes">
          <Link id="home-link" to="/">
            Home
          </Link>
          <Link id="report-link" to="/teams/%E6%9D%B1%E4%BA%AC/reports/r%C3%A9sum%C3%A9?tab=loader#nested">
            Nested report
          </Link>
          <Link id="slow-link" to="/slow?locale=fr-CA#deep-target">
            Slow route
          </Link>
          <a id="oauth-link" href="http://localhost:8115/oauth/start">
            Backend OAuth
          </a>
        </nav>
      </header>

      <section className="status-grid" aria-label="Backend state">
        <p id="backend-account">{account.label} · {account.locale}</p>
        <p id="backend-socket">{socketText}</p>
        <p id="backend-event">{eventText}</p>
        <p id="worker-result">{workerText}</p>
        <p id="route-state">{safeRouteText}</p>
        <p id="navigation-state">{navigation.state}</p>
      </section>

      <section className="input-panel">
        <label htmlFor="router-focus-probe">Focus probe</label>
        <input
          id="router-focus-probe"
          value={inputValue}
          onChange={(event) => setInputValue(event.target.value)}
          placeholder="type here"
        />
        <p id="router-focus-result">{inputValue || "empty focus probe"}</p>
      </section>

      <Form method="post" className="form-panel">
        <button id="backend-form-submit" type="submit">{copy.form}</button>
        <span id="backend-form-result">{actionData?.label ?? "form idle"}</span>
      </Form>

      <Outlet />
    </main>
  );
}

function HomeRoute() {
  return (
    <section className="route-card">
      <h2>Home route</h2>
      <button id="router-component-action" data-testid="router-component-action">
        {copy.action}
      </button>
    </section>
  );
}

function ReportRoute() {
  const { report, params } = useLoaderData();
  return (
    <section className="route-card report-card">
      <h2 id="report-title">{copy.report}</h2>
      <p id="report-data">{report.label} · {report.detail}</p>
      <p id="report-params">{params.teamId} / {params.reportId}</p>
      <button id="nested-report-action" data-testid="nested-report-action">
        Select nested report action
      </button>
    </section>
  );
}

function SlowRoute() {
  const { slow } = useLoaderData();
  return (
    <section className="route-card slow-card">
      <h2>{copy.slow}</h2>
      <Suspense fallback={<p id="slow-loading">Loading slow backend data</p>}>
        <Await resolve={slow}>
          {(data) => (
            <>
              <p id="slow-data">{data.label}</p>
              <div className="spacer" aria-hidden="true" />
              <button id="slow-route-action" data-testid="slow-route-action">
                Select slow loaded offscreen action
              </button>
            </>
          )}
        </Await>
      </Suspense>
    </section>
  );
}

function AuthCallbackRoute() {
  const location = useLocation();
  const safe = new URLSearchParams(location.search).get("state") ?? "missing";
  return (
    <section className="route-card auth-card">
      <h2 id="auth-heading">Router callback rendered without showing credentials</h2>
      <p id="auth-result">OAuth state {safe}; credential values are masked in UI.</p>
    </section>
  );
}

function ErrorRoute() {
  const error = useRouteError();
  return (
    <main className="shell">
      <h1 id="route-error">Route failed loudly</h1>
      <p>{error instanceof Error ? error.message : "Unknown route error"}</p>
    </main>
  );
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    loader: rootLoader,
    action: submitAction,
    errorElement: <ErrorRoute />,
    children: [
      { index: true, element: <HomeRoute /> },
      {
        path: "teams/:teamId/reports/:reportId",
        element: <ReportRoute />,
        loader: reportLoader,
      },
      {
        path: "slow",
        element: <SlowRoute />,
        loader: slowLoader,
      },
      {
        path: "auth/callback",
        element: <AuthCallbackRoute />,
      },
    ],
  },
]);

createRoot(document.getElementById("root")).render(<RouterProvider router={router} />);
