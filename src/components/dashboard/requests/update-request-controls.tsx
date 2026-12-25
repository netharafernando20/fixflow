
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Priority = "Low" | "Medium" | "High" | "Urgent";
type Status = "Pending" | "In Progress" | "Resolved" | "Cancelled";

interface UpdateRequestControlsProps {
  requestId: string;
  initialPriority: Priority;
  initialStatus: Status;
}

export default function UpdateRequestControls({
  requestId,
  initialPriority,
  initialStatus,
}: UpdateRequestControlsProps) {
  const router = useRouter();

  const [priority, setPriority] = useState<Priority>(initialPriority);
  const [status, setStatus] = useState<Status>(initialStatus);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSave() {
    if (status === "Cancelled" && initialStatus !== "Cancelled") {
      const confirmed = window.confirm(
        "Are you sure you want to cancel this maintenance request?"
      );

      if (!confirmed) return;
    }

    if (priority === initialPriority && status === initialStatus) {
      setMessage("No changes to save.");
      setError("");
      return;
    }

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `/api/admin/requests/${requestId}/update`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ priority, status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update request.");
      }

      setMessage("Request updated successfully.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  const selectClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
      <div>
        <h3 className="text-base font-semibold text-gray-900">
          Manage Request
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          Update the request priority and status.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Priority
          </label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
            className={selectClass}
            disabled={loading}
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as Status)}
            className={selectClass}
            disabled={loading}
          >
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {message && (
        <p className="text-sm text-green-600">{message}</p>
      )}

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      <button
        type="button"
        onClick={handleSave}
        disabled={loading}
        className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Saving..." : "Save Changes"}
      </button>
    </div>
  );
}
