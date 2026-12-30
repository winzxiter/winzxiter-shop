const base = (process.env.WINZXITER_API_URL || "").replace(/\/$/, "");

function headers() {
  const key = process.env.WINZXITER_API_KEY;
  if (!base || !key) throw new Error("WINZXITER_API_URL/API_KEY belum dikonfigurasi.");
  return { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
}

async function request(path: string, init: RequestInit = {}) {
  const response = await fetch(`${base}${path}`, {
    ...init, headers: { ...headers(), ...(init.headers || {}) }, cache: "no-store"
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Winzxiter HTTP ${response.status}: ${JSON.stringify(body)}`);
  return body;
}

export const winzxiter = {
  getBalance: () => request("/balance"),
  getProducts: () => request("/products"),
  getProduct: (id: string) => request(`/products/${encodeURIComponent(id)}`),
  createOrder: (payload: { variant_id: number; qty: number; ref: string }) =>
    request("/orders", { method: "POST", body: JSON.stringify(payload) })
};
