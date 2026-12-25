"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  Clock3,
  ClipboardList,
  Activity,
} from "lucide-react";

type ActivityItem = {
  id: string;
  actor: string;
  action: string;
  request: string;
  details: Record<string, unknown> | null;
  date: string;
};

type Props = {
  activities: ActivityItem[];
};

const actionLabels: Record<string, string> = {
  request_created: "Created a maintenance request",
  request_updated: "Updated a maintenance request",
  technician_assigned: "Assigned a technician",
  technician_reassigned: "Reassigned a technician",
  technician_unassigned: "Removed a technician assignment",
  requester_comment_added: "Added a request comment",
  work_note_added: "Added a technician work note",
  technician_status_changed: "Changed task status",
};

export default function ActivityHistory({ activities }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [page, setPage] = useState(1);

  const pageSize = 10;

  const filteredActivities = useMemo(() => {
    return activities.filter((activity) => {
      const label =
        actionLabels[activity.action] ?? activity.action.replaceAll("_", " ");

      const matchesSearch = [
        activity.actor,
        activity.action,
        label,
        activity.request,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        filter === "All" ||
        (filter === "Requests" &&
          ["request_created", "request_updated"].includes(activity.action)) ||
        (filter === "Assignments" &&
          activity.action.includes("technician_") &&
          !activity.action.includes("status_changed")) ||
        (filter === "Comments" &&
          ["requester_comment_added", "work_note_added"].includes(
            activity.action
          )) ||
        (filter === "Status Changes" &&
          activity.action === "technician_status_changed");

      return matchesSearch && matchesFilter;
    });
  }, [activities, search, filter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredActivities.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleActivities = filteredActivities.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  function formatDate(value: string) {
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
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

        <header>
          <p className="text-sm font-medium text-teal-600">
            FixFlow / Workspace
          </p>

          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Activity History
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor all recorded activities across your maintenance workspace.
          </p>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Activity size={17} />
              Total Activities
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {activities.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <ClipboardList size={17} />
              Displayed Activities
            </div>
            <p className="mt-3 text-3xl font-bold text-teal-600">
              {filteredActivities.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Clock3 size={17} />
              Current Page
            </div>
            <p className="mt-3 text-3xl font-bold text-blue-600">
              {currentPage} / {totalPages}
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row">
            <div className="flex flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
              <Search size={17} className="text-slate-400" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search activities, users or requests..."
                className="w-full text-sm outline-none"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
            >
              <option>All</option>
              <option>Requests</option>
              <option>Assignments</option>
              <option>Comments</option>
              <option>Status Changes</option>
            </select>
          </div>

          <div className="divide-y divide-slate-100">
            {visibleActivities.length > 0 ? (
              visibleActivities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex flex-col gap-3 p-5 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                      <Activity size={19} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm text-slate-800">
                        <span className="font-semibold">
                          {activity.actor}
                        </span>{" "}
                        {actionLabels[activity.action] ??
                          activity.action.replaceAll("_", " ")}
                      </p>

                      <p className="mt-1 truncate text-xs text-teal-700">
                        {activity.request}
                      </p>

                      <p className="mt-2 text-xs text-slate-400">
                        {formatDate(activity.date)}
                      </p>
                    </div>
                  </div>

                  <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                    {activity.action.replaceAll("_", " ")}
                  </span>
                </div>
              ))
            ) : (
              <div className="p-12 text-center text-sm text-slate-500">
                No matching activities found.
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Showing {filteredActivities.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
              {" "}to{" "}
              {Math.min(currentPage * pageSize, filteredActivities.length)}
              {" "}of {filteredActivities.length} activities
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm disabled:opacity-40"
              >
                Previous
              </button>

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>

        </section>
      </div>
    </main>
  );
}