self.addEventListener("message", async (event) => {
  const response = await fetch("http://localhost:8105/worker-data");
  const text = await response.text();
  self.postMessage(`${event.data.label} -> ${text}`);
});
