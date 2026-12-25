import InviteTechnicianDialog from "@/components/dashboard/technicians/invite-technician-dialog";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowLeft,
  Users,
  UserRound,
  Mail,
  Wrench,
  ClipboardList,
} from "lucide-react";

export default async function TechniciansPage() {
  const supabase = await createClient();

  // Verify authentication
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // Verify administrator access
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

  // Retrieve technician profiles
  const { data: technicians, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, created_at")
    .eq("role", "technician")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load technicians: ${error.message}`);
  }

  const technicianList = technicians ?? [];

  // Count requests assigned to each technician
  const { data: requests, error: requestsError } = await supabase
    .from("maintenance_requests")
    .select("assigned_to")
    .not("assigned_to", "is", null);

  if (requestsError) {
    throw new Error(`Unable to load assignments: ${requestsError.message}`);
  }

  const assignmentCounts = new Map<string, number>();

  for (const request of requests ?? []) {
    if (request.assigned_to) {
      assignmentCounts.set(
        request.assigned_to,
        (assignmentCounts.get(request.assigned_to) ?? 0) + 1
      );
    }
  }
  // Count pending requests that have not been assigned.
const { count: unassignedCount, error: unassignedError } =
  await supabase
    .from("maintenance_requests")
    .select("*", { count: "exact", head: true })
    .is("assigned_to", null)
    .eq("status", "Pending");

if (unassignedError) {
  throw new Error(
    `Unable to load unassigned requests: ${unassignedError.message}`
  );
}

  return (
    <main className="min-h-screen bg-[#F5F7FA] p-5 sm:p-8">
      <div className="mx-auto max-w-7xl space-y-7">

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-800"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
  <div>
    <p className="text-sm font-medium text-teal-600">
      FixFlow / Workspace
    </p>

    <h1 className="mt-2 text-2xl font-bold text-slate-900">
      Technician Management
    </h1>

    <p className="mt-1 text-sm text-slate-500">
      Manage your maintenance team and monitor technician assignments.
    </p>
  </div>

  <InviteTechnicianDialog />
</header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Users size={17} />
              Total Technicians
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {technicianList.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <ClipboardList size={17} />
              Assigned Requests
            </div>
            <p className="mt-3 text-3xl font-bold text-blue-600">
              {(requests ?? []).length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Wrench size={17} />
              Unassigned Requests
            </div>
            <p className="mt-3 text-3xl font-bold text-amber-600">
              {unassignedCount ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-400">
  Pending requests awaiting technician assignment.
</p>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <h2 className="font-semibold text-slate-900">
              Registered Technicians
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Technician accounts retrieved from your Supabase database.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-4">Technician</th>
                  <th className="px-5 py-4">Email</th>
                  <th className="px-5 py-4">Assigned Requests</th>
                  <th className="px-5 py-4">Joined</th>
                  <th className="px-5 py-4">Role</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {technicianList.length > 0 ? (
                  technicianList.map((technician) => (
                    <tr
                      key={technician.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                            <UserRound size={19} />
                          </div>
                          <span className="text-sm font-semibold text-slate-800">
                            {technician.full_name}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        <span className="flex items-center gap-2">
                          <Mail size={15} className="text-slate-400" />
                          {technician.email}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-slate-700">
                        {assignmentCounts.get(technician.id) ?? 0}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500">
                        {new Intl.DateTimeFormat("en-US", {
                          month: "short",
                          day: "2-digit",
                          year: "numeric",
                        }).format(new Date(technician.created_at))}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          Technician
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-5 py-16 text-center">
                      <Users
                        size={40}
                        className="mx-auto mb-3 text-slate-300"
                      />
                      <p className="font-semibold text-slate-700">
                        No technicians registered yet
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Technician accounts will appear here once created.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </main>
  );
}
