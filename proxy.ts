import { clerkMiddleware } from "@clerk/nextjs/server";
import { errorResponse } from "@/lib/api";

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
  const { pathname } = request.nextUrl;
  if (isPublicPath(pathname)) return;

  // `auth.protect()` answers signed-out API requests with a 404 or a redirect.
  if (pathname.startsWith("/api/")) {
    const { userId } = await auth();
    if (!userId) return errorResponse(401, "Unauthorized");
    return;
  }

  await auth.protect();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
