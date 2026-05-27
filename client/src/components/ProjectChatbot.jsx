import { useEffect, useRef, useState } from "react";
import { Bot, Send, Trash2, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { clearProjectChat, getProjectChat, sendProjectChat } from "../api/client";

function formatContent(text) {
    return text.split(/\*\*(.*?)\*\*/g).map((part, i) =>
        i % 2 === 1 ? (
            <strong key={i} className="font-semibold">
                {part}
            </strong>
        ) : (
            part
        )
    );
}

export default function ProjectChatbot({ projectId, projectName }) {
    const numericId = Number(projectId);
    const isApiProject = numericId && !Number.isNaN(numericId);

    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const bottomRef = useRef(null);

    const scrollToBottom = () => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (!isApiProject) return;

        setLoading(true);
        getProjectChat(numericId)
            .then((data) => setMessages(data || []))
            .catch((err) => toast.error(err.message || "Failed to load chat"))
            .finally(() => setLoading(false));
    }, [numericId, isApiProject]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async (e) => {
        e.preventDefault();
        const text = input.trim();
        if (!text || !isApiProject || sending) return;

        setSending(true);
        setInput("");

        try {
            const { userMessage, assistantMessage } = await sendProjectChat(numericId, text);
            setMessages((prev) => [...prev, userMessage, assistantMessage]);
        } catch (err) {
            toast.error(err.message || "Failed to send message");
            setInput(text);
        } finally {
            setSending(false);
        }
    };

    const handleClear = async () => {
        if (!isApiProject) return;
        if (!window.confirm("Clear all chat messages for this project?")) return;

        try {
            await clearProjectChat(numericId);
            setMessages([]);
            toast.success("Chat cleared");
        } catch (err) {
            toast.error(err.message || "Failed to clear chat");
        }
    };

    if (!isApiProject) {
        return (
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-8 text-center max-w-3xl">
                <Bot className="size-10 mx-auto mb-3 text-zinc-400" />
                <p className="text-zinc-600 dark:text-zinc-400 text-sm">
                    The project assistant is available for projects saved in the database.
                    Open a project you created via the app (numeric project ID) to use the chatbot.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-[min(70vh,600px)] max-w-3xl rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
                <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-blue-500/10">
                        <Bot className="size-5 text-blue-500" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                            Project Assistant
                        </h3>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[200px] sm:max-w-none">
                            Ask about {projectName || "this project"}
                        </p>
                    </div>
                </div>
                {messages.length > 0 && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className="text-xs text-zinc-500 hover:text-red-500 flex items-center gap-1 px-2 py-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        title="Clear chat"
                    >
                        <Trash2 className="size-3.5" />
                        Clear
                    </button>
                )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {loading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="size-6 animate-spin text-blue-500" />
                    </div>
                ) : messages.length === 0 ? (
                    <div className="text-center py-10 text-sm text-zinc-500 dark:text-zinc-400">
                        <p className="mb-2">No messages yet.</p>
                        <p>Try: &quot;What&apos;s the project status?&quot; or &quot;List open tasks&quot;</p>
                    </div>
                ) : (
                    messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                            <div
                                className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                                    msg.role === "user"
                                        ? "bg-blue-500 text-white"
                                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700"
                                }`}
                            >
                                {msg.role === "assistant" && (
                                    <span className="text-xs font-medium text-blue-500 dark:text-blue-400 block mb-1">
                                        Assistant
                                    </span>
                                )}
                                <p className="whitespace-pre-wrap leading-relaxed">
                                    {formatContent(msg.content)}
                                </p>
                            </div>
                        </div>
                    ))
                )}
                <div ref={bottomRef} />
            </div>

            <form
                onSubmit={handleSend}
                className="p-3 border-t border-zinc-200 dark:border-zinc-800 flex gap-2"
            >
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask about tasks, status, progress..."
                    disabled={sending}
                    className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white text-sm disabled:opacity-50"
                >
                    {sending ? (
                        <Loader2 className="size-4 animate-spin" />
                    ) : (
                        <Send className="size-4" />
                    )}
                    Send
                </button>
            </form>
        </div>
    );
}
