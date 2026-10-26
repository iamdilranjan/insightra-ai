import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET);
const AUTH_PAGES = ["/login", "/register"];

export async function middleware(req) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("nb_session")?.value;

  let authed = false;
  if (token) {
    try { await jwtVerify(token, secret()); authed = true; } catch {}
  }

  const isAuthPage = AUTH_PAGES.includes(pathname);

  if (!authed && !isAuthPage) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (authed && isAuthPage) {
    const url = req.nextUrl.clone();
    url.pathname = "/home";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

// Protect the app; leave the public landing, api, and static assets alone.
export const config = {
  matcher: ["/home/:path*", "/n/:path*", "/settings/:path*", "/onboarding/:path*", "/login", "/register"],
};
