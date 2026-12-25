"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";

type Props = {
  requestId: string;
};

export default function AddRequestComment({ requestId }: Props) {
  const router = useRouter();

  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedContent = content.trim();

    if (!trimmedContent) {
      setError("Please enter a comment.");
      return;
    }

    if (trimmedContent.length > 2000) {
      setError("Comments cannot exceed 2000 characters.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/requester/requests/${requestId}/comments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content: trimmedContent }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to add comment.");
      }

      setContent("");
      setMessage("Comment added successfully.");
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
    <form
      onSubmit={handleSubmit}
      className="mt-5 border-t border-slate-100 pt-5"
    >
      <label
        htmlFor="request-comment"
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        Add a comment
      </label>

      <textarea
        id="request-comment"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Ask a question or provide additional information..."
        rows={4}
        maxLength={2000}
        disabled={loading}
        className="w-full resize-y rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:opacity-60"
      />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          {content.length}/2000 characters
        </p>

        <button
          type="submit"
          disabled={loading || !content.trim()}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Send size={16} />
          )}
          {loading ? "Sending..." : "Send Comment"}
        </button>
      </div>

      {message && (
        <p className="mt-3 text-sm text-emerald-600">{message}</p>
      )}

      {error && (
        <p className="mt-3 text-sm text-red-600">{error}</p>
      )}
    </form>
  );
}