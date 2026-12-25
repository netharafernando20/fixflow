import AddRequestComment from "@/components/requester/requests/add-request-comment";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  UserRound,
  ClipboardList,
} from "lucide-react";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function RequestDetailsPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "requester") redirect("/login");

  // Only allow the requester to view their own request.
  const { data: request, error } = await supabase
    .from("maintenance_requests")
    .select("*")
    .eq("id", id)
    .eq("requester_id", user.id)
    .maybeSingle();

  if (error || !request) notFound();

  let technician = null;

  if (request.assigned_to) {
    const { data } = await supabase
      .from("profiles")
      .select("full_name, email")
      .eq("id", request.assigned_to)
      .single();

    technician = data;
  }

  const { data: comments } = await supabase
    .from("comments")
    .select("id, content, author_id, created_at")
    .eq("request_id", id)
    .order("created_at", { ascending: true });

  const authorIds = [...new Set((comments ?? []).map((c) => c.author_id))];

  const { data: authors } = authorIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, role")
        .in("id", authorIds)
    : { data: [] };

  const authorMap = new Map(
    (authors ?? []).map((author) => [author.id, author])
  );

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(date));

  const statusStyles: Record<string, string> = {
    Pending: "bg-amber-100 text-amber-700",
    "In Progress": "bg-blue-100 text-blue-700",
    Resolved: "bg-emerald-100 text-emerald-700",
    Cancelled: "bg-slate-100 text-slate-600",
  };

  const priorityStyles: Record<string, string> = {
    Low: "bg-slate-100 text-slate-600",
    Medium: "bg-amber-100 text-amber-700",
    High: "bg-orange-100 text-orange-700",
    Urgent: "bg-red-100 text-red-700",
  };

  return (
    <main className="min-h-screen bg-[#F5F7FA] px-5 py-8 text-slate-800 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6">

        <Link
          href="/requester"
          className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-800"
        >
          <ArrowLeft size={17} />
          Back to My Requests
        </Link>

        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-teal-600">
              FixFlow / Requester Workspace / REQ-
              {String(request.request_number).padStart(4, "0")}
            </p>

            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              {request.title}
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              REQ-{String(request.request_number).padStart(4, "0")}
            </p>
          </div>

          <span
            className={`w-fit rounded-full px-4 py-2 text-sm font-semibold ${
              statusStyles[request.status] ?? "bg-slate-100 text-slate-600"
            }`}
          >
            {request.status}
          </span>
        </header>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Priority</p>
            <span
              className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-semibold ${
                priorityStyles[request.priority] ?? ""
              }`}
            >
              {request.priority}
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Category</p>
            <p className="mt-3 font-semibold text-slate-900">
              {request.category}
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">
            Request Information
          </h2>

          <p className="mt-5 text-xs font-semibold uppercase text-slate-400">
            Description
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">
            {request.description}
          </p>

          <div className="mt-5 border-t border-slate-100 pt-5">
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <MapPin size={16} />
              Location
            </p>
            <p className="mt-2 text-sm font-medium">
              {request.location}
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">
            Assigned Technician
          </h2>

          {technician ? (
            <div className="mt-4 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                <UserRound size={21} />
              </div>
              <div>
                <p className="font-medium text-slate-800">
                  {technician.full_name}
                </p>
                <p className="text-sm text-slate-500">
                  {technician.email}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-500">
              A technician has not been assigned yet.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <ClipboardList size={19} />
            Request Timeline
          </h2>

          <div className="mt-5 space-y-5">
            <div className="flex gap-3">
              <CalendarDays className="mt-1 text-teal-600" size={18} />
              <div>
                <p className="text-sm font-medium">Request Created</p>
                <p className="mt-1 text-xs text-slate-500">
                  {formatDate(request.created_at)}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <CalendarDays className="mt-1 text-teal-600" size={18} />
              <div>
                <p className="text-sm font-medium">Last Updated</p>
                <p className="mt-1 text-xs text-slate-500">
                  {formatDate(request.updated_at)}
                </p>
              </div>
            </div>

            {request.resolved_at && (
              <div className="flex gap-3">
                <CalendarDays className="mt-1 text-emerald-600" size={18} />
                <div>
                  <p className="text-sm font-medium">Resolved</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDate(request.resolved_at)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">Work Notes & Updates</h2>

          {comments && comments.length > 0 ? (
            <div className="mt-5 space-y-4">
              {comments.map((comment) => {
                const author = authorMap.get(comment.author_id);

                return (
                  <div
                    key={comment.id}
                    className="rounded-lg bg-slate-50 p-4"
                  >
                    <p className="text-sm font-semibold text-slate-800">
                      {author?.full_name ?? "User"}
                      {author?.role === "technician" && (
                        <span className="ml-2 text-xs font-normal text-teal-700">
                          Technician
                        </span>
                      )}
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                      {comment.content}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      {formatDate(comment.created_at)}
                    </p>
                  </div>
                );
              })}
            </div>
                    ) : (
            <p className="mt-4 text-sm text-slate-500">
              No updates have been added yet.
            </p>
          )}

          <AddRequestComment requestId={request.id} />
        </section>

        <footer className="pb-4 text-center text-xs text-slate-400">
          © 2026 FixFlow. Maintenance management made simple.
        </footer>
      </div>
    </main>
  );
}
