import { NextResponse } from "next/server";
import { startOAuth } from "@/lib/integrations/oauth";

export async function POST() {
  return NextResponse.json(startOAuth("google-slides"));
}

