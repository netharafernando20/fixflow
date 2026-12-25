import UsersTable from "@/components/dashboard/users/users-table";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowLeft,
  Users,
  ShieldCheck,
  Wrench,
  UserRound,
} from "lucide-react";

export default async function UsersPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: currentProfile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || !currentProfile) {
    throw new Error("Unable to verify your profile.");
  }

  if (currentProfile.role !== "admin") {
    redirect("/login");
  }

  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load users: ${error.message}`);
  }

  const users = profiles ?? [];

  const adminCount = users.filter((u) => u.role === "admin").length;
  const technicianCount = users.filter(
    (u) => u.role === "technician"
  ).length;
  const requesterCount = users.filter(
    (u) => u.role === "requester"
  ).length;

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

        <header>
          <p className="text-sm font-medium text-teal-600">
            FixFlow / Workspace
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            User Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View and monitor all registered FixFlow users.
          </p>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Users"
            value={users.length}
            icon={<Users size={19} />}
            color="text-slate-900"
          />
          <StatCard
            title="Administrators"
            value={adminCount}
            icon={<ShieldCheck size={19} />}
            color="text-violet-600"
          />
          <StatCard
            title="Technicians"
            value={technicianCount}
            icon={<Wrench size={19} />}
            color="text-emerald-600"
          />
          <StatCard
            title="Requesters"
            value={requesterCount}
            icon={<UserRound size={19} />}
            color="text-blue-600"
          />
        </section>

        <UsersTable users={users} />
      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>
        <span className={color}>{icon}</span>
      </div>
      <p className={`mt-3 text-3xl font-bold ${color}`}>{value}</p>
    </div>
  );
}
