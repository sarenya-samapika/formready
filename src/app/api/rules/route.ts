import { createLimiter, handleNotice } from "@/lib/notice";

// Kept in memory: enough for one server. Groq's own limits are the backstop.
const allow = createLimiter([
  { max: 5, windowMs: 60_000, perClient: true },
  { max: 10, windowMs: 60_000, perClient: false },
  { max: 100, windowMs: 24 * 60 * 60_000, perClient: false },
]);

export async function POST(request: Request) {
  // GROQ_API_KEY is read here on the server only.
  return handleNotice(request, { apiKey: process.env.GROQ_API_KEY, allow });
}
