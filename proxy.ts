import { clerkMiddleware } from "@clerk/nextjs/server";

// The env vars may be unset, blank, or absolute URLs. An empty path here would
// make every route public, so those cases use the fallback.
function toPublicPath(url: string | undefined, fallback: string) {
  const { pathname } = new URL(url?.trim() || fallback, "http://localhost");
  return pathname.replace(/\/+$/, "") || fallback;
}

const PUBLIC_PATHS = [
  toPublicPath(process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL, "/sign-in"),
  toPublicPath(process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL, "/sign-up"),
];

function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export default clerkMiddleware(async (auth, request) => {
  if (!isPublicPath(request.nextUrl.pathname)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
