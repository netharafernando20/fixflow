
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Play, CheckCircle } from "lucide-react";

type Props = {
  requestId: string;
  currentStatus: string;
};

export default function UpdateTaskStatus({
  requestId,
  currentStatus,
}: Props) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function updateStatus(status: string) {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/technician/requests/${requestId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to update status.");
      }

      setMessage(result.message);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="font-semibold text-slate-900">
        Update Task Status
      </h2>

      <p className="mt-2 text-sm text-slate-500">
        Update your progress as you work on this maintenance task.
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        {currentStatus === "Pending" && (
          <button
            type="button"
            onClick={() => updateStatus("In Progress")}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Play size={17} />
            )}
            Start Working
          </button>
        )}

        {currentStatus === "In Progress" && (
          <button
            type="button"
            onClick={() => updateStatus("Resolved")}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <CheckCircle size={17} />
            )}
            Mark as Resolved
          </button>
        )}

        {currentStatus === "Resolved" && (
          <p className="text-sm font-medium text-emerald-700">
            This task has been resolved.
          </p>
        )}
      </div>

      {message && (
        <p className="mt-3 text-sm text-emerald-600">{message}</p>
      )}

      {error && (
        <p className="mt-3 text-sm text-red-600">{error}</p>
      )}
    </section>
  );
}
