import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const threadId = searchParams.get("threadId");

  if (!threadId) {
    return NextResponse.json({ error: "Missing threadId" }, { status: 400 });
  }

  try {
    const messages = await prisma.message.findMany({
      where: { threadId },
      orderBy: { createdAt: 'asc' }
    });

    return NextResponse.json({ messages });
  } catch (err) {
    console.error("Messaging GET Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { threadId, content, sender } = body;

    // Validate required fields
    if (!threadId || !content || !sender) {
        return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // THE FIX: Use connectOrCreate so it builds the Thread if it's missing
    const newMessage = await prisma.message.create({
      data: {
        content,
        sender,
        thread: {
            connectOrCreate: {
                where: { id: threadId },
                create: {
                    id: threadId,
                    patientId: "mock_patient_123"
                }
            }
        }
      }
    });

    console.log(`[DB SUCCESS] New message in thread ${threadId} from ${sender}`);

    return NextResponse.json({ ok: true, message: newMessage });
  } catch (err) {
    console.error("Messaging POST Error:", err);
    return NextResponse.json({ error: "Failed to save message." }, { status: 500 });
  }
}