import RequestsTable from "@/components/dashboard/requests/requests-table";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Wrench } from "lucide-react";

export default async function RequestsPage() {
  const supabase = await createClient();

  // Verify authentication
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // Verify administrator role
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

  // Fetch maintenance requests
  const { data: requests, error } = await supabase
    .from("maintenance_requests")
    .select(
      "id, request_number, title, category, priority, status, location, requester_id, assigned_to, created_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load requests: ${error.message}`);
  }

  // Fetch related user names
  const profileIds = [
    ...new Set(
      (requests ?? [])
        .flatMap((request) => [
          request.requester_id,
          request.assigned_to,
        ])
        .filter((id): id is string => Boolean(id))
    ),
  ];

  let relatedProfiles: {
    id: string;
    full_name: string;
  }[] = [];

  if (profileIds.length > 0) {
    const { data, error: profileLookupError } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", profileIds);

    if (profileLookupError) {
      throw new Error(profileLookupError.message);
    }

    relatedProfiles = data ?? [];
  }

  const profileMap = new Map(
    relatedProfiles.map((item) => [
      item.id,
      item.full_name,
    ])
  );

  const formattedRequests = (requests ?? []).map((request) => ({
    id: request.id,
    number: `REQ-${String(request.request_number).padStart(4, "0")}`,
    title: request.title,
    category: request.category,
    location: request.location,
    requester:
      profileMap.get(request.requester_id) ?? "Unknown requester",
    technician: request.assigned_to
      ? profileMap.get(request.assigned_to) ?? "Unknown technician"
      : "Not assigned",
    priority: request.priority,
    status: request.status,
    date: new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    }).format(new Date(request.created_at)),
  }));

  return (
    <main className="min-h-screen bg-[#F5F7FA] p-5 sm:p-8">
      <div className="mx-auto max-w-7xl space-y-7">

        <header>
          <p className="text-sm font-medium text-teal-600">
            FixFlow / Workspace
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Maintenance Requests
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View and manage all maintenance requests.
          </p>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Requests</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formattedRequests.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Pending</p>
            <p className="mt-2 text-2xl font-bold text-amber-600">
              {formattedRequests.filter((r) => r.status === "Pending").length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">In Progress</p>
            <p className="mt-2 text-2xl font-bold text-blue-600">
              {formattedRequests.filter((r) => r.status === "In Progress").length}
            </p>
          </div>
        </section>

        <RequestsTable requests={formattedRequests} />

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-800"
        >
          <Wrench size={16} />
          Back to Dashboard
        </Link>

      </div>
    </main>
  );
}
