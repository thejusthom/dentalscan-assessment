import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Fetch notifications for a given user
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");

  if (!userId) {
    return NextResponse.json({ error: "Missing userId" }, { status: 400 });
  }

  try {
    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ notifications });
  } catch (err) {
    console.error("Notification GET error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Create a notification when a scan finishes
export async function POST(req: Request) {
  try {
    const { scanId, status, userId } = await req.json();

    if (status !== "completed") {
      return NextResponse.json({ ok: true });
    }

    const notification = await prisma.notification.create({
      data: {
        userId: userId || "anonymous_patient",
        title: "New Scan Uploaded",
        message: `Scan ${scanId} completed and is ready for review.`,
        read: false,
      },
    });

    console.log(`[notify] created for scan ${scanId}`);
    return NextResponse.json({ ok: true, notification });
  } catch (err) {
    console.error("Notification POST error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Toggle read/unread on a single notification
export async function PATCH(req: Request) {
  try {
    const { notificationId, read } = await req.json();

    if (!notificationId || typeof read !== "boolean") {
      return NextResponse.json(
        { error: "Need notificationId (string) and read (boolean)" },
        { status: 400 }
      );
    }

    const updated = await prisma.notification.update({
      where: { id: notificationId },
      data: { read },
    });

    return NextResponse.json({ ok: true, notification: updated });
  } catch (err: any) {
    // Prisma throws P2025 when the record doesn't exist
    if (err?.code === "P2025") {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }
    console.error("Notification PATCH error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}