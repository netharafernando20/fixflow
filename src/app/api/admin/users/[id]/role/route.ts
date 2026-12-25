
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

const VALID_ROLES = ["admin", "technician", "requester"] as const;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verify the logged-in user.
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be logged in." },
        { status: 401 }
      );
    }

    // Verify administrator access.
    const { data: currentProfile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || currentProfile?.role !== "admin") {
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 }
      );
    }

    const { id } = await params;

    // Prevent administrators from changing their own role.
    if (id === user.id) {
      return NextResponse.json(
        { error: "You cannot change your own administrator role." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const newRole = body.role;

    if (
      typeof newRole !== "string" ||
      !VALID_ROLES.includes(newRole as (typeof VALID_ROLES)[number])
    ) {
      return NextResponse.json(
        { error: "Please select a valid user role." },
        { status: 400 }
      );
    }

    // Retrieve the target user's current role.
    const { data: targetUser, error: targetError } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, email, role")
      .eq("id", id)
      .maybeSingle();

    if (targetError || !targetUser) {
  console.error("Target user lookup failed:", {
    id,
    error: targetError?.message,
    code: targetError?.code,
    details: targetError?.details,
  });

  return NextResponse.json(
    {
      error: targetError?.message || "User not found.",
      code: targetError?.code,
    },
    { status: 404 }
  );
}

    if (targetUser.role === newRole) {
      return NextResponse.json({
        message: "The user already has this role.",
        user: targetUser,
      });
    }

    // Never allow the system to have zero administrators.
    if (targetUser.role === "admin" && newRole !== "admin") {
      const { count, error: countError } = await supabaseAdmin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "admin");

      if (countError) {
        return NextResponse.json(
          { error: "Unable to verify the administrator count." },
          { status: 500 }
        );
      }

      if ((count ?? 0) <= 1) {
        return NextResponse.json(
          { error: "At least one administrator must remain." },
          { status: 409 }
        );
      }
    }

    // Update the user's role.
    const { data: updatedUser, error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ role: newRole })
      .eq("id", id)
      .select("id, full_name, email, role")
      .single();

    if (updateError) {
      console.error("Role update error:", updateError);

      return NextResponse.json(
        { error: "Unable to update the user's role." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: "User role updated successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("User role update error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
