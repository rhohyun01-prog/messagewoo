"use client";

import { useState, useRef, useEffect } from "react";

interface Message {
  id: string;
  text: string;
  timestamp: string;
}

// ⚠️ STEP 2: Paste your Google Apps Script Web App URL here ⚠️
const GAS_URL = process.env.NEXT_PUBLIC_SCRIPT_URL || ""; 

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load messages from Google Sheets or LocalStorage
  useEffect(() => {
    const loadMessages = async () => {
      if (GAS_URL) {
        try {
          setIsLoading(true);
          const response = await fetch(GAS_URL);
          const data = await response.json();
          if (Array.isArray(data)) {
            setMessages(data);
          }
        } catch (error) {
          console.error("Error loading messages:", error);
        } finally {
          setIsLoading(false);
        }
      } else {
        const saved = localStorage.getItem("messages");
        if (saved) setMessages(JSON.parse(saved));
      }
    };
    loadMessages();
  }, []);

  // Save to LocalStorage if no GAS URL
  useEffect(() => {
    if (!GAS_URL && messages.length > 0) {
      localStorage.setItem("messages", JSON.stringify(messages));
    }
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const newMessage: Message = {
      id: crypto.randomUUID(),
      text: inputValue,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Optimitic update
    setMessages((prev) => [...prev, newMessage]);
    setInputValue("");

    // Save to Google Sheets
    if (GAS_URL) {
      try {
        await fetch(GAS_URL, {
          method: "POST",
          mode: "no-cors", // Required for GAS unless you've set up full CORS headers
          body: JSON.stringify({ message: newMessage.text }),
        });
      } catch (error) {
        console.error("Error saving message:", error);
      }
    }
  };

  const clearMessages = () => {
    setMessages([]);
    localStorage.removeItem("messages");
  };

  return (
    <div className="flex min-h-screen flex-col items-center p-4 sm:p-8 md:p-24 overflow-hidden">
      <main className="z-10 w-full max-w-2xl bg-white/50 dark:bg-zinc-900/50 glass-morphism rounded-3xl p-6 sm:p-8 flex flex-col h-[80vh] border border-white/20">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-400">
              MessageBoard
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <div className={`w-2 h-2 rounded-full ${GAS_URL ? 'bg-green-500' : 'bg-orange-500'}`} />
              <p className="text-zinc-500 dark:text-zinc-400 text-sm">
                {GAS_URL ? "Connected to Google Sheets" : "Local Mode (Connect to Sheets)"}
              </p>
            </div>
          </div>
          {messages.length > 0 && (
            <button 
              onClick={clearMessages}
              className="text-zinc-400 hover:text-red-400 transition-colors text-sm font-medium px-3 py-1 rounded-full hover:bg-red-50/50 dark:hover:bg-red-900/20"
            >
              Clear All
            </button>
          )}
        </header>

        <section className="flex-1 overflow-y-auto mb-6 pr-2 custom-scrollbar">
          {isLoading ? (
            <div className="h-full flex flex-col items-center justify-center">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center opacity-40 select-none">
              <svg 
                className="w-16 h-16 mb-4 text-zinc-300 dark:text-zinc-700" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24" 
                xmlns="http://www.w3.org/2000/svg"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <p className="text-lg font-medium">No messages yet</p>
              <p className="text-sm">Be the first to say something!</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {messages.map((message) => (
                <article 
                  key={message.id} 
                  className="message-enter bg-white/70 dark:bg-zinc-800/70 border border-white/40 dark:border-zinc-700/40 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow group relative"
                >
                  <p className="text-zinc-800 dark:text-zinc-100 leading-relaxed break-words whitespace-pre-wrap">
                    {message.text}
                  </p>
                  <footer className="mt-3 flex items-center justify-end">
                    <time className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                      {message.timestamp}
                    </time>
                  </footer>
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-l-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                </article>
              ))}
              <div ref={scrollEndRef} />
            </div>
          )}
        </section>

        <form onSubmit={handleSubmit} className="relative mt-auto">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Type your message..."
            className="w-full bg-white/80 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 rounded-2xl py-4 px-6 pr-24 shadow-sm transition-all focus:ring-2 focus:ring-primary/20 text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400"
          />
          <button
            type="submit"
            className="absolute right-2 top-2 bottom-2 bg-primary hover:bg-primary-hover text-white px-6 rounded-xl font-semibold text-sm transition-all shadow-lg active:scale-95 flex items-center gap-2 group"
          >
            Send
            <svg 
              className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24" 
              xmlns="http://www.w3.org/2000/svg"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </form>
      </main>

      <footer className="mt-8 text-zinc-400 text-xs font-medium uppercase tracking-[0.2em]">
        Powered by Antigravity Studio
      </footer>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(0, 0, 0, 0.1);
          border-radius: 10px;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
        }
      `}</style>
    </div>
  );
}
