
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import NotificationBell from "@/components/dashboard/notification-bell";
import {
  ClipboardList,
  Clock3,
  CheckCircle2,
  Plus,
  MapPin,
  CalendarDays,
  FileText,
} from "lucide-react";

export default async function RequesterDashboardPage() {
  const supabase = await createClient();

  // 1. Verify authentication
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // 2. Verify requester role
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    throw new Error("Unable to load your FixFlow profile.");
  }

  if (profile.role !== "requester") {
    redirect("/login");
  }

  // 3. Load only requests submitted by this requester
  const { data: requests, error: requestsError } = await supabase
    .from("maintenance_requests")
    .select(`
      id,
      request_number,
      title,
      category,
      priority,
      status,
      location,
      created_at
    `)
    .eq("requester_id", user.id)
    .order("created_at", { ascending: false });

  if (requestsError) {
    throw new Error(
      `Unable to load your requests: ${requestsError.message}`
    );
  }

  const myRequests = requests ?? [];

  // 4. Calculate statistics
  const stats = [
    {
      title: "Total Requests",
      value: myRequests.length,
      icon: ClipboardList,
      style: "bg-blue-50 text-blue-600",
    },
    {
      title: "Pending",
      value: myRequests.filter((r) => r.status === "Pending").length,
      icon: Clock3,
      style: "bg-amber-50 text-amber-600",
    },
    {
      title: "In Progress",
      value: myRequests.filter((r) => r.status === "In Progress").length,
      icon: FileText,
      style: "bg-violet-50 text-violet-600",
    },
    {
      title: "Resolved",
      value: myRequests.filter((r) => r.status === "Resolved").length,
      icon: CheckCircle2,
      style: "bg-emerald-50 text-emerald-600",
    },
  ];

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    }).format(new Date(date));

  const priorityStyles: Record<string, string> = {
    Urgent: "bg-red-50 text-red-700",
    High: "bg-orange-50 text-orange-700",
    Medium: "bg-amber-50 text-amber-700",
    Low: "bg-slate-100 text-slate-600",
  };

  const statusStyles: Record<string, string> = {
    Pending: "bg-amber-50 text-amber-700",
    "In Progress": "bg-blue-50 text-blue-700",
    Resolved: "bg-emerald-50 text-emerald-700",
    Cancelled: "bg-slate-100 text-slate-600",
  };

  return (
    <main className="min-h-screen bg-[#F5F7FA] text-slate-800">

      {/* HEADER */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500 text-white">
            <ClipboardList size={23} />
          </div>

          <div>
            <h1 className="text-xl font-bold text-[#14243A]">
              FixFlow
            </h1>
            <p className="text-xs text-slate-500">
              Requester Workspace
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
  <NotificationBell />

  <form action="/api/auth/signout" method="POST">
    <button
      type="submit"
      className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
    >
      Sign Out
    </button>
  </form>
</div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 p-5 sm:p-8">

        {/* WELCOME */}
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-teal-600">
              REQUESTER WORKSPACE
            </p>

            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              Welcome back, {profile.full_name}!
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Submit maintenance issues and keep track of your requests.
            </p>
          </div>

          <Link
            href="/requester/requests/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
          >
            <Plus size={18} />
            Create New Request
          </Link>
        </section>

        {/* STATISTICS */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    {stat.title}
                  </p>

                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${stat.style}`}>
                    <Icon size={20} />
                  </div>
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-900">
                  {stat.value}
                </p>
              </div>
            );
          })}
        </section>

        {/* MY REQUESTS */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <h3 className="font-semibold text-slate-900">
              My Maintenance Requests
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Track the progress of maintenance issues you have submitted.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-4">Request</th>
                  <th className="px-5 py-4">Location</th>
                  <th className="px-5 py-4">Priority</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {myRequests.length > 0 ? (
                  myRequests.map((request) => (
                    <tr
                      key={request.id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
  <Link
    href={`/requester/requests/${request.id}`}
    className="group"
  >
    <p className="text-sm font-semibold text-slate-800 transition group-hover:text-teal-700">
      {request.title}
    </p>

    <p className="mt-1 text-xs text-slate-400 transition group-hover:text-teal-600">
      REQ-{String(request.request_number).padStart(4, "0")} · {request.category}
    </p>
  </Link>
</td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <MapPin size={15} />
                          {request.location}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-md px-2 py-1 text-xs font-medium ${priorityStyles[request.priority] ?? "bg-slate-100 text-slate-600"}`}>
                          {request.priority}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[request.status] ?? "bg-slate-100 text-slate-600"}`}>
                          {request.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500">
                        <span className="flex items-center gap-2">
                          <CalendarDays size={14} />
                          {formatDate(request.created_at)}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center">
                      <ClipboardList
                        className="mx-auto mb-3 text-slate-300"
                        size={32}
                      />

                      <p className="font-medium text-slate-700">
                        No maintenance requests yet
                      </p>

                      <p className="mt-1 text-sm text-slate-400">
                        Submit your first request to get started.
                      </p>

                      <Link
                        href="/requester/requests/new"
                        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-800"
                      >
                        <Plus size={16} />
                        Create a Request
                      </Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="pb-4 text-center text-xs text-slate-400">
          © 2026 FixFlow. Maintenance management made simple.
        </footer>

      </div>
    </main>
  );
}
