import UpdateRequestControls from "@/components/dashboard/requests/update-request-controls";
import AssignTechnicianForm from "@/components/dashboard/requests/assign-technician-form";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowLeft,
  MapPin,
  CalendarDays,
  User,
  Wrench,
  ClipboardList,
  AlertCircle,
} from "lucide-react";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function RequestDetailsPage({ params }: PageProps) {
  const { id } = await params;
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

  // Fetch the selected maintenance request
  const { data: request, error } = await supabase
    .from("maintenance_requests")
    .select(`
      id,
      request_number,
      title,
      description,
      category,
      priority,
      status,
      location,
      requester_id,
      assigned_to,
      created_at,
      updated_at,
      resolved_at
    `)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load request: ${error.message}`);
  }

  if (!request) {
    notFound();
  }

  // Fetch requester and technician profiles
  const profileIds = [
    request.requester_id,
    request.assigned_to,
  ].filter((value): value is string => Boolean(value));

  const { data: relatedProfiles, error: lookupError } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", profileIds);

  if (lookupError) {
    throw new Error(lookupError.message);
  }

  const profileMap = new Map(
    (relatedProfiles ?? []).map((item) => [item.id, item])
  );

  const requester = profileMap.get(request.requester_id);
  const technician = request.assigned_to
    ? profileMap.get(request.assigned_to)
    : null;
  const { data: technicians, error: techniciansError } = await supabase
  .from("profiles")
  .select("id, full_name, email")
  .eq("role", "technician")
  .order("full_name");

if (techniciansError) {
  throw new Error(
    `Unable to load technicians: ${techniciansError.message}`
  );
}

  const requestNumber = `REQ-${String(request.request_number).padStart(4, "0")}`;

  const formatDate = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat("en-US", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(value))
      : "Not available";

  const priorityColor: Record<string, string> = {
    Low: "bg-slate-100 text-slate-700",
    Medium: "bg-blue-100 text-blue-700",
    High: "bg-orange-100 text-orange-700",
    Urgent: "bg-red-100 text-red-700",
  };

  const statusColor: Record<string, string> = {
    Pending: "bg-amber-100 text-amber-700",
    "In Progress": "bg-blue-100 text-blue-700",
    Resolved: "bg-emerald-100 text-emerald-700",
    Cancelled: "bg-slate-100 text-slate-700",
  };

  return (
    <main className="min-h-screen bg-[#F5F7FA] p-5 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-7">

        <Link
          href="/dashboard/requests"
          className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-800"
        >
          <ArrowLeft size={17} />
          Back to Maintenance Requests
        </Link>

        <header>
          <p className="text-sm font-medium text-teal-600">
            FixFlow / Workspace / {requestNumber}
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold text-slate-900">
              {request.title}
            </h1>

            <span
              className={`rounded-full px-3 py-1 text-sm font-semibold ${
                statusColor[request.status] ?? "bg-slate-100 text-slate-700"
              }`}
            >
              {request.status}
            </span>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Request {requestNumber}
          </p>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <AlertCircle size={17} />
              Priority
            </div>

            <span
              className={`mt-3 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${
                priorityColor[request.priority] ?? "bg-slate-100 text-slate-700"
              }`}
            >
              {request.priority}
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <ClipboardList size={17} />
              Category
            </div>

            <p className="mt-3 font-semibold text-slate-900">
              {request.category}
            </p>
          </div>
        </section>
        <UpdateRequestControls
  requestId={request.id}
  initialPriority={request.priority}
  initialStatus={request.status}
/>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">
            Request Information
          </h2>

          <div className="mt-5 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Description
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                {request.description}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                <MapPin size={17} />
                Location
              </div>
              <p className="mt-2 text-sm text-slate-800">
                {request.location}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">
            People
          </h2>

          <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <User size={17} />
                Requested By
              </div>

              <p className="mt-2 font-semibold text-slate-900">
                {requester?.full_name ?? "Unknown requester"}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                {requester?.email ?? ""}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Wrench size={17} />
                Assigned Technician
              </div>

              <p className="mt-2 font-semibold text-slate-900">
                {technician?.full_name ?? "Not assigned"}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                {technician?.email ?? "A technician has not been assigned yet."}
              </p>
            </div>
          </div>
                    <AssignTechnicianForm
            requestId={request.id}
            assignedTo={request.assigned_to}
            technicians={technicians ?? []}
          />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">
            Timeline
          </h2>

          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-1 text-teal-600" size={18} />
              <div>
                <p className="text-sm font-medium text-slate-800">
                  Request Created
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {formatDate(request.created_at)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CalendarDays className="mt-1 text-teal-600" size={18} />
              <div>
                <p className="text-sm font-medium text-slate-800">
                  Last Updated
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {formatDate(request.updated_at)}
                </p>
              </div>
            </div>

            {request.resolved_at && (
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-1 text-emerald-600" size={18} />
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    Resolved
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {formatDate(request.resolved_at)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

      </div>
    </main>
  );
}
