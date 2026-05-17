"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Bot,
  User,
  Sparkles,
  Cpu,
  Shield,
  Loader2,
  PiggyBank,
  TrendingDown,
  Receipt,
  AlertTriangle,
  Calculator,
  FileText,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const SUGGESTIONS = [
  { icon: Receipt, q: "Where did my money go this month?" },
  { icon: Calculator, q: "Can I afford a ₹50,000 purchase right now?" },
  { icon: PiggyBank, q: "Create a 3-month plan to save ₹20,000 per month." },
  { icon: TrendingDown, q: "Which debt should I close first?" },
  { icon: AlertTriangle, q: "Find unusual spending patterns." },
  { icon: FileText, q: "Explain my financial health score." },
  { icon: Sparkles, q: "What expenses are leaking money?" },
];

interface Msg {
  role: "user" | "assistant";
  content: string;
  source?: string;
  model?: string;
}

export default function CoachPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [aiStatus, setAiStatus] = useState<{ available: boolean; mode: string; model: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/ai/status").then((r) => r.json()).then(setAiStatus);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  async function send(question: string) {
    if (!question.trim() || sending) return;
    setMessages((m) => [...m, { role: "user", content: question }]);
    setInput("");
    setSending(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, sessionId }),
      });
      const data = await res.json();
      setSessionId(data.sessionId);
      setMessages((m) => [...m, { role: "assistant", content: data.answer, source: data.source, model: data.model }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", content: "Something went wrong. Try again." }]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6 h-[calc(100vh-9rem)]">
      <Card className="flex flex-col overflow-hidden">
        <CardHeader className="border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400 flex items-center justify-center">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div>
                <CardTitle className="leading-tight">MoneyOS Coach</CardTitle>
                <CardDescription className="text-xs">
                  {aiStatus?.available ? `Powered by ${aiStatus.model} · Ollama` : "Mock AI mode · Set up Ollama for richer answers"}
                </CardDescription>
              </div>
            </div>
            <Badge variant={aiStatus?.available ? "success" : "muted"} className="gap-1.5">
              {aiStatus?.available ? <Cpu className="h-3 w-3" /> : <Bot className="h-3 w-3" />}
              {aiStatus?.available ? "Ollama" : "Mock AI"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent ref={scrollRef as any} className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-indigo-500/30 to-fuchsia-500/10 border border-white/10 flex items-center justify-center mb-4">
                <Sparkles className="h-7 w-7 text-indigo-300" />
              </div>
              <div className="text-xl font-semibold tracking-tight">Ask me about your money</div>
              <div className="mt-1 text-sm text-muted-foreground max-w-md">
                I see your transactions, debts, investments, and budgets — all locally. Nothing leaves this device.
              </div>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-2xl">
                {SUGGESTIONS.map((s, i) => (
                  <motion.button
                    key={i}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    onClick={() => send(s.q)}
                    className="rounded-xl border border-border bg-card/40 hover:bg-secondary/40 hover:border-white/15 text-left p-3 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <s.icon className="h-4 w-4 text-indigo-300" />
                      <span className="text-sm">{s.q}</span>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          <AnimatePresence initial={false}>
            {messages.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.role === "assistant" && (
                  <div className="h-8 w-8 shrink-0 rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                )}
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-card/60 border border-border"}`}>
                  <div className="prose prose-sm prose-invert max-w-none whitespace-pre-wrap text-sm leading-relaxed">
                    {m.content.split("\n").map((line, idx) => (
                      <p key={idx} className="my-1.5" dangerouslySetInnerHTML={{ __html: line.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/_(.+?)_/g, "<em>$1</em>") }} />
                    ))}
                  </div>
                  {m.role === "assistant" && m.source && (
                    <div className="mt-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                      {m.source === "ollama" ? `Ollama · ${m.model}` : "Mock AI"}
                    </div>
                  )}
                </div>
                {m.role === "user" && (
                  <div className="h-8 w-8 shrink-0 rounded-lg bg-secondary border border-border flex items-center justify-center">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {sending && (
            <div className="flex gap-3">
              <div className="h-8 w-8 shrink-0 rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 flex items-center justify-center">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div className="rounded-2xl bg-card/60 border border-border px-4 py-3 flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-300" />
                <span className="text-sm text-muted-foreground">Thinking locally...</span>
              </div>
            </div>
          )}
        </CardContent>

        <div className="border-t border-border p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2"
          >
            <Input
              placeholder="Ask anything about your money..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              className="flex-1"
            />
            <Button type="submit" variant="gradient" disabled={sending || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="h-4 w-4 text-emerald-400" /> Privacy
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <div>Your chat and all financial context stay on this laptop.</div>
            <div>When using Ollama, prompts go to http://localhost:11434 only.</div>
            <div>Without Ollama, the built-in deterministic Mock AI handles questions.</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Disclaimers</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
            <div>· I'm not a certified financial advisor.</div>
            <div>· Numbers I cite are estimates from your data.</div>
            <div>· Always verify before major financial decisions.</div>
            <div>· Past patterns don't guarantee future results.</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Try asking</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {SUGGESTIONS.slice(0, 5).map((s, i) => (
              <button
                key={i}
                onClick={() => send(s.q)}
                className="block w-full text-left text-xs text-muted-foreground hover:text-foreground rounded-md py-1.5 px-2 hover:bg-secondary/40 transition-colors"
              >
                "{s.q}"
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
