"use client";

import { useState, useEffect, useRef, type ComponentProps } from "react";
import { Button } from "@/components/ui/Button";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { Send, Paperclip, PanelLeftOpen, PanelLeftClose } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { sendMessage } from "@/utils/api";

interface Message {
  id: number;
  content: string;
  role: "user" | "bot";
}

function CodeBlock({ children, className }: ComponentProps<"code">) {
  const [copied, setCopied] = useState(false);
  const language = /language-(\w+)/.exec(className ?? "")?.[1];
  if (!language) return <code className={className}>{children}</code>;
  const text = typeof children === "string" ? children.trim() : "";

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <span className="relative block overflow-hidden rounded-xl bg-gray-900 shadow-md">
      <span className="flex justify-between bg-gray-400 px-4 py-2 text-xs font-semibold text-gray-800">
        {language.toUpperCase()}
        <button type="button" onClick={() => void copy()}>
          {copied ? "Copied!" : "Copy"}
        </button>
      </span>
      <code className={`block overflow-x-auto p-4 ${className}`}>{text}</code>
    </span>
  );
}

export default function ChatUI() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState<string>("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const model = "deepseek-r1:8b";

  useEffect(() => {
    if (messages.length) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (loading || (!input && !file)) return;
    setLoading(true);

    try {
      setMessages((prev) => [...prev, { id: Date.now(), role: "user", content: input }]);
      setInput("");
      setFile(null);

      const responseStream = await sendMessage(input, file, model);
      if (!responseStream) throw new Error("No response stream");

      const reader = responseStream.getReader();
      const decoder = new TextDecoder();

      setMessages((prev) => [...prev, { id: Date.now() + 1, role: "bot", content: "" }]);

      let botResponse = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });

        try {
          const jsonChunks = chunk.split("\n").filter((c) => c.trim() !== "");
          jsonChunks.forEach((jsonStr) => {
            const parsed = JSON.parse(jsonStr);
            if (parsed.response) {
              botResponse += parsed.response;
              setMessages((prev) => {
                const updatedMessages = [...prev];
                updatedMessages[updatedMessages.length - 1].content = botResponse;
                return updatedMessages;
              });
            }
          });
        } catch (e) {
          console.error("Error parsing response:", e);
        }
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "bot",
          content: "Change the API URL in the utils/api.tsx file to see your model's response.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`flex h-screen w-full overflow-hidden bg-gray-950 text-white transition-all duration-300 ${sidebarOpen ? "" : "pl-0"}`}
    >
      {/* Sidebar */}
      <div
        className={`h-screen border-r border-gray-800 bg-gray-900 transition-all duration-300 ${sidebarOpen ? "w-40 p-4" : "w-0 overflow-hidden"}`}
      >
        {sidebarOpen && (
          <>
            <h2 className="mb-4 text-xl font-semibold">Sidebar</h2>
            <p className="text-gray-400">Additional features here...</p>
          </>
        )}
      </div>

      {/* Main Chat Area */}
      <div className="flex flex-1 flex-col items-center bg-gray-900">
        {/* Header */}
        <div className="sticky top-0 z-50 flex w-full items-center justify-start border-b border-gray-800 bg-gray-900 px-6 py-4 text-xl font-semibold">
          <Button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="rounded-lg bg-gray-800 px-2 py-2 text-gray-400 hover:bg-gray-700"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </Button>
          <div className="flex-grow text-center">Awesome Chat UI with AI</div>
        </div>

        {/* Chat Window */}
        <div className="flex h-full w-full max-w-4xl flex-col overflow-auto px-4">
          <ScrollArea>
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} mb-4`}
              >
                <div
                  className={`max-w-[75%] rounded-lg px-4 py-3 shadow-md transition-all duration-200 ${msg.role === "user" ? "bg-blue-600" : "bg-gray-800"} text-white`}
                >
                  <ReactMarkdown components={{ code: CodeBlock }}>{msg.content}</ReactMarkdown>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </ScrollArea>

          {/* Chat Input */}
          <div className="flex items-center border-t border-gray-800 bg-gray-900 p-4">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message..."
              className="h-16 flex-1 resize-none rounded-lg border-none bg-gray-800 px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              onKeyUp={(e) => {
                if (e.key === "Enter" && !e.shiftKey) void handleSend();
              }}
            />

            <div className="mr-200 flex gap-2">
              <Button className="rounded-lg bg-gray-700 p-2 text-gray-400 hover:bg-gray-600">
                <Paperclip className="h-3 w-3" />
              </Button>
              <Button
                onClick={() => void handleSend()}
                className="relative mr-200 rounded-lg bg-blue-600 p-2 hover:bg-blue-700"
              >
                <Send className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
