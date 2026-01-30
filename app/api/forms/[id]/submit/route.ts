import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);
        const { id } = await params;
        const body = await request.json();
        const { answers, userId } = body;

        // Get form
        const form = await prisma.form.findUnique({
            where: { id },
            include: {
                questions: {
                    include: {
                        options: true,
                    },
                },
            },
        });

        if (!form || !form.isPublished || form.isClosed) {
            return NextResponse.json({ error: "Form not available" }, { status: 400 });
        }

        // Check single submission
        const finalUserId = userId || session?.user?.id;
        if (form.allowSingleSubmission && finalUserId) {
            const existing = await prisma.response.findFirst({
                where: {
                    formId: form.id,
                    userId: finalUserId,
                },
            });

            if (existing) {
                return NextResponse.json(
                    { error: "You have already submitted this form" },
                    { status: 400 }
                );
            }
        }

        // Validate required fields
        for (const question of form.questions) {
            if (question.required) {
                const answer = answers[question.id];
                if (
                    !answer ||
                    answer === "" ||
                    (Array.isArray(answer) && answer.length === 0)
                ) {
                    return NextResponse.json(
                        { error: `Question "${question.prompt}" is required` },
                        { status: 400 }
                    );
                }
            }
        }

        // Calculate score if quiz enabled
        let score: number | null = null;
        if (form.isQuizEnabled) {
            score = 0;
            for (const question of form.questions) {
                const answer = answers[question.id];
                let isCorrect = false;

                if (question.type === "MULTIPLE_CHOICE" || question.type === "DROPDOWN") {
                    const selectedOption = question.options.find((opt) => opt.id === answer);
                    if (selectedOption?.isCorrect) {
                        isCorrect = true;
                    }
                } else if (question.type === "CHECKBOX") {
                    const selectedOptionIds = Array.isArray(answer) ? answer : [];
                    const correctOptionIds = question.options
                        .filter((opt) => opt.isCorrect)
                        .map((opt) => opt.id);
                    if (
                        correctOptionIds.length === selectedOptionIds.length &&
                        correctOptionIds.every((id) => selectedOptionIds.includes(id))
                    ) {
                        isCorrect = true;
                    }
                }

                if (isCorrect) {
                    score += question.points;
                }
            }
        }

        // Create response and answers
        const response = await prisma.response.create({
            data: {
                formId: form.id,
                userId: finalUserId || null,
                score,
                answers: {
                    create: form.questions.map((question) => {
                        const answer = answers[question.id];
                        const answerData: any = {
                            questionId: question.id,
                        };

                        if (question.type === "SHORT_TEXT" || question.type === "LONG_TEXT") {
                            answerData.text = answer || "";
                        } else if (
                            question.type === "MULTIPLE_CHOICE" ||
                            question.type === "DROPDOWN"
                        ) {
                            answerData.selectedOptionId = answer || null;
                        } else if (question.type === "CHECKBOX") {
                            answerData.selectedOptionId = null; // Will use AnswerOption
                        }

                        return answerData;
                    }),
                },
            },
            include: {
                answers: true,
            },
        });

        // Create AnswerOption entries for checkboxes
        for (const question of form.questions) {
            if (question.type === "CHECKBOX") {
                const answer = answers[question.id];
                if (Array.isArray(answer) && answer.length > 0) {
                    const answerRecord = response.answers.find(
                        (a) => a.questionId === question.id
                    );
                    if (answerRecord) {
                        await prisma.answerOption.createMany({
                            data: answer.map((optionId: string) => ({
                                answerId: answerRecord.id,
                                optionId,
                            })),
                        });
                    }
                }
            }
        }

        return NextResponse.json({ success: true, score });
    } catch (error) {
        console.error("Error submitting form:", error);
        return NextResponse.json(
            { error: "Failed to submit form" },
            { status: 500 }
        );
    }
}
