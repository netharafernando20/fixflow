import AddWorkNote from "@/components/technician/requests/add-work-note";
import UpdateTaskStatus from "@/components/technician/requests/update-task-status";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowLeft,
  MapPin,
  CalendarDays,
  ClipboardList,
  AlertCircle,
  MessageSquare,
} from "lucide-react";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function TechnicianTaskPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // 1. Verify authentication
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // 2. Verify technician role
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    throw new Error("Unable to verify your profile.");
  }

  if (profile.role !== "technician") {
    redirect("/login");
  }

  // 3. Load only a task assigned to this technician
  const { data: task, error: taskError } = await supabase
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
    .eq("assigned_to", user.id)
    .maybeSingle();

  if (taskError) {
    throw new Error(`Unable to load task: ${taskError.message}`);
  }

  if (!task) {
    notFound();
  }

  // 4. Load comments belonging to this request
  const { data: comments, error: commentsError } = await supabase
    .from("comments")
    .select("id, author_id, content, created_at")
    .eq("request_id", task.id)
    .order("created_at", { ascending: true });

  if (commentsError) {
    throw new Error(`Unable to load work notes: ${commentsError.message}`);
  }

  const requestNumber = `REQ-${String(task.request_number).padStart(4, "0")}`;

  const formatDate = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat("en-US", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(value))
      : "Not available";

  const priorityColors: Record<string, string> = {
    Low: "bg-slate-100 text-slate-700",
    Medium: "bg-blue-100 text-blue-700",
    High: "bg-orange-100 text-orange-700",
    Urgent: "bg-red-100 text-red-700",
  };

  const statusColors: Record<string, string> = {
    Pending: "bg-amber-100 text-amber-700",
    "In Progress": "bg-blue-100 text-blue-700",
    Resolved: "bg-emerald-100 text-emerald-700",
    Cancelled: "bg-slate-100 text-slate-700",
  };

  return (
    <main className="min-h-screen bg-[#F5F7FA] p-5 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-7">

        <Link
          href="/technician"
          className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-800"
        >
          <ArrowLeft size={17} />
          Back to My Tasks
        </Link>

        <header>
          <p className="text-sm font-medium text-teal-600">
            FixFlow / Technician Workspace / {requestNumber}
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold text-slate-900">
              {task.title}
            </h1>

            <span
              className={`rounded-full px-3 py-1 text-sm font-semibold ${
                statusColors[task.status] ?? "bg-slate-100 text-slate-700"
              }`}
            >
              {task.status}
            </span>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            {requestNumber}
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
                priorityColors[task.priority] ?? "bg-slate-100 text-slate-700"
              }`}
            >
              {task.priority}
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <ClipboardList size={17} />
              Category
            </div>

            <p className="mt-3 font-semibold text-slate-900">
              {task.category}
            </p>
          </div>
        </section>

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
                {task.description}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                <MapPin size={17} />
                Location
              </div>

              <p className="mt-2 text-sm text-slate-800">
                {task.location}
              </p>
            </div>
          </div>
        </section>
        <UpdateTaskStatus
            requestId={task.id}
            currentStatus={task.status}
        />

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">
            Task Timeline
          </h2>

          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-1 text-teal-600" size={18} />
              <div>
                <p className="text-sm font-medium text-slate-800">
                  Request Created
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {formatDate(task.created_at)}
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
                  {formatDate(task.updated_at)}
                </p>
              </div>
            </div>

            {task.resolved_at && (
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-1 text-emerald-600" size={18} />
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    Resolved
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {formatDate(task.resolved_at)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <MessageSquare size={19} className="text-teal-600" />
            <h2 className="font-semibold text-slate-900">
              Work Notes
            </h2>
          </div>

          <div className="mt-5 space-y-4">
            {comments && comments.length > 0 ? (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-lg border border-slate-100 bg-slate-50 p-4"
                >
                  <p className="text-sm font-medium text-slate-800">
                    {comment.author_id === user.id
                      ? profile.full_name
                      : comment.author_id === task.requester_id
                        ? "Requester"
                        : "Team member"}
                  </p>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                    {comment.content}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {formatDate(comment.created_at)}
                  </p>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-sm text-slate-500">
                No work notes have been added yet.
              </p>
            )}
          </div>
          <AddWorkNote requestId={task.id} />
        </section>

      </div>
    </main>
  );
}
