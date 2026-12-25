"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import NotificationBell from "@/components/dashboard/notification-bell";
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  UserCog,
  BarChart3,
  Settings,
  Search,
  Plus,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  MoreHorizontal,
  ChevronDown,
  Building2,
  Menu,
} from "lucide-react";
interface DashboardData {
  profile: {
    fullName: string;
    email: string;
  };
  stats: {
    total: number;
    pending: number;
    inProgress: number;
    resolved: number;
  };
  urgentRequests: number;

activities: {
  name: string;
  action: string;
  detail: string;
  time: string;
  initials: string;
  color: string;
}[];
  requests: {
    id: string;
    title: string;
    category: string;
    requester: string;
    technician: string;
    priority: string;
    status: string;
    date: string;
  }[];
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    "Pending": "bg-amber-50 text-amber-700",
    "In Progress": "bg-blue-50 text-blue-700",
    "Resolved": "bg-emerald-50 text-emerald-700",
  };

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${styles[status] || "bg-gray-100 text-gray-700"}`}>
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    "Urgent": "text-red-700 bg-red-50",
    "High": "text-orange-700 bg-orange-50",
    "Medium": "text-amber-700 bg-amber-50",
    "Low": "text-slate-600 bg-slate-100",
  };

  return (
    <span className={`rounded-md px-2 py-1 text-xs font-medium ${styles[priority]}`}>
      {priority}
    </span>
  );
}

export default function DashboardOverview({
  dashboardData,
}: {
  dashboardData: DashboardData;
}) {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const supabase = createClient();
  const stats = [
  {
    title: "Total Requests",
    value: dashboardData.stats.total,
    icon: ClipboardList,
    iconClass: "bg-blue-50 text-blue-600",
  },
  {
    title: "Pending Requests",
    value: dashboardData.stats.pending,
    icon: Clock3,
    iconClass: "bg-amber-50 text-amber-600",
  },
  {
    title: "In Progress",
    value: dashboardData.stats.inProgress,
    icon: Wrench,
    iconClass: "bg-violet-50 text-violet-600",
  },
  {
    title: "Resolved",
    value: dashboardData.stats.resolved,
    icon: CheckCircle2,
    iconClass: "bg-emerald-50 text-emerald-600",
  },
];

  async function handleLogout() {
    setLoading(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      setLoading(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] text-slate-800">

      {/* SIDEBAR */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#14243A] text-white lg:flex">

        <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500">
            <Wrench size={23} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">FixFlow</h1>
            <p className="text-xs text-slate-400">Service Management</p>
          </div>
        </div>

        <div className="px-4 py-7">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-slate-500">
            Workspace
          </p>

          <nav className="space-y-1">
            <a href="#" className="flex items-center gap-3 rounded-lg bg-teal-500 px-3 py-3 text-sm font-medium text-white">
              <LayoutDashboard size={19} />
              Dashboard
            </a>

            <Link href="/dashboard/requests" className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10">
  <ClipboardList size={19} />
  Maintenance Requests

</Link>

            <a
  href="/dashboard/technicians"
  className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
>
  <Users size={19} />
  Technicians
</a>
<a
  href="/dashboard/users"
  className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
>
  <UserCog size={19} />
  User Management
</a>

            <a
  href="/dashboard/reports"
  className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
>
  <BarChart3 size={19} />
  Reports & Analytics
</a>
          </nav>

          <p className="mb-3 mt-10 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-slate-500">
            Management
          </p>

          <nav>
            <a href="#" className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10">
              <Settings size={19} />
              Settings
            </a>
            <a
  href="/dashboard/activity"
  className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/10"
>
  <Clock3 size={19} />
  Activity History
</a>
          </nav>
        </div>

        <div className="mt-auto border-t border-white/10 p-5">
          <div className="rounded-xl bg-white/5 p-4">
            <div className="flex items-center gap-2">
              <Building2 size={18} className="text-teal-400" />
              <span className="text-sm font-medium">FixFlow Workspace</span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Organization management
            </p>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="min-w-0 flex-1">

        {/* HEADER */}
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">

          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" aria-label="Open navigation">
              <Menu size={22} />
            </button>

            <div>
              <h2 className="text-lg font-semibold">Dashboard</h2>
              <p className="hidden text-xs text-slate-500 sm:block">
                Welcome back! Here&apos;s what&apos;s happening today.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 md:flex">
              <Search size={16} className="text-slate-400" />
              <input
                placeholder="Search anything..."
                className="w-36 bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
              <span className="text-xs text-slate-400">⌘ K</span>
            </div>

            <NotificationBell />

            <div className="relative border-l border-slate-200 pl-3 sm:pl-5">

  <button
    onClick={() => setShowProfileMenu(!showProfileMenu)}
    className="flex items-center gap-2 rounded-lg p-1.5 transition hover:bg-slate-50"
    aria-expanded={showProfileMenu}
  >
    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#14243A] text-xs font-semibold text-white">
      AD
    </div>

    <div className="hidden text-left sm:block">
      <p className="text-sm font-semibold">
  {dashboardData.profile.fullName}
</p>
      <p className="text-xs text-slate-500">Administrator</p>
    </div>

    <ChevronDown size={15} className="hidden text-slate-400 sm:block" />
  </button>

  {showProfileMenu && (
    <div className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-2 shadow-lg">

      <div className="border-b border-slate-100 px-4 py-3">
        <p className="text-sm font-semibold">
  {dashboardData.profile.fullName}
</p>
        <p className="text-xs text-slate-500">
          Administrator
        </p>
      </div>

      <button
        onClick={handleLogout}
        disabled={loading}
        className="w-full px-4 py-3 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
      >
        {loading ? "Signing out..." : "Sign Out"}
      </button>

    </div>
  )}

</div>
          </div>
        </header>

        {/* DASHBOARD BODY */}
        <div className="space-y-7 p-5 sm:p-8">

          {/* PAGE TITLE */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Overview
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Monitor and manage your maintenance operations.
              </p>
            </div>

            <Link
  href="/dashboard/requests/new"
  className="flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
>
  <Plus size={18} />
  New Request
</Link>
          </section>

          {/* STATISTICS */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div key={stat.title} className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-500">
                      {stat.title}
                    </p>
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${stat.iconClass}`}>
                      <Icon size={20} />
                    </div>
                  </div>

                  <div className="mt-4 flex items-end justify-between">
                    <h3 className="text-3xl font-bold tracking-tight text-slate-900">
                      {stat.value}
                    </h3>
                    <div className="text-xs text-slate-400">
  Live database count
</div>
                  </div>

                
                </div>
              );
            })}
          </section>

          {/* REQUESTS TABLE */}
          <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">

            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-semibold text-slate-900">Recent Maintenance Requests</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Track and manage your latest service requests.
                </p>
              </div>

              <button className="text-sm font-semibold text-teal-700 hover:text-teal-800">
                View all requests →
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50">
                  <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-4">Request</th>
                    <th className="px-5 py-4">Requester</th>
                    <th className="px-5 py-4">Technician</th>
                    <th className="px-5 py-4">Priority</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4"></th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {dashboardData.requests.length > 0 ? (
  dashboardData.requests.map((request) => (
                    <tr key={request.id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-800">{request.title}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {request.id} · {request.category}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {request.requester}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {request.technician}
                      </td>

                      <td className="px-5 py-4">
                        <PriorityBadge priority={request.priority} />
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={request.status} />
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500">
                        {request.date}
                      </td>

                      <td className="px-5 py-4">
                        <button className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label={`More options for ${request.id}`}>
                          <MoreHorizontal size={19} />
                        </button>
                      </td>
                    </tr>
                    ))
) : (
  <tr>
    <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
      No maintenance requests have been submitted yet.
    </td>
  </tr>
)}
                </tbody>
              </table>
            </div>
          </section>

          {/* BOTTOM SECTION */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">

            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">Recent Activity</h2>
                  <p className="mt-1 text-xs text-slate-500">Latest workspace updates</p>
                </div>
                <Clock3 size={19} className="text-slate-400" />
              </div>

              <div className="mt-5 space-y-5">
  {dashboardData.activities.length > 0 ? (
    dashboardData.activities.map((activity, index) => (
      <div
        key={`${activity.name}-${index}`}
        className="flex items-start gap-3"
      >
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${activity.color}`}
        >
          {activity.initials}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm text-slate-700">
            <span className="font-semibold">{activity.name}</span>{" "}
            {activity.action}
          </p>

          <p className="mt-1 truncate text-xs text-teal-700">
            {activity.detail}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {activity.time}
          </p>
        </div>
      </div>
    ))
  ) : (
    <p className="py-6 text-center text-sm text-slate-500">
      No recent activity recorded yet.
    </p>
  )}
</div>
            </div>

            <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="text-amber-600" size={20} />
                <h2 className="font-semibold text-slate-900">Attention Required</h2>
              </div>

              <p className="mt-2 text-sm text-slate-600">
                Some maintenance requests require immediate attention.
              </p>

              <div className="mt-5 rounded-lg border border-amber-100 bg-white p-4">
                <p className="text-2xl font-bold text-slate-900">
  {dashboardData.urgentRequests}
</p>
                <p className="mt-1 text-xs text-slate-500">
                  Urgent and overdue requests
                </p>
              </div>

              <button className="mt-4 text-sm font-semibold text-amber-800 hover:text-amber-900">
                Review requests →
              </button>
            </div>
          </section>

          <footer className="pb-3 text-center text-xs text-slate-400">
            © 2026 FixFlow. Maintenance management made simple.
          </footer>

        </div>
      </main>
    </div>
  );
}
