"use client";

import React, { useState, useEffect, useRef } from "react";
import { Send, CheckCircle, AlertTriangle, Info, User, Stethoscope } from "lucide-react";

// Mock Data for the Detailed Report
const MOCK_REPORT = {
  overallScore: 84,
  date: new Date().toLocaleDateString(),
  findings: [
    { area: "Lower Incisors", issue: "Mild crowding detected", severity: "low", icon: Info, color: "text-blue-500" },
    { area: "Upper Right Molar", issue: "Potential plaque buildup", severity: "medium", icon: AlertTriangle, color: "text-amber-500" },
    { area: "Gum Health", issue: "No visible inflammation", severity: "good", icon: CheckCircle, color: "text-green-500" },
  ]
};

type Message = {
  id: string;
  content: string;
  sender: "patient" | "dentist";
  createdAt: string;
};

export default function ResultsPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
const chatContainerRef = useRef<HTMLDivElement>(null);

  // We use a static threadId for the scope of this challenge
  const THREAD_ID = "thread_challenge_123";

  useEffect(() => {
    // Fetch initial chat history
    fetch(`/api/messaging?threadId=${THREAD_ID}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.messages) setMessages(data.messages);
      })
      .catch((err) => console.error("Failed to load messages:", err));
  }, []);

// Auto-scroll ONLY the chat container
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: "smooth"
      });
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const content = newMessage.trim();
    setNewMessage("");
    setError(null);

    // OPTIMISTIC UI UPDATE
    // Instantly add the message to the UI before the server responds
    const optimisticMessage: Message = {
      id: `temp_${Date.now()}`,
      content,
      sender: "patient",
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setIsSending(true);

    try {
      const res = await fetch("/api/messaging", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId: THREAD_ID,
          content,
          sender: "patient",
        }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to send message");

      // Replace the optimistic temp message with the real one from the database
      setMessages((prev) =>
        prev.map((msg) => (msg.id === optimisticMessage.id ? data.message : msg))
      );
    } catch (err: any) {
      // REVERT OPTIMISTIC UPDATE ON ERROR
      setMessages((prev) => prev.filter((msg) => msg.id !== optimisticMessage.id));
      setError("Message failed to send. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-black text-white">
      
      {/* LEFT COLUMN: Detailed Report */}
      <div className="flex-1 p-8 md:p-12 overflow-y-auto border-r border-zinc-800">
        <header className="mb-10">
          <h1 className="text-3xl font-bold text-white mb-2">Your Scan Results</h1>
          <p className="text-zinc-400">Generated on {MOCK_REPORT.date}</p>
        </header>

        {/* AI Score Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold mb-1">AI Health Score</h2>
            <p className="text-sm text-zinc-400">Based on diagnostic image analysis</p>
          </div>
          <div className="w-20 h-20 rounded-full border-4 border-blue-500 flex items-center justify-center">
            <span className="text-2xl font-bold text-blue-400">{MOCK_REPORT.overallScore}</span>
          </div>
        </div>

        {/* Detailed Findings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold border-b border-zinc-800 pb-2 mb-4">Detailed Findings</h3>
          {MOCK_REPORT.findings.map((finding, index) => {
            const Icon = finding.icon;
            return (
              <div key={index} className="bg-zinc-900/50 p-4 rounded-xl flex items-start gap-4">
                <Icon className={`mt-1 ${finding.color}`} size={20} />
                <div>
                  <h4 className="font-medium">{finding.area}</h4>
                  <p className="text-sm text-zinc-400 mt-1">{finding.issue}</p>
                </div>
              </div>
            );
          })}
        </div>
        
        <div className="mt-10 p-4 bg-blue-900/20 border border-blue-900 rounded-xl">
          <p className="text-sm text-blue-300">
            <strong>Note:</strong> This report is AI-generated and does not replace professional medical advice. Please use the chat to consult your assigned clinic.
          </p>
        </div>
      </div>

      {/* RIGHT COLUMN: Quick-Message Sidebar */}
      <div className="w-full md:w-96 flex flex-col bg-zinc-950 h-[500px] md:h-screen border-t md:border-t-0 border-zinc-800">
        <div className="p-6 border-b border-zinc-800 bg-zinc-900">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Stethoscope size={20} className="text-blue-400" />
            Clinic Chat
          </h2>
          <p className="text-xs text-zinc-400 mt-1">Ask questions about your results</p>
        </div>

        {/* Message Thread */}
        <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-zinc-500 space-y-2">
              <Info size={32} />
              <p className="text-sm text-center">No messages yet.<br/>Send a message to start the conversation.</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.sender === "patient" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                  msg.sender === "patient" 
                    ? "bg-blue-600 text-white rounded-tr-sm" 
                    : "bg-zinc-800 text-zinc-200 rounded-tl-sm"
                }`}>
                  {msg.content}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-zinc-900 border-t border-zinc-800">
          {error && <p className="text-red-400 text-xs mb-2">{error}</p>}
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-blue-500 transition-colors"
              disabled={isSending}
            />
            <button
              type="submit"
              disabled={!newMessage.trim() || isSending}
              className="bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-700 disabled:text-zinc-500 text-white rounded-full p-2 w-10 h-10 flex items-center justify-center transition-colors"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}