
"use client";

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from "recharts";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Download,
  RefreshCw,
} from "lucide-react";

type ReportRequest = {
  requestNumber: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
};

type ReportData = {
  stats: {
    total: number;
    pending: number;
    inProgress: number;
    resolved: number;
    cancelled: number;
    urgent: number;
    high: number;
    medium: number;
    low: number;
    averageResolutionHours: number;
  };
  categories: { name: string; count: number }[];
  monthly: { month: string; count: number }[];
  recentRequests: ReportRequest[];
  exportRequests: ReportRequest[];
};

type ReportFilters = {
  startDate: string;
  endDate: string;
  category: string;
  priority: string;
  status: string;
};

const COLORS = ["#0d9488", "#3b82f6", "#f59e0b", "#8b5cf6", "#ef4444"];

export default function ReportsDashboard() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState<ReportFilters>({
  startDate: "",
  endDate: "",
  category: "All",
  priority: "All",
  status: "All",
});

const [appliedFilters, setAppliedFilters] = useState<ReportFilters>({
  startDate: "",
  endDate: "",
  category: "All",
  priority: "All",
  status: "All",
});

  async function loadReports(filtersToApply = appliedFilters) {
  setLoading(true);
  setError("");

  try {
    const params = new URLSearchParams();

    Object.entries(filtersToApply).forEach(([key, value]) => {
      if (value && value !== "All") {
        params.set(key, value);
      }
    });

    const response = await fetch(
      `/api/admin/reports?${params.toString()}`
    );

    if (!response.ok) {
      throw new Error("Unable to load reports.");
    }

    const result = await response.json();
    setData(result);
  } catch (err) {
    setError(
      err instanceof Error ? err.message : "Something went wrong."
    );
  } finally {
    setLoading(false);
  }
}

useEffect(() => {
  const timeout = window.setTimeout(() => {
    void loadReports(appliedFilters);
  }, 0);

  return () => window.clearTimeout(timeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [appliedFilters]);

  function exportCSV() {
    if (!data) return;

    const rows = [
      ["Request Number", "Title", "Category", "Priority", "Status", "Created"],
      ...data.exportRequests.map((request) => [
        request.requestNumber,
        request.title,
        request.category,
        request.priority,
        request.status,
        new Date(request.createdAt).toLocaleDateString(),
      ]),
    ];

    const csv = rows
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "fixflow-reports.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return <div className="p-8 text-gray-500">Loading reports...</div>;
  }

  if (error || !data) {
    return (
      <div className="p-8">
        <p className="text-red-600">{error || "No report data available."}</p>
        <button onClick={() => loadReports(appliedFilters)} className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-white">
          Try again
        </button>
      </div>
    );
  }

  const statusData = [
    { name: "Pending", value: data.stats.pending },
    { name: "In Progress", value: data.stats.inProgress },
    { name: "Resolved", value: data.stats.resolved },
    { name: "Cancelled", value: data.stats.cancelled },
  ];

  const priorityData = [
    { name: "Urgent", count: data.stats.urgent },
    { name: "High", count: data.stats.high },
    { name: "Medium", count: data.stats.medium },
    { name: "Low", count: data.stats.low },
  ];

  const cards = [
    {
      label: "Total Requests",
      value: data.stats.total,
      icon: ClipboardList,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Pending",
      value: data.stats.pending,
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      label: "Resolved",
      value: data.stats.resolved,
      icon: CheckCircle2,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "Urgent",
      value: data.stats.urgent,
      icon: AlertTriangle,
      color: "text-red-600",
      bg: "bg-red-50",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="mx-auto max-w-7xl space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-wider text-teal-700">
              FixFlow / Workspace
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Reports & Analytics
            </h1>
            <p className="mt-2 text-slate-500">
              Monitor maintenance performance and analyze requests.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => loadReports(appliedFilters)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={16} /> Refresh
            </button>
            <button
              onClick={exportCSV}
              className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
            >
              <Download size={16} /> Export CSV
            </button>
          </div>
        </div>
        {/* REPORT FILTERS */}
<section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
  <div className="mb-5">
    <h2 className="font-semibold text-slate-900">Filter Reports</h2>
    <p className="mt-1 text-sm text-slate-500">
      Narrow down reports using dates and request details.
    </p>
  </div>

  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700">
        Start Date
      </label>
      <input
        type="date"
        value={filters.startDate}
        onChange={(e) =>
          setFilters({ ...filters, startDate: e.target.value })
        }
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
      />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700">
        End Date
      </label>
      <input
        type="date"
        value={filters.endDate}
        min={filters.startDate || undefined}
        onChange={(e) =>
          setFilters({ ...filters, endDate: e.target.value })
        }
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
      />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700">
        Category
      </label>
      <select
        value={filters.category}
        onChange={(e) =>
          setFilters({ ...filters, category: e.target.value })
        }
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
      >
        <option value="All">All Categories</option>
        <option value="Plumbing">Plumbing</option>
        <option value="Electrical">Electrical</option>
        <option value="Carpentry">Carpentry</option>
        <option value="HVAC">HVAC</option>
        <option value="Cleaning">Cleaning</option>
        <option value="Other">Other</option>
      </select>
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700">
        Priority
      </label>
      <select
        value={filters.priority}
        onChange={(e) =>
          setFilters({ ...filters, priority: e.target.value })
        }
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
      >
        <option value="All">All Priorities</option>
        <option value="Low">Low</option>
        <option value="Medium">Medium</option>
        <option value="High">High</option>
        <option value="Urgent">Urgent</option>
      </select>
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700">
        Status
      </label>
      <select
        value={filters.status}
        onChange={(e) =>
          setFilters({ ...filters, status: e.target.value })
        }
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
      >
        <option value="All">All Statuses</option>
        <option value="Pending">Pending</option>
        <option value="In Progress">In Progress</option>
        <option value="Resolved">Resolved</option>
        <option value="Cancelled">Cancelled</option>
      </select>
    </div>
  </div>

  <div className="mt-5 flex flex-wrap gap-3">
    <button
      onClick={() => setAppliedFilters(filters)}
      disabled={loading}
      className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
    >
      Apply Filters
    </button>

    <button
      onClick={() => {
        const clearedFilters: ReportFilters = {
          startDate: "",
          endDate: "",
          category: "All",
          priority: "All",
          status: "All",
        };

        setFilters(clearedFilters);
        setAppliedFilters(clearedFilters);
      }}
      disabled={loading}
      className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
    >
      Clear Filters
    </button>
  </div>
</section>

        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">{card.label}</p>
                  <div className={`rounded-xl p-3 ${card.bg}`}>
                    <Icon className={card.color} size={21} />
                  </div>
                </div>
                <p className="mt-5 text-3xl font-bold text-slate-900">
                  {card.value}
                </p>
              </div>
            );
          })}
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-semibold text-slate-900">Request Status</h2>
            <p className="mt-1 text-sm text-slate-500">Current request distribution</p>

            <div className="mt-5 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={95} label>
                    {statusData.map((entry, index) => (
                      <Cell key={entry.name} fill={COLORS[index]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-semibold text-slate-900">Priority Breakdown</h2>
            <p className="mt-1 text-sm text-slate-500">Requests by priority level</p>

            <div className="mt-5 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0d9488" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-semibold text-slate-900">Requests by Category</h2>
            <p className="mt-1 text-sm text-slate-500">Maintenance issue distribution</p>

            <div className="mt-5 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.categories}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-semibold text-slate-900">Monthly Request Trends</h2>
            <p className="mt-1 text-sm text-slate-500">Requests submitted over time</p>

            <div className="mt-5 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.monthly}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#0d9488" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Average Resolution Time</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {data.stats.averageResolutionHours} hours
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Average time taken to resolve completed requests.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Resolution Rate</p>
            <p className="mt-3 text-3xl font-bold text-emerald-600">
              {data.stats.total
                ? ((data.stats.resolved / data.stats.total) * 100).toFixed(1)
                : "0.0"}%
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Percentage of all requests currently resolved.
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-6">
            <h2 className="font-semibold text-slate-900">Recent Maintenance Requests</h2>
            <p className="mt-1 text-sm text-slate-500">Latest 10 requests</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4">Request</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Priority</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentRequests.map((request) => (
                  <tr key={request.requestNumber} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900">{request.title}</p>
                      <p className="mt-1 text-xs text-slate-500">{request.requestNumber}</p>
                    </td>
                    <td className="px-6 py-4">{request.category}</td>
                    <td className="px-6 py-4">{request.priority}</td>
                    <td className="px-6 py-4">{request.status}</td>
                    <td className="px-6 py-4">
                      {new Date(request.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
