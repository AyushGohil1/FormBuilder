import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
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
            include: {
                questions: {
                    include: {
                        options: true,
                    },
                    orderBy: {
                        order: "asc",
                    },
                },
            },
        });

        if (!form || form.ownerId !== userId) {
            return NextResponse.json({ error: "Not found" }, { status: 404 });
        }

        // Get all responses
        const responses = await prisma.response.findMany({
            where: {
                formId: id,
            },
            include: {
                user: {
                    select: {
                        email: true,
                    },
                },
                answers: {
                    include: {
                        question: true,
                        selectedOption: true,
                        selectedOptions: {
                            include: {
                                option: true,
                            },
                        },
                    },
                },
            },
            orderBy: {
                createdAt: "asc",
            },
        });

        // Build CSV
        const headers = ["Submitted At", "Respondent Email"];
        if (form.isQuizEnabled) {
            headers.push("Score");
        }
        form.questions.forEach((q) => {
            headers.push(q.prompt);
        });

        const rows: string[][] = [];

        responses.forEach((response) => {
            const row: string[] = [
                new Date(response.createdAt).toISOString(),
                response.user?.email || "Anonymous",
            ];

            if (form.isQuizEnabled) {
                row.push(response.score !== null ? response.score.toString() : "");
            }

            form.questions.forEach((question) => {
                const answer = response.answers.find((a) => a.questionId === question.id);
                let value = "";

                if (answer) {
                    if (question.type === "SHORT_TEXT" || question.type === "LONG_TEXT") {
                        value = answer.text || "";
                    } else if (
                        question.type === "MULTIPLE_CHOICE" ||
                        question.type === "DROPDOWN"
                    ) {
                        value = answer.selectedOption?.label || "";
                    } else if (question.type === "CHECKBOX") {
                        value = answer.selectedOptions
                            .map((ao) => ao.option.label)
                            .join("; ");
                    }
                }

                // Escape CSV values
                if (value.includes(",") || value.includes('"') || value.includes("\n")) {
                    value = `"${value.replace(/"/g, '""')}"`;
                }

                row.push(value);
            });

            rows.push(row);
        });

        // Combine headers and rows
        const csvLines = [headers.join(","), ...rows.map((row) => row.join(","))];
        const csv = csvLines.join("\n");

        return new NextResponse(csv, {
            headers: {
                "Content-Type": "text/csv",
                "Content-Disposition": `attachment; filename="${form.title.replace(/[^a-z0-9]/gi, "_")}_responses.csv"`,
            },
        });
    } catch (error) {
        console.error("Error exporting CSV:", error);
        return NextResponse.json(
            { error: "Failed to export CSV" },
            { status: 500 }
        );
    }
}
