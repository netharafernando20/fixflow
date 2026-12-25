
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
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

    // Verify authenticated user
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

    // Verify administrator role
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

    let body: Record<string, unknown>;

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

const technicianId = body.technicianId;

    if (
      technicianId !== null &&
      (typeof technicianId !== "string" || !technicianId.trim())
    ) {
      return NextResponse.json(
        { error: "Invalid technician selection." },
        { status: 400 }
      );
    }

    // Verify selected technician
    if (technicianId) {
      const { data: technician, error: technicianError } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", technicianId)
        .eq("role", "technician")
        .maybeSingle();

      if (technicianError || !technician) {
        return NextResponse.json(
          { error: "Selected technician was not found." },
          { status: 400 }
        );
      }
    }

    // Retrieve current assignment and request information
    const { data: existingRequest, error: lookupError } = await supabase
      .from("maintenance_requests")
      .select("id, request_number, title, assigned_to, requester_id")
      .eq("id", id)
      .maybeSingle();

    if (lookupError || !existingRequest) {
      return NextResponse.json(
        { error: "Maintenance request not found." },
        { status: 404 }
      );
    }

    // Update assignment using the admin client.
// Administrator authorization was verified above.
const { data: updatedRequest, error: updateError } =
  await supabaseAdmin
    .from("maintenance_requests")
    .update({
      assigned_to: technicianId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id, assigned_to")
    .single();
    if (updateError || !updatedRequest) {
      console.error("Technician assignment error:", updateError);

      return NextResponse.json(
        { error: updateError?.message ?? "Unable to update request." },
        { status: 500 }
      );
    }

    const assignmentChanged =
      existingRequest.assigned_to !== updatedRequest.assigned_to;

    if (assignmentChanged) {
      // Record activity
      const action = !existingRequest.assigned_to
        ? "technician_assigned"
        : !updatedRequest.assigned_to
          ? "technician_unassigned"
          : "technician_reassigned";

      const { error: activityError } = await supabaseAdmin
  .from("activity_logs")
  .insert({
          actor_id: user.id,
          request_id: id,
          action,
          details: {
            previous_technician_id: existingRequest.assigned_to,
            new_technician_id: updatedRequest.assigned_to,
          },
        });

      if (activityError) {
        console.error("Assignment activity log error:", activityError);
      }

      // Notify the newly assigned technician
      if (updatedRequest.assigned_to) {
        const requestNumber = `REQ-${String(
          existingRequest.request_number
        ).padStart(4, "0")}`;

        const { error: notificationError } = await supabaseAdmin
          .from("notifications")
          .insert({
            recipient_id: updatedRequest.assigned_to,
            actor_id: user.id,
            request_id: id,
            type: "task_assigned",
            title: "New maintenance task assigned",
            message: `${requestNumber}: ${existingRequest.title} has been assigned to you.`,
            link: `/technician/requests/${id}`,
          });

        if (notificationError) {
          console.error(
            "Assignment notification error:",
            notificationError
          );
        }
        // Notify the requester about the technician assignment
const { data: assignedTechnician, error: assignedTechnicianError } =
  await supabaseAdmin
    .from("profiles")
    .select("full_name")
    .eq("id", updatedRequest.assigned_to)
    .single();

if (assignedTechnicianError || !assignedTechnician) {
  console.error(
    "Assigned technician lookup error:",
    assignedTechnicianError
  );
} else {
  const { error: requesterNotificationError } = await supabaseAdmin
    .from("notifications")
    .insert({
      recipient_id: existingRequest.requester_id,
      actor_id: user.id,
      request_id: id,
      type: "technician_assigned",
      title: "Technician assigned to your request",
      message: `${requestNumber}: ${existingRequest.title} has been assigned to ${assignedTechnician.full_name}.`,
      link: `/requester/requests/${id}`,
    });

  if (requesterNotificationError) {
    console.error(
      "Requester assignment notification error:",
      requesterNotificationError
    );
  }
}
      }
    }

    return NextResponse.json({
      message: technicianId
        ? "Technician assigned successfully."
        : "Technician assignment removed.",
      request: updatedRequest,
    });
  } catch (error) {
    console.error("Assignment API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
