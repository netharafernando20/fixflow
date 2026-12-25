
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const validStatuses = ["Pending", "In Progress", "Resolved", "Cancelled"];
const validPriorities = ["Low", "Medium", "High", "Urgent"];
const validCategories = [
  "Plumbing",
  "Electrical",
  "Carpentry",
  "HVAC",
  "Cleaning",
  "Other",
];

export async function GET(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== "admin") {
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 }
      );
    }

    const searchParams = new URL(request.url).searchParams;

    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const category = searchParams.get("category");
    const priority = searchParams.get("priority");
    const status = searchParams.get("status");

    const isValidDate = (value: string | null) =>
      !value || (
        /^\d{4}-\d{2}-\d{2}$/.test(value) &&
        !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) &&
        new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value
      );

    if (
      !isValidDate(startDate) ||
      !isValidDate(endDate) ||
      (startDate && endDate && startDate > endDate) ||
      (category && category !== "All" && !validCategories.includes(category)) ||
      (priority && priority !== "All" && !validPriorities.includes(priority)) ||
      (status && status !== "All" && !validStatuses.includes(status))
    ) {
      return NextResponse.json(
        { error: "Invalid report filters." },
        { status: 400 }
      );
    }

    let query = supabase
      .from("maintenance_requests")
      .select(
        "id, request_number, title, category, priority, status, created_at, resolved_at"
      )
      .order("created_at", { ascending: false });

    if (startDate) {
      query = query.gte(
        "created_at",
        new Date(`${startDate}T00:00:00.000Z`).toISOString()
      );
    }

    if (endDate) {
      query = query.lte(
        "created_at",
        new Date(`${endDate}T23:59:59.999Z`).toISOString()
      );
    }

    if (category && category !== "All") {
      query = query.eq("category", category);
    }

    if (priority && priority !== "All") {
      query = query.eq("priority", priority);
    }

    if (status && status !== "All") {
      query = query.eq("status", status);
    }

    const { data: requests, error } = await query;

    if (error) {
      console.error("Reports query error:", error);
      return NextResponse.json(
        { error: "Unable to retrieve report data." },
        { status: 500 }
      );
    }

    const allRequests = requests ?? [];

    const count = (field: "status" | "priority", value: string) =>
      allRequests.filter((request) => request[field] === value).length;

    const resolvedRequests = allRequests.filter(
      (request) => request.status === "Resolved" && request.resolved_at
    );

    const averageResolutionHours =
      resolvedRequests.length > 0
        ? Number(
            (
              resolvedRequests.reduce((sum, request) => {
                return (
                  sum +
                  (new Date(request.resolved_at!).getTime() -
                    new Date(request.created_at).getTime()) /
                    3600000
                );
              }, 0) / resolvedRequests.length
            ).toFixed(1)
          )
        : 0;

    const categoryCounts = allRequests.reduce<Record<string, number>>(
      (counts, request) => {
        counts[request.category] = (counts[request.category] ?? 0) + 1;
        return counts;
      },
      {}
    );

    const monthlyCounts = allRequests.reduce<Record<string, number>>(
      (counts, request) => {
        const month = request.created_at.slice(0, 7);
        counts[month] = (counts[month] ?? 0) + 1;
        return counts;
      },
      {}
    );

    return NextResponse.json({
      stats: {
        total: allRequests.length,
        pending: count("status", "Pending"),
        inProgress: count("status", "In Progress"),
        resolved: count("status", "Resolved"),
        cancelled: count("status", "Cancelled"),
        urgent: count("priority", "Urgent"),
        high: count("priority", "High"),
        medium: count("priority", "Medium"),
        low: count("priority", "Low"),
        averageResolutionHours,
      },

      categories: Object.entries(categoryCounts).map(([name, total]) => ({
        name,
        count: total,
      })),

      monthly: Object.entries(monthlyCounts)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, total]) => ({ month, count: total })),

      recentRequests: allRequests.slice(0, 10).map((request) => ({
        requestNumber: `REQ-${String(request.request_number).padStart(4, "0")}`,
        title: request.title,
        category: request.category,
        priority: request.priority,
        status: request.status,
        createdAt: request.created_at,
      })),

      exportRequests: allRequests.map((request) => ({
        requestNumber: `REQ-${String(request.request_number).padStart(4, "0")}`,
        title: request.title,
        category: request.category,
        priority: request.priority,
        status: request.status,
        createdAt: request.created_at,
      })),
    });
  } catch (error) {
    console.error("Reports API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
