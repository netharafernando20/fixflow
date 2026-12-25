
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

const allowedCategories = [
  "Plumbing",
  "Electrical",
  "Carpentry",
  "HVAC",
  "Cleaning",
  "Other",
];

const allowedPriorities = ["Low", "Medium", "High", "Urgent"];

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    // 1. Verify authenticated user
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

    // 2. Verify requester role
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== "requester") {
      return NextResponse.json(
        { error: "Requester access required." },
        { status: 403 }
      );
    }

    // 3. Read and validate submitted data
    const body = await request.json();

    const title =
      typeof body.title === "string" ? body.title.trim() : "";

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    const category = body.category;
    const priority = body.priority;
    const location =
      typeof body.location === "string" ? body.location.trim() : "";

    if (!title || title.length > 150) {
      return NextResponse.json(
        { error: "Title is required and must not exceed 150 characters." },
        { status: 400 }
      );
    }

    if (!description) {
      return NextResponse.json(
        { error: "Please provide a description." },
        { status: 400 }
      );
    }

    if (!allowedCategories.includes(category)) {
      return NextResponse.json(
        { error: "Please select a valid category." },
        { status: 400 }
      );
    }

    if (!allowedPriorities.includes(priority)) {
      return NextResponse.json(
        { error: "Please select a valid priority." },
        { status: 400 }
      );
    }

    if (!location) {
      return NextResponse.json(
        { error: "Location is required." },
        { status: 400 }
      );
    }

    // 4. Create request using the authenticated user's ID
    const { data: newRequest, error: insertError } = await supabase
      .from("maintenance_requests")
      .insert({
        title,
        description,
        category,
        priority,
        location,
        requester_id: user.id,
        // status and assigned_to use database defaults/null
      })
      .select("id, request_number, title, status, created_at")
      .single();

    if (insertError || !newRequest) {
      console.error("Request creation error:", insertError);

      return NextResponse.json(
        { error: "Unable to create maintenance request." },
        { status: 500 }
      );
    }
    // 5. Record request creation in the activity log
const { error: activityError } = await supabaseAdmin
  .from("activity_logs")
  .insert({
    actor_id: user.id,
    request_id: newRequest.id,
    action: "request_created",
    details: {
      request_number: newRequest.request_number,
      title: newRequest.title,
    },
  });

if (activityError) {
  console.error("Activity logging error:", activityError);
}
// 6. Notify all administrators about the new request
const { data: admins, error: adminsError } = await supabaseAdmin
  .from("profiles")
  .select("id")
  .eq("role", "admin");

if (adminsError) {
  console.error("Admin notification lookup error:", adminsError);
} else if (admins && admins.length > 0) {
  const requestNumber = `REQ-${String(
    newRequest.request_number
  ).padStart(4, "0")}`;

  const { error: notificationError } = await supabaseAdmin
    .from("notifications")
    .insert(
      admins.map((admin) => ({
        recipient_id: admin.id,
        actor_id: user.id,
        request_id: newRequest.id,
        type: "new_request",
        title: "New maintenance request submitted",
        message: `${requestNumber}: ${newRequest.title} has been submitted.`,
        link: `/dashboard/requests/${newRequest.id}`,
      }))
    );

  if (notificationError) {
    console.error("Admin notification error:", notificationError);
  }
}

    return NextResponse.json(
      {
        message: "Maintenance request submitted successfully.",
        request: newRequest,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Requester API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
