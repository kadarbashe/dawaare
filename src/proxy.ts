import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  // Look the session up instead of only checking for the cookie, because anyone
  // can send a cookie with the right name. The pages load shop data without
  // checking again, so this is what keeps signed-out visitors away from it.
  const session = await auth.api.getSession({ headers: request.headers });

  const isLoginPage = request.nextUrl.pathname === "/login";

  if (session && isLoginPage) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!session && !isLoginPage) {
    const response = NextResponse.redirect(new URL("/login", request.url));

    // Drop a made-up or expired cookie so the browser stops sending it.
    const { sessionToken } = (await auth.$context).authCookies;
    if (request.cookies.has(sessionToken.name)) {
      response.cookies.delete({
        name: sessionToken.name,
        path: sessionToken.attributes.path,
        // Browsers ignore changes to a "__Secure-" cookie without this.
        secure: sessionToken.attributes.secure,
      });
    }

    return response;
  }

  return NextResponse.next();
}

export const config = {
  // Match all routes except api, _next/static, _next/image and the tab icons
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
