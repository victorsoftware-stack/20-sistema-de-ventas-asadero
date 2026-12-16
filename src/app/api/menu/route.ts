import { NextResponse } from "next/server";
import { getPublicMenu } from "@/services/menu-service";
import { handleApiError } from "@/lib/security/http";

export async function GET() {
  try {
    const data = await getPublicMenu(false);
    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error);
  }
}
