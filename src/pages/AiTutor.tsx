import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, Send, Mic, MicOff, Volume2, VolumeX, Sparkles, Map, Dumbbell, Languages,
  Plus, MessageSquare, Trash2, Copy, RefreshCw, Square, Paperclip, X, Menu, Check,
  BookOpen, Code2, Calculator, Lightbulb,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { extractTextFromFile } from "@/lib/extractText";

type Msg = { role: "user" | "assistant"; content: string };
type Thread = { id: string; title: string; messages: Msg[]; updatedAt: number };

const STORAGE_KEY = "eduself-ai-tutor-threads-v1";
const ACTIVE_KEY = "eduself-ai-tutor-active-v1";

const WELCOME: Msg = {
  role: "assistant",
  content:
    "Salom! 👋 Men sizning shaxsiy **AI Tutoringizman**.\n\n**Nima qila olaman:**\n- 📚 Akademik fanlar (matematika, fizika, kimyo, biologiya, tarix...)\n- 💻 IT va kasblar (dasturlash, dizayn, marketing...)\n- 🗺️ **Roadmap** tuzib berish\n- 🏋️ Mavzu bo'yicha **mashqlar** va sinovlar\n- 📎 Fayl yuklang — tahlil qilib beraman\n- 🎙️ Mikrofon orqali ovozli suhbat\n\nQuyidagi tezkor harakatlardan birini tanlang yoki savol yozing.",
};

const QUICK_ACTIONS = [
  { icon: Map, label: "Roadmap tuz", prompt: "Menga shu sohani 0 dan o'rganish uchun bosqichma-bosqich roadmap tuzib ber: " },
  { icon: Dumbbell, label: "Mashq ber", prompt: "Menga shu mavzu bo'yicha 5 ta amaliy mashq ber: " },
  { icon: Lightbulb, label: "Tushuntir", prompt: "Sodda tilda misollar bilan tushuntirib ber: " },
  { icon: Languages, label: "Til o'rgat", prompt: "Ingliz tilini boshlang'ich darajadan o'rgatishni boshla. Birinchi dars." },
  { icon: Calculator, label: "Masala yech", prompt: "Quyidagi masalani bosqichma-bosqich yechib ber:\n\n" },
  { icon: Code2, label: "Kod yoz", prompt: "Quyidagi vazifa uchun kod yozib ber va izohla:\n\n" },
  { icon: BookOpen, label: "Konspekt", prompt: "Quyidagi mavzu bo'yicha qisqa konspekt tayyorlab ber: " },
  { icon: Sparkles, label: "Test tuz", prompt: "Quyidagi mavzu bo'yicha 5 ta variantli test savoli tuz: " },
];

const newThread = (): Thread => ({
  id: crypto.randomUUID(),
  title: "Yangi suhbat",
  messages: [WELCOME],
  updatedAt: Date.now(),
});

const loadThreads = (): { threads: Thread[]; activeId: string } => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const active = localStorage.getItem(ACTIVE_KEY) || "";
    if (raw) {
      const threads = JSON.parse(raw) as Thread[];
      if (Array.isArray(threads) && threads.length) {
        const id = threads.find((t) => t.id === active)?.id ?? threads[0].id;
        return { threads, activeId: id };
      }
    }
  } catch {}
  const t = newThread();
  return { threads: [t], activeId: t.id };
};

const AiTutor = () => {
  const navigate = useNavigate();
  const init = useMemo(loadThreads, []);
  const [threads, setThreads] = useState<Thread[]>(init.threads);
  const [activeId, setActiveId] = useState<string>(init.activeId);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakEnabled, setSpeakEnabled] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [attachedText, setAttachedText] = useState<{ name: string; text: string } | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const active = threads.find((t) => t.id === activeId) ?? threads[0];
  const messages = active.messages;

  // Persist
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
  }, [threads]);
  useEffect(() => {
    localStorage.setItem(ACTIVE_KEY, activeId);
  }, [activeId]);

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 160) + "px";
  }, [input]);

  // Speech recognition
  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = "uz-UZ";
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e: any) => {
      const text = e.results[0][0].transcript;
      setInput((prev) => (prev ? prev + " " + text : text));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
  }, []);

  const updateActive = (updater: (t: Thread) => Thread) => {
    setThreads((prev) => prev.map((t) => (t.id === activeId ? updater(t) : t)));
  };

  const toggleListen = () => {
    const rec = recognitionRef.current;
    if (!rec) {
      alert("Brauzeringiz ovozli yozishni qo'llab-quvvatlamaydi. Chrome/Edge ishlating.");
      return;
    }
    if (listening) { rec.stop(); setListening(false); }
    else { try { rec.start(); setListening(true); } catch {} }
  };

  const speak = (text: string) => {
    if (!speakEnabled || !("speechSynthesis" in window)) return;
    const clean = text.replace(/[#*`_~>[\]()]/g, "").slice(0, 600);
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = "uz-UZ";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  };

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const text = await extractTextFromFile(f);
      if (!text.trim()) throw new Error("Faylda matn topilmadi.");
      setAttachedText({ name: f.name, text: text.slice(0, 8000) });
    } catch (err: any) {
      alert(err?.message || "Faylni o'qib bo'lmadi.");
    }
  };

  const send = async (textOverride?: string, replaceLast = false) => {
    const text = (textOverride ?? input).trim();
    if (!text && !attachedText) return;
    if (loading) return;

    let finalText = text;
    if (attachedText) {
      finalText = `📎 Yuklangan fayl: ${attachedText.name}\n\n"""\n${attachedText.text}\n"""\n\n${text || "Ushbu matnni tahlil qil va asosiy fikrlarni tushuntirib ber."}`;
    }

    let baseMessages = messages;
    if (replaceLast && messages[messages.length - 1]?.role === "assistant") {
      baseMessages = messages.slice(0, -1);
    } else {
      setInput("");
      setAttachedText(null);
    }

    const newMessages: Msg[] = replaceLast
      ? [...baseMessages]
      : [...baseMessages, { role: "user", content: finalText }];

    updateActive((t) => ({
      ...t,
      messages: newMessages,
      title: t.title === "Yangi suhbat" && !replaceLast ? text.slice(0, 40) || t.title : t.title,
      updatedAt: Date.now(),
    }));
    setLoading(true);

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-tutor`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: newMessages, language: (typeof localStorage !== "undefined" && localStorage.getItem("eduself-lang")) || "uz" }),
        signal: ctrl.signal,
      });

      if (resp.status === 429) throw new Error("So'rovlar limiti oshdi. Biroz keyin urinib ko'ring.");
      if (resp.status === 402) throw new Error("AI kredit tugagan.");
      if (!resp.ok || !resp.body) throw new Error("Xatolik yuz berdi.");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let assistant = "";
      updateActive((t) => ({ ...t, messages: [...newMessages, { role: "assistant", content: "" }] }));

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") continue;
          try {
            const parsed = JSON.parse(json);
            const c = parsed.choices?.[0]?.delta?.content;
            if (c) {
              assistant += c;
              updateActive((t) => ({
                ...t,
                messages: t.messages.map((m, i) => (i === t.messages.length - 1 ? { ...m, content: assistant } : m)),
              }));
            }
          } catch {
            buf = line + "\n" + buf;
            break;
          }
        }
      }

      speak(assistant);
    } catch (e: any) {
      if (e.name === "AbortError") {
        // keep partial
      } else {
        updateActive((t) => ({
          ...t,
          messages: [...newMessages, { role: "assistant", content: `❌ ${e.message || "Xatolik"}` }],
        }));
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const copyMsg = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const regenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser || loading) return;
    send(lastUser.content, true);
  };

  const createThread = () => {
    const t = newThread();
    setThreads((prev) => [t, ...prev]);
    setActiveId(t.id);
    setSidebarOpen(false);
    setInput("");
    setAttachedText(null);
  };

  const deleteThread = (id: string) => {
    setThreads((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (!next.length) {
        const t = newThread();
        setActiveId(t.id);
        return [t];
      }
      if (id === activeId) setActiveId(next[0].id);
      return next;
    });
  };

  const sortedThreads = [...threads].sort((a, b) => b.updatedAt - a.updatedAt);
  const isEmpty = messages.length <= 1;

  return (
    <div className="h-screen bg-gradient-to-br from-background via-background to-primary/5 flex overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-card border-r-2 border-border flex flex-col transition-transform ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-3 border-b-2 border-border flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-lg shadow-md">
            🎓
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-display font-black text-sm leading-tight">AI Tutor</div>
            <div className="text-[10px] text-muted-foreground font-bold">Shaxsiy o'qituvchi</div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1.5 rounded-lg hover:bg-muted">
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={createThread}
          className="m-3 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-primary-foreground font-extrabold text-sm shadow-md hover:shadow-lg hover:scale-[1.02] transition-all"
        >
          <Plus className="w-4 h-4" /> Yangi suhbat
        </button>

        <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
          {sortedThreads.map((t) => (
            <div
              key={t.id}
              onClick={() => { setActiveId(t.id); setSidebarOpen(false); }}
              className={`group flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
                t.id === activeId ? "bg-primary/15 border border-primary/30" : "hover:bg-muted"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 flex-shrink-0 text-muted-foreground" />
              <span className="flex-1 truncate text-xs font-bold">{t.title}</span>
              <button
                onClick={(e) => { e.stopPropagation(); deleteThread(t.id); }}
                className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/20 text-destructive"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={() => navigate(-1)}
          className="m-3 mt-0 flex items-center gap-2 px-3 py-2 rounded-xl border-2 border-border text-xs font-extrabold hover:bg-muted"
        >
          <ArrowLeft className="w-4 h-4" /> Orqaga
        </button>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-card/80 backdrop-blur-md border-b-2 border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-xl hover:bg-muted">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="font-display font-black text-sm sm:text-base leading-tight truncate">{active.title}</h1>
            <p className="text-[11px] text-muted-foreground font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              Onlayn · Gemini Flash
            </p>
          </div>
          <button
            onClick={() => {
              setSpeakEnabled((v) => !v);
              if (speakEnabled) window.speechSynthesis?.cancel();
            }}
            className={`p-2 rounded-xl transition-colors ${
              speakEnabled ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70"
            }`}
            title={speakEnabled ? "Ovozni o'chirish" : "Ovozni yoqish"}
          >
            {speakEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </header>

        {/* Messages or Empty state */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          {isEmpty ? (
            <div className="min-h-full flex flex-col items-center justify-center px-4 py-8">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-4xl shadow-xl mb-4">
                🎓
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-black text-center mb-2 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                Qanday yordam beray?
              </h2>
              <p className="text-sm text-muted-foreground font-bold text-center max-w-md mb-8">
                Savol bering, fayl yuklang yoki tezkor harakatlardan birini tanlang
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-3xl">
                {QUICK_ACTIONS.map((a) => (
                  <button
                    key={a.label}
                    onClick={() => { setInput(a.prompt); textareaRef.current?.focus(); }}
                    className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-card border-2 border-border hover:border-primary hover:bg-primary/5 hover:scale-105 transition-all shadow-sm"
                  >
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                      <a.icon className="w-5 h-5 text-primary" />
                    </div>
                    <span className="text-xs font-extrabold text-center leading-tight">{a.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 space-y-4">
              {messages.map((m, i) => (
                <div key={i} className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  {m.role === "assistant" && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-base flex-shrink-0 shadow-md">
                      🎓
                    </div>
                  )}
                  <div className={`group max-w-[85%] sm:max-w-[75%] ${m.role === "user" ? "items-end" : "items-start"} flex flex-col`}>
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                        m.role === "user"
                          ? "bg-gradient-to-br from-primary to-secondary text-primary-foreground font-semibold rounded-br-md"
                          : "bg-card border-2 border-border rounded-bl-md"
                      }`}
                    >
                      {m.role === "assistant" ? (
                        <div className="prose prose-sm max-w-none dark:prose-invert prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-headings:my-2 prose-pre:my-2 prose-pre:text-xs prose-pre:bg-muted prose-code:text-primary prose-code:bg-muted prose-code:px-1 prose-code:rounded prose-code:before:content-none prose-code:after:content-none">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content || "..."}</ReactMarkdown>
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap break-words">{m.content}</p>
                      )}
                    </div>
                    {m.role === "assistant" && m.content && !loading && (
                      <div className="flex gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => copyMsg(m.content, i)}
                          className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"
                          title="Nusxalash"
                        >
                          {copiedIdx === i ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        {i === messages.length - 1 && (
                          <button
                            onClick={regenerate}
                            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"
                            title="Qayta yaratish"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && messages[messages.length - 1]?.role === "user" && (
                <div className="flex gap-2.5 justify-start">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-base flex-shrink-0 shadow-md">
                    🎓
                  </div>
                  <div className="bg-card border-2 border-border rounded-2xl rounded-bl-md px-4 py-3">
                    <span className="inline-flex gap-1">
                      <span className="w-2 h-2 rounded-full bg-primary animate-bounce" />
                      <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick chips when not empty */}
        {!isEmpty && (
          <div className="px-3 sm:px-6 pb-2 flex gap-2 overflow-x-auto max-w-3xl mx-auto w-full">
            {QUICK_ACTIONS.slice(0, 4).map((a) => (
              <button
                key={a.label}
                onClick={() => { setInput(a.prompt); textareaRef.current?.focus(); }}
                className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted hover:bg-primary/15 text-xs font-extrabold transition-colors"
              >
                <a.icon className="w-3.5 h-3.5" />
                {a.label}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="bg-card/80 backdrop-blur-md border-t-2 border-border p-3">
          <div className="max-w-3xl mx-auto">
            {attachedText && (
              <div className="mb-2 flex items-center gap-2 px-3 py-2 rounded-xl bg-primary/10 border-2 border-primary/30">
                <Paperclip className="w-4 h-4 text-primary flex-shrink-0" />
                <span className="text-xs font-extrabold truncate flex-1">{attachedText.name}</span>
                <span className="text-[10px] text-muted-foreground font-bold">{attachedText.text.length} belgi</span>
                <button onClick={() => setAttachedText(null)} className="p-1 rounded hover:bg-destructive/20 text-destructive">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <div className="flex items-end gap-2">
              <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md,text/*" className="hidden" onChange={onFileChange} />
              <button
                onClick={() => fileRef.current?.click()}
                className="p-3 rounded-2xl bg-muted hover:bg-muted/70 flex-shrink-0 transition-colors"
                title="Fayl yuklash"
              >
                <Paperclip className="w-5 h-5" />
              </button>
              <button
                onClick={toggleListen}
                className={`p-3 rounded-2xl flex-shrink-0 transition-colors ${
                  listening ? "bg-destructive text-destructive-foreground animate-pulse" : "bg-muted hover:bg-muted/70"
                }`}
                title="Mikrofon"
              >
                {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={1}
                placeholder="Savol yozing, fayl yuklang yoki mikrofonni bosing..."
                className="flex-1 resize-none rounded-2xl border-2 border-border bg-background px-4 py-3 text-sm font-semibold focus:outline-none focus:border-primary max-h-40 transition-colors"
              />
              {loading ? (
                <button
                  onClick={stopGeneration}
                  className="p-3 rounded-2xl bg-destructive text-destructive-foreground flex-shrink-0 hover:opacity-90"
                  title="To'xtatish"
                >
                  <Square className="w-5 h-5 fill-current" />
                </button>
              ) : (
                <button
                  onClick={() => send()}
                  disabled={!input.trim() && !attachedText}
                  className="p-3 rounded-2xl bg-gradient-to-br from-primary to-secondary text-primary-foreground disabled:opacity-50 flex-shrink-0 shadow-md hover:shadow-lg hover:scale-105 transition-all disabled:hover:scale-100"
                  title="Yuborish"
                >
                  <Send className="w-5 h-5" />
                </button>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground font-bold text-center mt-2">
              AI xato qilishi mumkin. Muhim ma'lumotlarni tekshiring.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AiTutor;
