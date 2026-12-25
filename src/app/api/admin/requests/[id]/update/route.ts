
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const validPriorities = ["Low", "Medium", "High", "Urgent"];
const validStatuses = [
  "Pending",
  "In Progress",
  "Resolved",
  "Cancelled",
];

export async function PATCH(
  request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
  return NextResponse.json(
    { error: "Invalid request ID." },
    { status: 400 }
  );
}
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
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

    type UpdateBody = {
  priority?: unknown;
  status?: unknown;
};

let body: UpdateBody;

try {
  body = await request.json();
} catch {
  return NextResponse.json(
    { error: "Invalid request body." },
    { status: 400 }
  );
}

if (!body || typeof body !== "object" || Array.isArray(body)) {
  return NextResponse.json(
    { error: "Invalid request body." },
    { status: 400 }
  );
}

    const hasPriority = Object.hasOwn(body, "priority");
    const hasStatus = Object.hasOwn(body, "status");

    if (!hasPriority && !hasStatus) {
      return NextResponse.json(
        { error: "No changes were provided." },
        { status: 400 }
      );
    }

    if (
  hasPriority &&
  (typeof body.priority !== "string" ||
    !validPriorities.includes(body.priority))
) {
      return NextResponse.json(
        { error: "Invalid priority." },
        { status: 400 }
      );
    }

    if (
  hasStatus &&
  (typeof body.status !== "string" ||
    !validStatuses.includes(body.status))
) {
      return NextResponse.json(
        { error: "Invalid status." },
        { status: 400 }
      );
    }

    // Retrieve existing request information.
    const { data: existingRequest, error: lookupError } =
      await supabase
        .from("maintenance_requests")
        .select(
          "id, request_number, title, requester_id, status, priority"
        )
        .eq("id", id)
        .maybeSingle();

    if (lookupError || !existingRequest) {
      return NextResponse.json(
        { error: "Maintenance request not found." },
        { status: 404 }
      );
    }

    const updates: {
      priority?: string;
      status?: string;
      updated_at: string;
      resolved_at?: string | null;
    } = {
      updated_at: new Date().toISOString(),
    };

    if (hasPriority && typeof body.priority === "string") {
  updates.priority = body.priority;
}

if (hasStatus && typeof body.status === "string") {
  updates.status = body.status;

  if (body.status === "Resolved") {
    updates.resolved_at =
      existingRequest.status === "Resolved"
        ? undefined
        : new Date().toISOString();
  } else {
    updates.resolved_at = null;
  }
}
    // Update maintenance request.
    const { data: updatedRequest, error: updateError } =
  await supabaseAdmin
    .from("maintenance_requests")
    .update(updates)
        .eq("id", id)
        .select("id, priority, status, updated_at, resolved_at")
        .single();

    if (updateError || !updatedRequest) {
      console.error("Admin request update error:", updateError);

      return NextResponse.json(
        { error: "Unable to update maintenance request." },
        { status: 500 }
      );
    }

    // Identify actual changes.
    const changes: Record<
      string,
      { from: string; to: string }
    > = {};

    if (existingRequest.priority !== updatedRequest.priority) {
      changes.priority = {
        from: existingRequest.priority,
        to: updatedRequest.priority,
      };
    }

    if (existingRequest.status !== updatedRequest.status) {
      changes.status = {
        from: existingRequest.status,
        to: updatedRequest.status,
      };
    }

    if (Object.keys(changes).length > 0) {
      // Record activity.
      const { error: activityError } = await supabaseAdmin
        .from("activity_logs")
        .insert({
          actor_id: user.id,
          request_id: id,
          action: "request_updated",
          details: { changes },
        });

      if (activityError) {
        console.error("Activity log insertion error:", activityError);
      }

      // Notify the requester.
      const requestNumber = `REQ-${String(
        existingRequest.request_number
      ).padStart(4, "0")}`;

      const changeMessages: string[] = [];

      if (changes.status) {
        changeMessages.push(
          `Status changed from ${changes.status.from} to ${changes.status.to}`
        );
      }

      if (changes.priority) {
        changeMessages.push(
          `Priority changed from ${changes.priority.from} to ${changes.priority.to}`
        );
      }

      const { error: notificationError } = await supabaseAdmin
        .from("notifications")
        .insert({
          recipient_id: existingRequest.requester_id,
          actor_id: user.id,
          request_id: id,
          type: "request_updated",
          title: "Your maintenance request was updated",
          message: `${requestNumber}: ${changeMessages.join(". ")}.`,
          link: `/requester/requests/${id}`,
        });

      if (notificationError) {
        console.error(
          "Requester notification error:",
          notificationError
        );
      }
    }

    return NextResponse.json({
      message: "Request updated successfully.",
      request: updatedRequest,
    });
  } catch (error) {
    console.error("Admin request update API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
