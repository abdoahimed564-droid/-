import { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  Check,
  Copy,
  Flame,
  Gamepad2,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
  Wind,
  X,
} from 'lucide-react';

export type BuilderMiniToolKind =
  | 'stopwatch'
  | 'calculator'
  | 'word-counter'
  | 'percent-calc'
  | 'discount-calc'
  | 'age-calc'
  | 'temp-c-f'
  | 'km-miles'
  | 'kg-lbs'
  | 'todo-list'
  | 'expense-note'
  | 'breathing-478'
  | 'text-transform'
  | 'reaction-test'
  | 'clicker-turbo'
  | 'guess-number'
  | 'riddle'
  | 'qr-share';

export interface BuilderMiniToolState {
  kind: BuilderMiniToolKind;
  title?: string;
  initialMode?: 'base64-encode' | 'base64-decode' | 'reverse' | 'upper' | 'lower' | 'json';
  riddle?: { q: string; a: string };
}

interface BuilderMiniToolModalProps {
  tool: BuilderMiniToolState | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const TODO_STORAGE_KEY = 'haven_custom_todo_v1';
const EXPENSE_STORAGE_KEY = 'haven_custom_expenses_v1';

function safeEvaluateMath(expr: string): string {
  const cleaned = expr.replace(/[^0-9+\-*/().%\s]/g, '').trim();
  if (!cleaned) return '0';
  try {
    const fn = new Function(`return (${cleaned});`);
    const result = fn();
    if (typeof result === 'number' && Number.isFinite(result)) {
      return String(Math.round(result * 100000) / 100000);
    }
    return 'خطأ';
  } catch {
    return 'خطأ';
  }
}

export function BuilderMiniToolModal({ tool, onClose, onNotify }: BuilderMiniToolModalProps) {
  // Calculator state
  const [calcExpr, setCalcExpr] = useState('');
  const [calcResult, setCalcResult] = useState('0');

  // Stopwatch state
  const [swRunning, setSwRunning] = useState(false);
  const [swMs, setSwMs] = useState(0);
  const swLastRef = useRef<number | null>(null);

  // Text & Converter shared states
  const [textInput, setTextInput] = useState('');
  const [textOutput, setTextOutput] = useState('');
  const [numA, setNumA] = useState('100');
  const [numB, setNumB] = useState('25');
  const [birthDate, setBirthDate] = useState('2000-01-01');

  // To-Do list
  const [todos, setTodos] = useState<Array<{ id: string; text: string; done: boolean }>>(() => {
    try {
      const raw = window.localStorage.getItem(TODO_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Array<{ id: string; text: string; done: boolean }>) : [];
    } catch {
      return [];
    }
  });
  const [todoInput, setTodoInput] = useState('');

  // Expenses
  const [expenses, setExpenses] = useState<Array<{ id: string; title: string; amount: number }>>(
    () => {
      try {
        const raw = window.localStorage.getItem(EXPENSE_STORAGE_KEY);
        return raw
          ? (JSON.parse(raw) as Array<{ id: string; title: string; amount: number }>)
          : [];
      } catch {
        return [];
      }
    }
  );
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');

  // Breathing 4-7-8
  const [breathTick, setBreathTick] = useState(0);

  // Reaction test
  const [reactPhase, setReactPhase] = useState<'idle' | 'waiting' | 'ready' | 'done'>('idle');
  const [reactMs, setReactMs] = useState<number | null>(null);
  const reactStartRef = useRef(0);
  const reactTimerRef = useRef<number | null>(null);

  // Turbo clicker
  const [turboPhase, setTurboPhase] = useState<'idle' | 'running' | 'done'>('idle');
  const [turboClicks, setTurboClicks] = useState(0);
  const [turboLeft, setTurboLeft] = useState(5);

  // Guess number
  const [secretNum, setSecretNum] = useState(() => Math.floor(Math.random() * 50) + 1);
  const [guessInput, setGuessInput] = useState('');
  const [guessHint, setGuessHint] = useState('خمن رقماً بين 1 و 50');
  const [guessTries, setGuessTries] = useState(0);

  // Riddle reveal
  const [showRiddleAnswer, setShowRiddleAnswer] = useState(false);

  // Reset per tool open
  useEffect(() => {
    if (!tool) return;
    setShowRiddleAnswer(false);
    setReactPhase('idle');
    setReactMs(null);
    setTurboPhase('idle');
    setTurboClicks(0);
    setTurboLeft(5);
    setTextInput('');
    setTextOutput('');
    if (tool.kind === 'guess-number') {
      setSecretNum(Math.floor(Math.random() * 50) + 1);
      setGuessInput('');
      setGuessHint('خمن رقماً بين 1 و 50');
      setGuessTries(0);
    }
    return () => {
      if (reactTimerRef.current) window.clearTimeout(reactTimerRef.current);
    };
  }, [tool]);

  // Stopwatch loop
  useEffect(() => {
    if (!tool || tool.kind !== 'stopwatch' || !swRunning) {
      swLastRef.current = null;
      return;
    }
    swLastRef.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      if (swLastRef.current !== null) {
        setSwMs((prev) => prev + (now - swLastRef.current!));
      }
      swLastRef.current = now;
    }, 50);
    return () => window.clearInterval(id);
  }, [tool, swRunning]);

  // Breathing 4-7-8 loop (19 sec cycle)
  useEffect(() => {
    if (!tool || tool.kind !== 'breathing-478') return;
    setBreathTick(0);
    const id = window.setInterval(() => {
      setBreathTick((t) => (t + 1) % 19);
    }, 1000);
    return () => window.clearInterval(id);
  }, [tool]);

  // Turbo clicker timer
  useEffect(() => {
    if (!tool || tool.kind !== 'clicker-turbo' || turboPhase !== 'running') return;
    const id = window.setInterval(() => {
      setTurboLeft((prev) => {
        if (prev <= 1) {
          setTurboPhase('done');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [tool, turboPhase]);

  if (!tool) return null;

  const saveTodos = (next: Array<{ id: string; text: string; done: boolean }>) => {
    setTodos(next);
    try {
      window.localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const saveExpenses = (next: Array<{ id: string; title: string; amount: number }>) => {
    setExpenses(next);
    try {
      window.localStorage.setItem(EXPENSE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const copyTextNow = (val: string) => {
    if (!val) return;
    void navigator.clipboard.writeText(val).then(() => onNotify('تم النسخ للحافظة!'));
  };

  const formatSw = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const tenths = Math.floor((ms % 1000) / 100);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  };

  const transformText = (mode: NonNullable<BuilderMiniToolState['initialMode']>, src: string) => {
    try {
      switch (mode) {
        case 'base64-encode':
          return btoa(unescape(encodeURIComponent(src)));
        case 'base64-decode':
          return decodeURIComponent(escape(atob(src.trim())));
        case 'reverse':
          return Array.from(src).reverse().join('');
        case 'upper':
          return src.toUpperCase();
        case 'lower':
          return src.toLowerCase();
        case 'json':
          return JSON.stringify(JSON.parse(src), null, 2);
      }
    } catch {
      return 'النص المدخل غير صالح لهذه العملية!';
    }
  };

  const breathPhase =
    breathTick < 4
      ? { label: `شهيق عميق (${4 - breathTick})`, color: 'bg-emerald-500/20 border-emerald-400 text-emerald-200', scale: 'scale-110' }
      : breathTick < 11
        ? { label: `احبس النفس (${11 - breathTick})`, color: 'bg-amber-500/20 border-amber-400 text-amber-200', scale: 'scale-125' }
        : { label: `زفير هادئ (${19 - breathTick})`, color: 'bg-sky-500/20 border-sky-400 text-sky-200', scale: 'scale-95' };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-white">
            {tool.kind === 'calculator' || tool.kind === 'percent-calc' || tool.kind === 'discount-calc' ? (
              <Calculator className="w-4 h-4 text-emerald-400" />
            ) : tool.kind === 'stopwatch' ? (
              <Timer className="w-4 h-4 text-sky-400" />
            ) : tool.kind === 'breathing-478' ? (
              <Wind className="w-4 h-4 text-teal-400" />
            ) : tool.kind === 'reaction-test' || tool.kind === 'clicker-turbo' || tool.kind === 'guess-number' ? (
              <Gamepad2 className="w-4 h-4 text-fuchsia-400" />
            ) : (
              <Sparkles className="w-4 h-4 text-emerald-400" />
            )}
            <span>{tool.title || 'أداة تفاعلية'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {tool.kind === 'stopwatch' && (
            <div className="text-center space-y-4">
              <div className="font-mono text-4xl font-bold tabular-nums text-emerald-400 py-3 rounded-xl bg-slate-950 border border-slate-800">
                {formatSw(swMs)}
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setSwRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{swRunning ? 'إيقاف مؤقت' : 'ابدأ'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSwRunning(false);
                    setSwMs(0);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>تصفير</span>
                </button>
              </div>
            </div>
          )}

          {tool.kind === 'calculator' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-left font-mono">
                <div className="text-xs text-slate-400 min-h-[18px] break-all">{calcExpr || '0'}</div>
                <div className="text-2xl font-bold text-emerald-400 mt-1">{calcResult}</div>
              </div>
              <div className="grid grid-cols-4 gap-2" dir="ltr">
                {['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', 'C', '+'].map(
                  (key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        if (key === 'C') {
                          setCalcExpr('');
                          setCalcResult('0');
                        } else {
                          const next = calcExpr + key;
                          setCalcExpr(next);
                          if (!/[+\-*/]$/.test(next)) {
                            setCalcResult(safeEvaluateMath(next));
                          }
                        }
                      }}
                      className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-mono font-semibold text-white"
                    >
                      {key}
                    </button>
                  )
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  const res = safeEvaluateMath(calcExpr);
                  setCalcResult(res);
                  if (res !== 'خطأ') setCalcExpr(res);
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold"
              >
                = احسب الناتج
              </button>
            </div>
          )}

          {tool.kind === 'word-counter' && (
            <div className="space-y-3">
              <textarea
                rows={4}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="الصق أو اكتب النص هنا..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-lg font-bold text-emerald-400">
                    {textInput.trim() ? textInput.trim().split(/\s+/).length : 0}
                  </div>
                  <div className="text-[11px] text-slate-400">كلمة</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-lg font-bold text-sky-400">{textInput.length}</div>
                  <div className="text-[11px] text-slate-400">حرف</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-lg font-bold text-amber-400">
                    {textInput ? textInput.split(/\n/).length : 0}
                  </div>
                  <div className="text-[11px] text-slate-400">سطر</div>
                </div>
              </div>
            </div>
          )}

          {(tool.kind === 'percent-calc' || tool.kind === 'discount-calc') && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    {tool.kind === 'discount-calc' ? 'السعر الأصلي' : 'المبلغ / الرقم'}
                  </label>
                  <input
                    type="number"
                    value={numA}
                    onChange={(e) => setNumA(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">النسبة المئوية (%)</label>
                  <input
                    type="number"
                    value={numB}
                    onChange={(e) => setNumB(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-1">
                {(() => {
                  const a = Number(numA) || 0;
                  const b = Number(numB) || 0;
                  const part = (a * b) / 100;
                  if (tool.kind === 'discount-calc') {
                    return (
                      <>
                        <div className="text-xs text-slate-400">قيمة الخصم: {part.toFixed(2)}</div>
                        <div className="text-2xl font-bold text-emerald-400">
                          السعر النهائي: {(a - part).toFixed(2)}
                        </div>
                      </>
                    );
                  }
                  return (
                    <div className="text-2xl font-bold text-emerald-400">
                      {b}% من {a} = {part.toFixed(2)}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {tool.kind === 'age-calc' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">تاريخ الميلاد:</label>
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center">
                {(() => {
                  const dob = new Date(birthDate);
                  const now = new Date();
                  if (Number.isNaN(dob.getTime()) || dob > now) {
                    return <span className="text-xs text-amber-300">اختر تاريخ ميلاد صحيحاً.</span>;
                  }
                  let years = now.getFullYear() - dob.getFullYear();
                  let months = now.getMonth() - dob.getMonth();
                  let days = now.getDate() - dob.getDate();
                  if (days < 0) {
                    months -= 1;
                    days += 30;
                  }
                  if (months < 0) {
                    years -= 1;
                    months += 12;
                  }
                  return (
                    <div className="text-base font-bold text-emerald-400">
                      عمرك: {years} سنة و {months} شهر و {days} يوم
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {(tool.kind === 'temp-c-f' || tool.kind === 'km-miles' || tool.kind === 'kg-lbs') && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  {tool.kind === 'temp-c-f'
                    ? 'أدخل الدرجة المئوية (°C):'
                    : tool.kind === 'km-miles'
                      ? 'أدخل المسافة بالكيلومتر:'
                      : 'أدخل الوزن بالكيلوجرام:'}
                </label>
                <input
                  type="number"
                  value={numA}
                  onChange={(e) => setNumA(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center text-lg font-bold text-emerald-400">
                {(() => {
                  const v = Number(numA) || 0;
                  if (tool.kind === 'temp-c-f') return `${v} °C = ${((v * 9) / 5 + 32).toFixed(1)} °F`;
                  if (tool.kind === 'km-miles') return `${v} كم = ${(v * 0.621371).toFixed(2)} ميل`;
                  return `${v} كجم = ${(v * 2.20462).toFixed(2)} باوند`;
                })()}
              </div>
            </div>
          )}

          {tool.kind === 'text-transform' && (
            <div className="space-y-3">
              <textarea
                rows={3}
                value={textInput}
                onChange={(e) => {
                  const v = e.target.value;
                  setTextInput(v);
                  setTextOutput(transformText(tool.initialMode || 'base64-encode', v));
                }}
                placeholder="اكتب أو الصق النص هنا..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono"
              />
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-300 min-h-[70px] whitespace-pre-wrap break-all">
                {textOutput || 'ستظهر النتيجة هنا فوراً...'}
              </div>
              <button
                type="button"
                onClick={() => copyTextNow(textOutput)}
                disabled={!textOutput}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-40"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>نسخ النتيجة</span>
              </button>
            </div>
          )}

          {tool.kind === 'todo-list' && (
            <div className="space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!todoInput.trim()) return;
                  saveTodos([...todos, { id: String(Date.now()), text: todoInput.trim(), done: false }]);
                  setTodoInput('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={todoInput}
                  onChange={(e) => setTodoInput(e.target.value)}
                  placeholder="أضف مهمة جديدة..."
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>
              <div className="max-h-56 overflow-y-auto space-y-1.5">
                {todos.length === 0 && (
                  <p className="text-center text-xs text-slate-400 py-4">لا توجد مهام مسجلة بعد.</p>
                )}
                {todos.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 p-2 rounded-xl bg-slate-950 border border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        saveTodos(
                          todos.map((t) => (t.id === item.id ? { ...t, done: !t.done } : t))
                        )
                      }
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        item.done
                          ? 'bg-emerald-600 border-emerald-500 text-white'
                          : 'border-slate-600'
                      }`}
                    >
                      {item.done && <Check className="w-3 h-3" />}
                    </button>
                    <span
                      className={`flex-1 text-xs ${
                        item.done ? 'line-through text-slate-500' : 'text-slate-100'
                      }`}
                    >
                      {item.text}
                    </span>
                    <button
                      type="button"
                      onClick={() => saveTodos(todos.filter((t) => t.id !== item.id))}
                      className="text-slate-500 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tool.kind === 'expense-note' && (
            <div className="space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Number(expAmount);
                  if (!expTitle.trim() || !Number.isFinite(amt) || amt <= 0) return;
                  saveExpenses([
                    ...expenses,
                    { id: String(Date.now()), title: expTitle.trim(), amount: amt },
                  ]);
                  setExpTitle('');
                  setExpAmount('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="البند (قهوة، اشتراك...)"
                  className="flex-1 px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <input
                  type="number"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="المبلغ"
                  className="w-24 px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>
              <div className="max-h-48 overflow-y-auto space-y-1.5">
                {expenses.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                  >
                    <span>{ex.title}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-amber-300">{ex.amount}</span>
                      <button
                        type="button"
                        onClick={() => saveExpenses(expenses.filter((x) => x.id !== ex.id))}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs font-bold">
                <span>الإجمالي:</span>
                <span className="text-emerald-400 font-mono">
                  {expenses.reduce((acc, x) => acc + x.amount, 0).toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {tool.kind === 'breathing-478' && (
            <div className="py-6 flex flex-col items-center gap-4">
              <div
                className={`w-40 h-40 rounded-full border-2 flex items-center justify-center text-center p-4 font-bold text-sm transition-all duration-700 ${breathPhase.color} ${breathPhase.scale}`}
              >
                {breathPhase.label}
              </div>
              <p className="text-xs text-slate-400 text-center">
                اتبع الدائرة: 4 ثوانٍ شهيق، 7 حبس نفس، 8 زفير هادئ.
              </p>
            </div>
          )}

          {tool.kind === 'reaction-test' && (
            <div className="space-y-3 text-center">
              <button
                type="button"
                onClick={() => {
                  if (reactPhase === 'idle' || reactPhase === 'done') {
                    setReactPhase('waiting');
                    setReactMs(null);
                    const delay = 1200 + Math.random() * 2500;
                    reactTimerRef.current = window.setTimeout(() => {
                      reactStartRef.current = performance.now();
                      setReactPhase('ready');
                    }, delay);
                  } else if (reactPhase === 'waiting') {
                    if (reactTimerRef.current) window.clearTimeout(reactTimerRef.current);
                    setReactPhase('idle');
                    onNotify('ضغطت مبكراً قبل اللون الأخضر!');
                  } else if (reactPhase === 'ready') {
                    const diff = Math.round(performance.now() - reactStartRef.current);
                    setReactMs(diff);
                    setReactPhase('done');
                  }
                }}
                className={`w-full h-40 rounded-2xl border font-bold text-base transition-colors ${
                  reactPhase === 'ready'
                    ? 'bg-emerald-600 border-emerald-400 text-white'
                    : reactPhase === 'waiting'
                      ? 'bg-rose-600/80 border-rose-400 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700'
                }`}
              >
                {reactPhase === 'idle' && 'اضغط هنا لبدء الاختبار'}
                {reactPhase === 'waiting' && 'انتظر اللون الأخضر...'}
                {reactPhase === 'ready' && 'اضغط الآن فوراً!'}
                {reactPhase === 'done' && `سرعتك: ${reactMs} مللي ثانية! (اضغط للإعادة)`}
              </button>
            </div>
          )}

          {tool.kind === 'clicker-turbo' && (
            <div className="space-y-4 text-center">
              <div className="flex items-center justify-around p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div>
                  <div className="text-[11px] text-slate-400">النقرات</div>
                  <div className="text-2xl font-bold text-emerald-400">{turboClicks}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">الوقت المتبقي</div>
                  <div className="text-2xl font-bold text-amber-400">{turboLeft}ث</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (turboPhase === 'idle' || turboPhase === 'done') {
                    setTurboClicks(1);
                    setTurboLeft(5);
                    setTurboPhase('running');
                  } else {
                    setTurboClicks((c) => c + 1);
                  }
                }}
                className="w-full py-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 active:scale-95 text-white font-bold text-base flex items-center justify-center gap-2 transition-transform"
              >
                <Flame className="w-5 h-5" />
                <span>
                  {turboPhase === 'idle'
                    ? 'اضغط هنا للبدء والنقر السريع!'
                    : turboPhase === 'running'
                      ? 'اضغط بأقصى سرعة!'
                      : `انتهى الوقت! (${turboClicks} ضغطة) — اضغط للإعادة`}
                </span>
              </button>
            </div>
          )}

          {tool.kind === 'guess-number' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs font-semibold text-emerald-300">
                {guessHint} {guessTries > 0 ? `(المحاولات: ${guessTries})` : ''}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = Number(guessInput);
                  if (!Number.isFinite(val)) return;
                  const nextTries = guessTries + 1;
                  setGuessTries(nextTries);
                  if (val === secretNum) {
                    setGuessHint(`🎉 أحسنت! الرقم الصحيح هو ${secretNum} في ${nextTries} محاولة!`);
                  } else if (val < secretNum) {
                    setGuessHint('⬆️ الرقم السري أكبر من ذلك!');
                  } else {
                    setGuessHint('⬇️ الرقم السري أصغر من ذلك!');
                  }
                  setGuessInput('');
                }}
                className="flex gap-2"
              >
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={guessInput}
                  onChange={(e) => setGuessInput(e.target.value)}
                  placeholder="أدخل رقماً (1 - 50)"
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  تحقق
                </button>
              </form>
            </div>
          )}

          {tool.kind === 'riddle' && tool.riddle && (
            <div className="space-y-3 text-center">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-sm font-semibold text-white">
                {tool.riddle.q}
              </div>
              {showRiddleAnswer ? (
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-sm font-bold text-emerald-300">
                  الإجابة: {tool.riddle.a}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowRiddleAnswer(true)}
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  إظهار الحل
                </button>
              )}
            </div>
          )}

          {tool.kind === 'qr-share' && (
            <div className="space-y-3 text-center">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-300 break-all" dir="ltr">
                {window.location.href}
              </div>
              <button
                type="button"
                onClick={() => copyTextNow(window.location.href)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                <Copy className="w-4 h-4" />
                <span>نسخ رابط الصفحة</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
