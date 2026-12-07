// @context: LoginPage — the tenant/landlord sign-in surface (plan T6.2)
// @purpose: A thin wrapper that preloads the shared AuthModal on the sign_in
//           tab and feeds it the sanitized ?returnTo= from the query string,
//           so a bounced user lands back on the listing they clicked.
// @behavior: When returnTo points at a listing, the page explains the bounce
//           with a "Sign in to view this listing" heading. Closing the modal
//           navigates to the (sanitized) returnTo — or home — with replace so
//           Back never resurrects a closed modal. Picking the register tab
//           syncs the URL to the matching register route, preserving the
//           query string.
// @invariant: `mode` decides the AuthModal account type — it is a route prop,
//             never derived from anything the user can submit.

import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AuthModal } from "../../components/auth/AuthModal";
import { sanitizeReturnTo } from "../../lib/auth/returnTo";

export interface AuthPageProps {
  mode?: "tenant" | "landlord";
}

export function LoginPage({ mode = "tenant" }: AuthPageProps) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const returnTo = searchParams.get("returnTo") ?? undefined;
  const target = sanitizeReturnTo(returnTo);
  const viewingListing = target !== null && target.startsWith("/listing/");

  const registerPath =
    mode === "landlord" ? "/landlord/register" : "/auth/register";

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-white px-4">
      <h1 className="mb-6 text-center text-xl font-bold text-[#17294F]">
        {viewingListing ? "Sign in to view this listing" : "Sign in"}
      </h1>
      <AuthModal
        isOpen
        mode="sign_in"
        account={mode}
        returnTo={returnTo}
        onClose={() => navigate(target ?? "/", { replace: true })}
        onSwitchMode={(tab) => {
          if (tab === "register") navigate(`${registerPath}${location.search}`);
        }}
      />
    </main>
  );
}

export default LoginPage;
