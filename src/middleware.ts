import NextAuth from "next-auth";
import authConfig from "@/lib/auth.config";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

const rateLimitMap = new Map<string, { count: number; timestamp: number }>();
const RATE_LIMIT = 50; // Max requests
const WINDOW_MS = 60 * 1000; // 1 minute

export default auth((req) => {
  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
  const now = Date.now();
  
  if (req.nextUrl.pathname.startsWith("/api/")) {
    const record = rateLimitMap.get(ip);
    if (record && now - record.timestamp < WINDOW_MS) {
      if (record.count >= RATE_LIMIT) {
        return new NextResponse("Too Many Requests", { status: 429 });
      }
      record.count += 1;
    } else {
      rateLimitMap.set(ip, { count: 1, timestamp: now });
    }
  }

  const isLoggedIn = !!req.auth;
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/dashboard") && !isLoggedIn) {
    return Response.redirect(new URL("/login", req.nextUrl));
  }

  if ((pathname === "/login" || pathname === "/register") && isLoggedIn) {
    return Response.redirect(new URL("/dashboard", req.nextUrl));
  }

  const response = NextResponse.next();
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; connect-src 'self' ws://localhost:8080 wss://localhost:8080 https://*.upstash.io https://*.pusher.com wss://*.pusher.com; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:;"
  );
  return response;
});

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register", "/api/:path*"],
};
