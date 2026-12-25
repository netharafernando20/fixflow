
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, Search, ChevronLeft, ChevronRight, X } from "lucide-react";

type Request = {
  id: string;
  number: string;
  title: string;
  category: string;
  location: string;
  requester: string;
  technician: string;
  priority: string;
  status: string;
  date: string;
};

export default function RequestsTable({
  requests,
}: {
  requests: Request[];
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [priority, setPriority] = useState("All");
  const [category, setCategory] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);

  const pageSize = 10;

  const categories = useMemo(
    () => [...new Set(requests.map((r) => r.category))].sort(),
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();

    return requests.filter((request) => {
      const matchesSearch =
        !query ||
        [
          request.number,
          request.title,
          request.requester,
          request.technician,
          request.location,
        ].some((value) => value.toLowerCase().includes(query));

      const matchesStatus =
        status === "All" || request.status === status;

      const matchesPriority =
        priority === "All" || request.priority === priority;

      const matchesCategory =
        category === "All" || request.category === category;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority &&
        matchesCategory
      );
    });
  }, [requests, search, status, priority, category]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRequests.length / pageSize)
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedRequests = filteredRequests.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const hasActiveFilters =
    search !== "" ||
    status !== "All" ||
    priority !== "All" ||
    category !== "All";

  function resetFilters() {
    setSearch("");
    setStatus("All");
    setPriority("All");
    setCategory("All");
    setCurrentPage(1);
  }

  const selectClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100";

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
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <h2 className="font-semibold text-slate-900">
          All Maintenance Requests
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Search, filter and manage all maintenance requests.
        </p>
      </div>

      <div className="space-y-4 border-b border-slate-100 p-5">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by request number, title, requester, technician or location..."
            className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setCurrentPage(1);
            }}
            className={selectClass}
            aria-label="Filter by status"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setCurrentPage(1);
            }}
            className={selectClass}
            aria-label="Filter by priority"
          >
            <option value="All">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setCurrentPage(1);
            }}
            className={selectClass}
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            Showing{" "}
            <span className="font-semibold text-slate-800">
              {filteredRequests.length === 0
                ? 0
                : (safePage - 1) * pageSize + 1}
              –{Math.min(safePage * pageSize, filteredRequests.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-800">
              {filteredRequests.length}
            </span>{" "}
            requests
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800"
            >
              <X size={15} />
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left">
          <thead className="bg-slate-50">
            <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-4">Request</th>
              <th className="px-5 py-4">Requester</th>
              <th className="px-5 py-4">Technician</th>
              <th className="px-5 py-4">Priority</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Date</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {paginatedRequests.length > 0 ? (
              paginatedRequests.map((request) => (
                <tr
                  key={request.id}
                  className="transition hover:bg-slate-50"
                >
                  <td className="px-5 py-4">
                    <Link
                      href={`/dashboard/requests/${request.id}`}
                      className="group block"
                    >
                      <p className="text-sm font-semibold text-slate-800 group-hover:text-teal-700">
                        {request.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {request.number} · {request.category}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {request.location}
                      </p>
                    </Link>
                  </td>

                  <td className="px-5 py-4 text-sm text-slate-600">
                    {request.requester}
                  </td>

                  <td className="px-5 py-4 text-sm text-slate-600">
                    {request.technician}
                  </td>

                  <td className="px-5 py-4 text-sm">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        priorityStyles[request.priority] ??
                        "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {request.priority}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-sm">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        statusStyles[request.status] ??
                        "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {request.status}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-xs text-slate-500">
                    {request.date}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-5 py-16 text-center">
                  <ClipboardList
                    className="mx-auto mb-3 text-slate-300"
                    size={38}
                  />
                  <p className="font-medium text-slate-700">
                    No matching requests found
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Try changing your search or filters.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filteredRequests.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 p-4">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={safePage === 1}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={16} />
            Previous
          </button>

          <span className="text-sm text-slate-500">
            Page {safePage} of {totalPages}
          </span>

          <button
            type="button"
            onClick={() =>
              setCurrentPage((p) => Math.min(totalPages, p + 1))
            }
            disabled={safePage === totalPages}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
