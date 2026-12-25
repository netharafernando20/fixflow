
"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function ConfirmInvitationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

  const [message, setMessage] = useState("Verifying your invitation...");

  useEffect(() => {
    let active = true;

    async function confirmInvitation() {
      try {
        const nextParam = searchParams.get("next");
        const next =
          nextParam?.startsWith("/") && !nextParam.startsWith("//")
            ? nextParam
            : "/set-password";

        // Handle authentication errors returned in the URL fragment.
        const hashParams = new URLSearchParams(
          window.location.hash.substring(1)
        );

        const authError =
          hashParams.get("error_description") ||
          hashParams.get("error");

        if (authError) {
          throw new Error(
            hashParams.get("error_description") ||
              "This invitation link is invalid or expired."
          );
        }

        // Support the PKCE code flow.
        const code = searchParams.get("code");

        if (code) {
          const { error } =
            await supabase.auth.exchangeCodeForSession(code);

          if (error) throw error;
        } else {
          // Support the access-token flow used by Supabase confirmation links.
          const accessToken = hashParams.get("access_token");
          const refreshToken = hashParams.get("refresh_token");

          if (!accessToken || !refreshToken) {
            throw new Error(
              "The invitation link is incomplete or has expired. Please request a new invitation."
            );
          }

          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });

          if (error) throw error;
        }

        if (!active) return;


setMessage("Invitation verified! Redirecting...");

        // Remove authentication tokens from the browser address.
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname + window.location.search
        );

        router.replace(next);
        router.refresh();
      } catch (error) {
        if (!active) return;

        setMessage(
          error instanceof Error
            ? error.message
            : "Unable to verify your invitation."
        );
      }
    }

    confirmInvitation();

    return () => {
      active = false;
    };
  }, [router, searchParams, supabase]);

  const failed =
    message.toLowerCase().includes("expired") ||
    message.toLowerCase().includes("invalid") ||
    message.toLowerCase().includes("unable") ||
    message.toLowerCase().includes("incomplete");

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA] p-5">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        {failed ? (
          <AlertCircle className="mx-auto mb-4 text-red-500" size={38} />
        ) : message.startsWith("Invitation verified") ? (
          <CheckCircle2 className="mx-auto mb-4 text-teal-600" size={38} />
        ) : (
          <Loader2 className="mx-auto mb-4 animate-spin text-teal-600" size={38} />
        )}

        <h1 className="text-xl font-bold text-slate-900">
          FixFlow Invitation
        </h1>

        <p className="mt-3 text-sm text-slate-600">{message}</p>
      </div>
    </main>
  );
}
export default function ConfirmInvitationPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA] p-5">
          <div className="text-center">
            <Loader2 className="mx-auto mb-4 animate-spin text-teal-600" size={38} />
            <p className="text-sm text-slate-600">
              Loading invitation...
            </p>
          </div>
        </main>
      }
    >
      <ConfirmInvitationContent />
    </Suspense>
  );
}
