import { apiFetch } from "@/lib/api";
import { getToken, setToken } from "@/lib/tokenStore";

// The discover route is admin only, so send the access token and renew it once
// if it has expired.
export async function fetchTmdbDiscover(query: string) {
  const request = () => {
    const token = getToken();
    return fetch(`/api/tmdb/discover?${query}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  };

  const res = await request();
  if (res.status !== 401) return res;

  const session = await apiFetch<{ accessToken: string }>("/auth/refresh", { method: "POST" });
  setToken(session.accessToken);
  return request();
}
