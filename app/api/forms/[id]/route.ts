import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { QuestionType } from "@prisma/client";

// Update form settings
export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireAuth();
        const userId = session.user.id;
        const { id } = await params;

        const body = await request.json();

        // Verify ownership
        const form = await prisma.form.findUnique({
            where: { id },
        });

        if (!form || form.ownerId !== userId) {
            return NextResponse.json({ error: "Not found" }, { status: 404 });
        }

        // Update form
        const updated = await prisma.form.update({
            where: { id },
            data: {
                title: body.title,
                description: body.description,
                isPublished: body.isPublished,
                allowSingleSubmission: body.allowSingleSubmission,
                isClosed: body.isClosed,
                isQuizEnabled: body.isQuizEnabled,
            },
        });

        return NextResponse.json(updated);
    } catch (error) {
        console.error("Error updating form:", error);
        return NextResponse.json(
            { error: "Failed to update form" },
            { status: 500 }
        );
    }
}

// Delete form
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireAuth();
        const userId = session.user.id;
        const { id } = await params;

        // Verify ownership
        const form = await prisma.form.findUnique({
            where: { id },
        });

        if (!form || form.ownerId !== userId) {
            return NextResponse.json({ error: "Not found" }, { status: 404 });
        }

        await prisma.form.delete({
            where: { id },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting form:", error);
        return NextResponse.json(
            { error: "Failed to delete form" },
            { status: 500 }
        );
    }
}
