"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { QuestionType, Form, Question, Option } from "@prisma/client";
import Link from "next/link";

type FormWithQuestions = Form & {
    questions: (Question & {
        options: Option[];
    })[];
};

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
    { value: "SHORT_TEXT", label: "Short Text" },
    { value: "LONG_TEXT", label: "Long Text" },
    { value: "MULTIPLE_CHOICE", label: "Multiple Choice" },
    { value: "CHECKBOX", label: "Checkbox" },
    { value: "DROPDOWN", label: "Dropdown" },
];

export default function FormEditorClient({ form: initialForm }: { form: FormWithQuestions }) {
    const router = useRouter();
    const [form, setForm] = useState(initialForm);
    const [saving, setSaving] = useState(false);
    const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);

    const updateForm = async (updates: Partial<Form>) => {
        setSaving(true);
        try {
            const res = await fetch(`/api/forms/${form.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updates),
            });
            if (res.ok) {
                const updated = await res.json();
                setForm({ ...form, ...updated });
            }
        } catch (error) {
            console.error("Error updating form:", error);
        } finally {
            setSaving(false);
        }
    };

    const addQuestion = async (type: QuestionType) => {
        try {
            const res = await fetch("/api/questions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    formId: form.id,
                    type,
                    prompt: "New Question",
                    required: false,
                }),
            });
            if (res.ok) {
                const newQuestion = await res.json();
                // Add the new question to state with empty options array
                setForm({
                    ...form,
                    questions: [...form.questions, { ...newQuestion, options: [] }],
                });
                setSelectedQuestionId(newQuestion.id);
            }
        } catch (error) {
            console.error("Error adding question:", error);
        }
    };

    const updateQuestion = async (questionId: string, updates: Partial<Question>) => {
        try {
            const res = await fetch(`/api/questions/${questionId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updates),
            });
            if (res.ok) {
                const updated = await res.json();
                // Update the question in state
                setForm({
                    ...form,
                    questions: form.questions.map((q) =>
                        q.id === questionId ? { ...q, ...updated } : q
                    ),
                });
            }
        } catch (error) {
            console.error("Error updating question:", error);
        }
    };

    const deleteQuestion = async (questionId: string) => {
        if (!confirm("Delete this question?")) return;
        try {
            const res = await fetch(`/api/questions/${questionId}`, {
                method: "DELETE",
            });
            if (res.ok) {
                // Remove the question from state
                setForm({
                    ...form,
                    questions: form.questions.filter((q) => q.id !== questionId),
                });
                if (selectedQuestionId === questionId) {
                    setSelectedQuestionId(null);
                }
            }
        } catch (error) {
            console.error("Error deleting question:", error);
        }
    };

    const reorderQuestion = async (questionId: string, direction: "up" | "down") => {
        const index = form.questions.findIndex((q) => q.id === questionId);
        if (index === -1) return;

        const newQuestions = [...form.questions];
        if (direction === "up" && index > 0) {
            [newQuestions[index - 1], newQuestions[index]] = [
                newQuestions[index],
                newQuestions[index - 1],
            ];
        } else if (direction === "down" && index < form.questions.length - 1) {
            [newQuestions[index], newQuestions[index + 1]] = [
                newQuestions[index + 1],
                newQuestions[index],
            ];
        } else {
            return; // No change needed
        }

        // Update state optimistically
        setForm({ ...form, questions: newQuestions });

        // Then sync with server
        try {
            const res = await fetch(`/api/questions/${questionId}/reorder`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ direction }),
            });
            if (!res.ok) {
                // Revert on error
                router.refresh();
            }
        } catch (error) {
            console.error("Error reordering question:", error);
            router.refresh();
        }
    };

    const addOption = async (questionId: string) => {
        try {
            const res = await fetch("/api/options", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    questionId,
                    label: "New Option",
                }),
            });
            if (res.ok) {
                const newOption = await res.json();
                // Add the option to the question in state
                setForm({
                    ...form,
                    questions: form.questions.map((q) =>
                        q.id === questionId
                            ? { ...q, options: [...q.options, newOption] }
                            : q
                    ),
                });
            }
        } catch (error) {
            console.error("Error adding option:", error);
        }
    };

    const updateOption = async (optionId: string, updates: Partial<Option>) => {
        try {
            const res = await fetch(`/api/options/${optionId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updates),
            });
            if (res.ok) {
                const updated = await res.json();
                // Update the option in state
                setForm({
                    ...form,
                    questions: form.questions.map((q) => ({
                        ...q,
                        options: q.options.map((opt) =>
                            opt.id === optionId ? { ...opt, ...updated } : opt
                        ),
                    })),
                });
            }
        } catch (error) {
            console.error("Error updating option:", error);
        }
    };

    const deleteOption = async (optionId: string) => {
        try {
            const res = await fetch(`/api/options/${optionId}`, {
                method: "DELETE",
            });
            if (res.ok) {
                // Remove the option from state
                setForm({
                    ...form,
                    questions: form.questions.map((q) => ({
                        ...q,
                        options: q.options.filter((opt) => opt.id !== optionId),
                    })),
                });
            }
        } catch (error) {
            console.error("Error deleting option:", error);
        }
    };

    const selectedQuestion = form.questions.find((q) => q.id === selectedQuestionId);

    return (
        <div>
            <div className="mb-6 flex items-center justify-between">
                <Link
                    href="/dashboard"
                    className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                >
                    ← Back to Dashboard
                </Link>
                {saving && <span className="text-sm text-zinc-500">Saving...</span>}
            </div>

            {/* Form Settings */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 mb-6">
                <h2 className="text-xl font-semibold mb-4 text-zinc-900 dark:text-zinc-50">
                    Form Settings
                </h2>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                            Title
                        </label>
                        <input
                            type="text"
                            value={form.title}
                            onChange={(e) => updateForm({ title: e.target.value })}
                            className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                            Description
                        </label>
                        <textarea
                            value={form.description || ""}
                            onChange={(e) => updateForm({ description: e.target.value })}
                            rows={2}
                            className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                        />
                    </div>
                    <div className="flex gap-4 flex-wrap">
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.isPublished}
                                onChange={(e) => updateForm({ isPublished: e.target.checked })}
                                className="w-4 h-4"
                            />
                            <span className="text-sm text-zinc-700 dark:text-zinc-300">Published</span>
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.allowSingleSubmission}
                                onChange={(e) =>
                                    updateForm({ allowSingleSubmission: e.target.checked })
                                }
                                className="w-4 h-4"
                            />
                            <span className="text-sm text-zinc-700 dark:text-zinc-300">
                                Single Submission Only
                            </span>
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.isClosed}
                                onChange={(e) => updateForm({ isClosed: e.target.checked })}
                                className="w-4 h-4"
                            />
                            <span className="text-sm text-zinc-700 dark:text-zinc-300">Closed</span>
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.isQuizEnabled}
                                onChange={(e) => updateForm({ isQuizEnabled: e.target.checked })}
                                className="w-4 h-4"
                            />
                            <span className="text-sm text-zinc-700 dark:text-zinc-300">
                                Enable Quiz Mode
                            </span>
                        </label>
                    </div>
                    <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                        <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-2">
                            Share Link:
                        </p>
                        <code className="block p-2 bg-zinc-100 dark:bg-zinc-800 rounded text-sm break-all">
                            {typeof window !== "undefined" && `${window.location.origin}/f/${form.shareId}`}
                        </code>
                    </div>
                </div>
            </div>

            {/* Questions List */}
            <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
                        Questions
                    </h2>
                    <div className="flex gap-2">
                        {QUESTION_TYPES.map((type) => (
                            <button
                                key={type.value}
                                onClick={() => addQuestion(type.value)}
                                className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                            >
                                + {type.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-3">
                    {form.questions.map((question, index) => (
                        <div
                            key={question.id}
                            className={`border rounded-lg p-4 cursor-pointer transition-all ${
                                selectedQuestionId === question.id
                                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                            }`}
                            onClick={() => setSelectedQuestionId(question.id)}
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                                            {index + 1}. {question.prompt}
                                            {question.required && (
                                                <span className="text-red-500 ml-1">*</span>
                                            )}
                                        </span>
                                        <span className="text-xs px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded">
                                            {question.type.replace("_", " ")}
                                        </span>
                                        {question.required && (
                                            <span className="text-xs text-red-500">*</span>
                                        )}
                                        {form.isQuizEnabled && (
                                            <span className="text-xs text-blue-500">
                                                {question.points} pts
                                            </span>
                                        )}
                                    </div>
                                    {question.options.length > 0 && (
                                        <div className="text-sm text-zinc-600 dark:text-zinc-400 ml-4">
                                            {question.options.map((opt) => opt.label).join(", ")}
                                        </div>
                                    )}
                                </div>
                                <div className="flex gap-1">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            reorderQuestion(question.id, "up");
                                        }}
                                        disabled={index === 0}
                                        className="px-2 py-1 text-xs bg-zinc-100 dark:bg-zinc-800 rounded disabled:opacity-50"
                                    >
                                        ↑
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            reorderQuestion(question.id, "down");
                                        }}
                                        disabled={index === form.questions.length - 1}
                                        className="px-2 py-1 text-xs bg-zinc-100 dark:bg-zinc-800 rounded disabled:opacity-50"
                                    >
                                        ↓
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            deleteQuestion(question.id);
                                        }}
                                        className="px-2 py-1 text-xs bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded"
                                    >
                                        ×
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Question Editor Sidebar */}
            {selectedQuestion && (
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6">
                    <h3 className="text-lg font-semibold mb-4 text-zinc-900 dark:text-zinc-50">
                        Edit Question
                    </h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                Prompt
                            </label>
                            <input
                                type="text"
                                value={selectedQuestion.prompt}
                                onChange={(e) =>
                                    updateQuestion(selectedQuestion.id, { prompt: e.target.value })
                                }
                                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={selectedQuestion.required}
                                onChange={(e) =>
                                    updateQuestion(selectedQuestion.id, { required: e.target.checked })
                                }
                                className="w-4 h-4"
                            />
                            <label className="text-sm text-zinc-700 dark:text-zinc-300">
                                Required
                            </label>
                        </div>
                        {form.isQuizEnabled && (
                            <div>
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                    Points
                                </label>
                                <input
                                    type="number"
                                    value={selectedQuestion.points}
                                    onChange={(e) =>
                                        updateQuestion(selectedQuestion.id, {
                                            points: parseInt(e.target.value) || 0,
                                        })
                                    }
                                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                                />
                            </div>
                        )}
                        {(selectedQuestion.type === "MULTIPLE_CHOICE" ||
                            selectedQuestion.type === "CHECKBOX" ||
                            selectedQuestion.type === "DROPDOWN") && (
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                                        Options
                                    </label>
                                    <button
                                        onClick={() => addOption(selectedQuestion.id)}
                                        className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                                    >
                                        + Add Option
                                    </button>
                                </div>
                                <div className="space-y-2">
                                    {selectedQuestion.options.map((option) => (
                                        <div key={option.id} className="flex gap-2">
                                            <input
                                                type="text"
                                                value={option.label}
                                                onChange={(e) =>
                                                    updateOption(option.id, { label: e.target.value })
                                                }
                                                className="flex-1 px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                                            />
                                            {form.isQuizEnabled && (
                                                <label className="flex items-center gap-2 px-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={option.isCorrect}
                                                        onChange={(e) =>
                                                            updateOption(option.id, {
                                                                isCorrect: e.target.checked,
                                                            })
                                                        }
                                                        className="w-4 h-4"
                                                    />
                                                    <span className="text-sm text-zinc-700 dark:text-zinc-300">
                                                        Correct
                                                    </span>
                                                </label>
                                            )}
                                            {selectedQuestion.options.length > 1 && (
                                                <button
                                                    onClick={() => deleteOption(option.id)}
                                                    className="px-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                                                >
                                                    ×
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
