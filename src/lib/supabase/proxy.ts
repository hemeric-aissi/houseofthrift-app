import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/compte", "/commande", "/paiement", "/confirmation"];

// Rafraîchit la session Supabase et redirige les visiteurs non connectés.
// Le contrôle du rôle admin est fait côté serveur dans requireAdmin().
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(toSet) {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isAdminArea = path.startsWith("/admin") && path !== "/admin/connexion";
  const needsAuth = PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));

  if (!user && (needsAuth || isAdminArea)) {
    const url = request.nextUrl.clone();
    url.pathname = isAdminArea ? "/admin/connexion" : "/connexion";
    url.search = "";
    if (!isAdminArea) url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  return response;
}
