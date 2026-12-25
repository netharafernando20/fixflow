
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NewRequestForm from "../../../../components/dashboard/requests/new-request-form";

export default async function NewRequestPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    throw new Error("Unable to verify your profile.");
  }

  if (profile.role !== "admin") {
    redirect("/login");
  }

  return <NewRequestForm />;
}
