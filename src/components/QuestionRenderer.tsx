import { useState, useEffect, useRef } from "react";
import { CheckCircle, XCircle, GripVertical } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export type QType = "mcq" | "truefalse" | "type_answer" | "match" | "puzzle";

export interface AnyQuestion {
  id: string;
  type: QType;
  question_text: string;
  explanation?: string | null;
  difficulty?: number;
  is_boss?: boolean;
  time_limit?: number;
  // mcq
  options?: string[];
  correct_index?: number;
  correct_answer?: string;
  // truefalse
  correct_bool?: boolean;
  // type_answer
  accepted_answers?: string[];
  // match
  pairs?: { left: string; right: string }[];
  // puzzle
  items?: string[];
}

interface Props {
  question: AnyQuestion;
  // when answered, parent gets correctness + the user's normalized answer string
  onAnswered: (result: { correct: boolean; userAnswer: string; timeMs: number }) => void;
  onNext: () => void;
  // power-up: hide 2 wrong options for MCQ
  fiftyFiftyActive?: boolean;
  consumeFiftyFifty?: () => void;
  // skip
  onSkip?: () => void;
  // extra time
  extraTime?: number;
}

const QuestionRenderer = ({ question, onAnswered, onNext, fiftyFiftyActive, consumeFiftyFifty, onSkip, extraTime = 0 }: Props) => {
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [time, setTime] = useState((question.time_limit || 20) + extraTime);
  const startedAt = useRef(Date.now());

  // type-specific state
  const [mcqPick, setMcqPick] = useState<number | null>(null);
  const [tfPick, setTfPick] = useState<boolean | null>(null);
  const [typed, setTyped] = useState("");
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [matchPick, setMatchPick] = useState<{ left?: string; right?: string }>({});
  const [matched, setMatched] = useState<Record<string, string>>({});
  const [shuffledRight, setShuffledRight] = useState<string[]>([]);
  const [puzzleOrder, setPuzzleOrder] = useState<string[]>([]);
  const [hidden, setHidden] = useState<Set<number>>(new Set());

  // reset on question change
  useEffect(() => {
    setAnswered(false); setIsCorrect(false); setMcqPick(null); setTfPick(null); setTyped("");
    setFeedback(null); setMatchPick({}); setMatched({}); setHidden(new Set());
    startedAt.current = Date.now();
    setTime((question.time_limit || 20) + extraTime);
    if (question.type === "match" && question.pairs) {
      setShuffledRight([...question.pairs.map((p) => p.right)].sort(() => Math.random() - 0.5));
    }
    if (question.type === "puzzle" && question.items) {
      setPuzzleOrder([...question.items].sort(() => Math.random() - 0.5));
    }
  }, [question.id]);

  // timer
  useEffect(() => {
    if (answered) return;
    if (time <= 0) { finalize(false, ""); return; }
    const t = setTimeout(() => setTime((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [time, answered]);

  const finalize = (correct: boolean, userAnswer: string) => {
    if (answered) return;
    setAnswered(true);
    setIsCorrect(correct);
    onAnswered({ correct, userAnswer, timeMs: Date.now() - startedAt.current });
  };

  // ---- MCQ ----
  const handleMcq = (i: number) => {
    if (answered) return;
    setMcqPick(i);
    finalize(i === (question.correct_index ?? -1), String(i));
  };
  const handleFifty = () => {
    if (!fiftyFiftyActive || answered || question.type !== "mcq") return;
    const correct = question.correct_index ?? 0;
    const wrong = [0, 1, 2, 3].filter((i) => i !== correct);
    const drop = wrong.sort(() => Math.random() - 0.5).slice(0, 2);
    setHidden(new Set(drop));
    consumeFiftyFifty?.();
  };

  // ---- True/False ----
  const handleTF = (b: boolean) => {
    if (answered) return;
    setTfPick(b);
    finalize(b === question.correct_bool, String(b));
  };

  // ---- Type Answer ----
  const submitTyped = async () => {
    if (answered || !typed.trim()) return;
    setChecking(true);
    try {
      const { data, error } = await supabase.functions.invoke("check-answer", {
        body: {
          language: (typeof localStorage!=="undefined" && localStorage.getItem("eduself-lang")) || "uz", question: question.question_text,
          user_answer: typed,
          accepted_answers: question.accepted_answers || [],
        },
      });
      if (error) throw error;
      setFeedback(data?.feedback || null);
      finalize(!!data?.correct, typed);
    } catch {
      // fallback: simple compare
      const ok = (question.accepted_answers || []).some((a) => a.toLowerCase().trim() === typed.toLowerCase().trim());
      finalize(ok, typed);
    } finally {
      setChecking(false);
    }
  };

  // ---- Match ----
  const tryMatch = (left: string, right: string) => {
    if (answered) return;
    const correct = (question.pairs || []).find((p) => p.left === left)?.right === right;
    if (correct) {
      const next = { ...matched, [left]: right };
      setMatched(next);
      setMatchPick({});
      if (Object.keys(next).length === (question.pairs || []).length) {
        finalize(true, JSON.stringify(next));
      }
    } else {
      setMatchPick({});
      // small wrong feedback could be added; for now just clear
    }
  };

  // ---- Puzzle ----
  const movePuzzle = (idx: number, dir: -1 | 1) => {
    if (answered) return;
    const next = [...puzzleOrder];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setPuzzleOrder(next);
  };
  const submitPuzzle = () => {
    if (answered) return;
    const correct = JSON.stringify(puzzleOrder) === JSON.stringify(question.items || []);
    finalize(correct, puzzleOrder.join(" → "));
  };

  // ---- Render ----
  const showNext = answered;

  return (
    <div>
      {/* Header: type badge + timer + boss flag + power-ups */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <span className="px-2 py-0.5 rounded-full bg-secondary/20 text-secondary text-[10px] font-display font-black uppercase">
          {labelOf(question.type)}
        </span>
        {question.is_boss && (
          <span className="px-2 py-0.5 rounded-full bg-destructive/20 text-destructive text-[10px] font-display font-black uppercase">
            🔥 Boss
          </span>
        )}
        <div className={`ml-auto text-xs font-display font-black ${time <= 5 ? "text-destructive" : "text-accent"}`}>
          ⏱ {time}s
        </div>
      </div>

      <div className="bg-card rounded-2xl border-2 border-border p-5 shadow-card mb-4">
        <h2 className="font-display font-black text-base text-foreground">{question.question_text}</h2>
      </div>

      {/* Body per type */}
      {question.type === "mcq" && (
        <div className="space-y-2">
          {(question.options || []).map((opt, i) => {
            if (hidden.has(i) && !answered) return null;
            let style = "bg-card border-2 border-border";
            if (answered) {
              if (i === question.correct_index) style = "bg-primary/10 border-2 border-primary";
              else if (i === mcqPick) style = "bg-destructive/10 border-2 border-destructive";
            } else if (i === mcqPick) style = "bg-primary/5 border-2 border-primary";
            return (
              <button key={i} onClick={() => handleMcq(i)} disabled={answered}
                className={`w-full ${style} rounded-2xl p-3 text-left flex items-center gap-3`}>
                <span className="w-7 h-7 rounded-full bg-muted flex items-center justify-center font-display font-black text-xs shrink-0">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="font-semibold text-sm flex-1">{opt}</span>
                {answered && i === question.correct_index && <CheckCircle className="w-4 h-4 text-primary" />}
                {answered && i === mcqPick && i !== question.correct_index && <XCircle className="w-4 h-4 text-destructive" />}
              </button>
            );
          })}
          {!answered && fiftyFiftyActive && hidden.size === 0 && (
            <button onClick={handleFifty} className="w-full mt-2 btn-3d-purple px-3 py-2 rounded-2xl font-display font-black text-xs">
              50/50 ishlatish
            </button>
          )}
        </div>
      )}

      {question.type === "truefalse" && (
        <div className="grid grid-cols-2 gap-3">
          {[true, false].map((b) => {
            const sel = tfPick === b;
            const correct = answered && b === question.correct_bool;
            const wrong = answered && sel && !correct;
            const style = correct ? "bg-primary/10 border-2 border-primary" : wrong ? "bg-destructive/10 border-2 border-destructive" : sel ? "bg-primary/5 border-2 border-primary" : "bg-card border-2 border-border";
            return (
              <button key={String(b)} onClick={() => handleTF(b)} disabled={answered}
                className={`${style} h-20 rounded-2xl font-display font-black text-base flex items-center justify-center gap-2`}>
                <span>{b ? "✅" : "❌"}</span>
                <span>{b ? "To'g'ri" : "Noto'g'ri"}</span>
              </button>
            );
          })}
        </div>
      )}

      {question.type === "type_answer" && (
        <div>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} disabled={answered || checking}
            placeholder="Javobingizni yozing..."
            onKeyDown={(e) => { if (e.key === "Enter") submitTyped(); }}
            className="w-full h-12 px-4 rounded-2xl border-2 border-border bg-background font-semibold focus:border-primary focus:outline-none" />
          {!answered && (
            <button onClick={submitTyped} disabled={checking || !typed.trim()}
              className="mt-3 w-full btn-3d-green h-12 rounded-2xl font-display font-black text-sm disabled:opacity-50">
              {checking ? "Tekshirilmoqda..." : "Javobni yuborish"}
            </button>
          )}
          {answered && (
            <div className={`mt-3 rounded-2xl p-3 border-2 ${isCorrect ? "bg-primary/10 border-primary" : "bg-destructive/10 border-destructive"}`}>
              <p className="text-sm font-semibold">{feedback || (isCorrect ? "To'g'ri!" : `To'g'ri javob: ${(question.accepted_answers || [])[0] || ""}`)}</p>
            </div>
          )}
        </div>
      )}

      {question.type === "match" && question.pairs && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            {question.pairs.map((p) => {
              const isMatched = !!matched[p.left];
              const isPicked = matchPick.left === p.left;
              return (
                <button key={p.left} onClick={() => !isMatched && setMatchPick((m) => ({ ...m, left: p.left }))}
                  disabled={isMatched || answered}
                  className={`w-full p-3 rounded-2xl text-left text-sm font-semibold ${isMatched ? "bg-primary/10 border-2 border-primary opacity-60" : isPicked ? "bg-primary/20 border-2 border-primary" : "bg-card border-2 border-border"}`}>
                  {p.left} {isMatched && "→ " + matched[p.left]}
                </button>
              );
            })}
          </div>
          <div className="space-y-2">
            {shuffledRight.map((r) => {
              const used = Object.values(matched).includes(r);
              const isPicked = matchPick.right === r;
              return (
                <button key={r} onClick={() => {
                  if (used || answered) return;
                  if (matchPick.left) tryMatch(matchPick.left, r);
                  else setMatchPick((m) => ({ ...m, right: r }));
                }}
                  disabled={used || answered}
                  className={`w-full p-3 rounded-2xl text-left text-sm font-semibold ${used ? "opacity-30" : isPicked ? "bg-secondary/20 border-2 border-secondary" : "bg-card border-2 border-border"}`}>
                  {r}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {question.type === "puzzle" && (
        <div className="space-y-2">
          {puzzleOrder.map((it, i) => (
            <div key={it} className="flex items-center gap-2 bg-card border-2 border-border rounded-2xl p-3">
              <GripVertical className="w-4 h-4 text-muted-foreground" />
              <span className="flex-1 font-semibold text-sm">{i + 1}. {it}</span>
              <button onClick={() => movePuzzle(i, -1)} disabled={i === 0 || answered} className="w-8 h-8 rounded-lg bg-muted disabled:opacity-30 font-black">↑</button>
              <button onClick={() => movePuzzle(i, 1)} disabled={i === puzzleOrder.length - 1 || answered} className="w-8 h-8 rounded-lg bg-muted disabled:opacity-30 font-black">↓</button>
            </div>
          ))}
          {!answered && (
            <button onClick={submitPuzzle} className="mt-2 w-full btn-3d-green h-12 rounded-2xl font-display font-black text-sm">
              Tartibni tasdiqlash
            </button>
          )}
        </div>
      )}

      {answered && question.explanation && (
        <div className="mt-4 bg-info/10 rounded-2xl p-4 border border-info/20">
          <p className="text-sm font-semibold">💡 {question.explanation}</p>
        </div>
      )}

      <div className="mt-4 flex gap-2">
        {!answered && onSkip && (
          <button onClick={onSkip} className="flex-1 btn-3d-gray h-12 rounded-2xl font-display font-black text-sm">
            O'tkazish
          </button>
        )}
        {showNext && (
          <button onClick={onNext} className="flex-1 btn-3d-green h-12 rounded-2xl font-display font-black text-sm">
            Keyingisi →
          </button>
        )}
      </div>
    </div>
  );
};

const labelOf = (t: QType) => ({
  mcq: "Test", truefalse: "T/N", type_answer: "Yozma", match: "Moslashtir", puzzle: "Tartibla",
})[t];

export default QuestionRenderer;
