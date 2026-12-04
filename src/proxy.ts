import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "op_session";

/** Routes that need an account. Optimistic check on cookie presence only;
 * the real session validation happens in the Data Access Layer. */
const PRIVATE_PATTERNS = [
  /^\/me(\/|$)/,
  /^\/quest(\/|$)/,
  /^\/surf(\/|$)/,
  /^\/reports\/new$/,
  /^\/campaigns\/new$/,
  /^\/campaigns\/[^/]+\/manage$/,
  /^\/groups\/new$/,
  /^\/challenges\/new$/,
];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PRIVATE_PATTERNS.some((re) => re.test(pathname)) && !request.cookies.has(SESSION_COOKIE)) {
    const url = new URL("/sign-in", request.url);
    url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
