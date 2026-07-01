import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard } from "@/components/glass-card";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand-logo";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputTextarea, PromptInputSubmit, PromptInputFooter } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

type Convo = { id: string; title: string; created_at: string };

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({ meta: [{ title: "AI Assistant — AI Uni Students" }] }),
  component: AssistantPage,
});

function AssistantPage() {
  const { user } = Route.useRouteContext();
  const [threads, setThreads] = useState<Convo[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const loadThreads = async () => {
    const { data } = await supabase.from("chat_conversations").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setThreads((data ?? []) as Convo[]);
    if (!activeId && data && data.length) setActiveId(data[0].id);
  };
  useEffect(() => { loadThreads(); }, [user.id]);

  const newThread = async () => {
    const { data, error } = await supabase.from("chat_conversations").insert({ user_id: user.id, title: "New chat" }).select("*").single();
    if (error) return toast.error(error.message);
    setThreads((t) => [data as Convo, ...t]);
    setActiveId(data.id);
  };

  const deleteThread = async (id: string) => {
    await supabase.from("chat_conversations").delete().eq("id", id);
    setThreads((t) => t.filter((x) => x.id !== id));
    if (activeId === id) setActiveId(threads.find((x) => x.id !== id)?.id ?? null);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr] h-[calc(100vh-8rem)]">
      <GlassCard className="p-2 h-full flex flex-col">
        <Button size="sm" onClick={newThread} className="mb-2"><Plus className="h-4 w-4" /> New chat</Button>
        <div className="flex-1 overflow-y-auto space-y-1">
          {threads.length === 0 && <div className="p-2 text-xs text-muted-foreground">Start a new chat to begin.</div>}
          {threads.map((t) => (
            <div key={t.id} className={`group flex items-center gap-1 rounded-xl px-2 py-1 ${activeId === t.id ? "bg-primary/15" : "hover:bg-muted"}`}>
              <button onClick={() => setActiveId(t.id)} className="flex-1 truncate text-left text-sm py-1">
                {t.title || "Untitled"}
              </button>
              <button onClick={() => deleteThread(t.id)} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive" aria-label="Delete">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </GlassCard>

      {activeId ? <ChatWindow key={activeId} threadId={activeId} onTitle={loadThreads} /> : (
        <GlassCard className="flex h-full items-center justify-center text-center">
          <div>
            <BrandLogo size={72} />
            <p className="mt-3 text-sm text-muted-foreground">Start a new chat to talk with your AI assistant.</p>
            <Button className="mt-3" onClick={newThread}><Plus className="h-4 w-4" /> New chat</Button>
          </div>
        </GlassCard>
      )}
    </div>
  );
}

function ChatWindow({ threadId, onTitle }: { threadId: string; onTitle: () => void }) {
  const { user } = Route.useRouteContext();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [input, setInput] = useState("");
  const titleSetRef = useRef(false);

  const transport = new DefaultChatTransport({ api: "/api/chat" });
  const { messages, sendMessage, status, setMessages } = useChat({
    id: threadId,
    transport,
    onError: (e) => toast.error(e.message),
    onFinish: async ({ message }) => {
      // persist assistant message
      await supabase.from("chat_messages").insert({
        conversation_id: threadId, user_id: user.id, role: "assistant", content: message as any,
      });
    },
  });

  // Load previous messages once
  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("chat_messages").select("*").eq("conversation_id", threadId).order("created_at");
      if (data && data.length) {
        setMessages(data.map((m: any) => m.content));
      } else {
        setMessages([]);
      }
    })();
  }, [threadId, setMessages]);

  useEffect(() => { inputRef.current?.focus(); }, [threadId, status]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || status === "submitted" || status === "streaming") return;
    setInput("");
    const userMsg = { role: "user" as const, parts: [{ type: "text" as const, text }] };
    await sendMessage(userMsg);
    // Persist user message + set title if first
    await supabase.from("chat_messages").insert({
      conversation_id: threadId, user_id: user.id, role: "user", content: { ...userMsg, id: crypto.randomUUID() } as any,
    });
    if (!titleSetRef.current && messages.length === 0) {
      titleSetRef.current = true;
      const title = text.slice(0, 60);
      await supabase.from("chat_conversations").update({ title }).eq("id", threadId);
      onTitle();
    }
  };

  const busy = status === "submitted" || status === "streaming";

  return (
    <GlassCard className="flex h-full flex-col p-0 overflow-hidden">
      <Conversation className="flex-1">
        <ConversationContent>
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center py-16">
              <BrandLogo size={64} />
              <h2 className="mt-4 text-lg font-semibold gradient-text">How can I help today?</h2>
              <p className="mt-1 text-sm text-muted-foreground">Ask about your residence, draft a complaint, or get study help.</p>
            </div>
          )}
          {messages.map((m) => (
            <Message from={m.role} key={m.id}>
              <MessageContent>
                {m.parts.map((p, i) =>
                  p.type === "text" ? <MessageResponse key={i}>{p.text}</MessageResponse> : null,
                )}
              </MessageContent>
            </Message>
          ))}
          {status === "submitted" && <Shimmer>Thinking…</Shimmer>}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t p-3">
        <PromptInput onSubmit={submit}>
          <PromptInputTextarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask AI…"
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={status} disabled={busy || !input.trim()} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </GlassCard>
  );
}
