import axios from "axios";

// Without REACT_APP_BACKEND_URL the app calls its own origin (/api), which the
// Vercel deployment proxies to the hosted backend (see vercel.json).
export const API = `${process.env.REACT_APP_BACKEND_URL || ""}/api`;

// Cookie-based auth: backend sets httpOnly access_token cookie; we use credentials.
export const api = axios.create({
  baseURL: API,
  withCredentials: true,
});

export function formatApiErrorDetail(detail) {
  if (detail == null) return "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).filter(Boolean).join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}
