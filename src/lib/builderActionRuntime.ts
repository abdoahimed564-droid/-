export type SynthSoundId =
  | 'click'
  | 'chime'
  | 'success'
  | 'alert'
  | 'bell'
  | 'laser'
  | 'coin'
  | 'levelup'
  | 'error'
  | 'pop'
  | 'piano-c'
  | 'arpeggio'
  | 'doorbell'
  | 'ping'
  | 'kick'
  | 'snare'
  | 'zen'
  | 'jump8bit'
  | 'powerup8bit';

let whiteNoiseCtx: AudioContext | null = null;
let whiteNoiseGain: GainNode | null = null;

export function toggleWhiteNoiseAudio(): boolean {
  try {
    if (whiteNoiseCtx) {
      void whiteNoiseCtx.close();
      whiteNoiseCtx = null;
      whiteNoiseGain = null;
      return false;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;
    const ctx = new AudioCtx();
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 1.8;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;

    const gain = ctx.createGain();
    gain.gain.value = 0.14;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    whiteNoiseCtx = ctx;
    whiteNoiseGain = gain;
    return true;
  } catch {
    whiteNoiseCtx = null;
    whiteNoiseGain = null;
    return false;
  }
}

export function playExtendedSynthSound(kind: SynthSoundId) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType = 'sine',
      vol = 0.08,
      endFreq?: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + startOffset + duration);
      }
      gain.gain.setValueAtTime(vol, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    switch (kind) {
      case 'click':
        playTone(720, 0, 0.08, 'sine', 0.04);
        break;
      case 'chime':
        [523.25, 659.25, 783.99].forEach((f, i) => playTone(f, i * 0.08, 0.28, 'sine', 0.08));
        break;
      case 'success':
        [587.33, 880].forEach((f, i) => playTone(f, i * 0.08, 0.28, 'sine', 0.08));
        break;
      case 'alert':
        [880, 660, 880].forEach((f, i) => playTone(f, i * 0.09, 0.25, 'triangle', 0.09));
        break;
      case 'bell':
        playTone(1046.5, 0, 0.45, 'sine', 0.09);
        playTone(2093, 0, 0.22, 'sine', 0.03);
        break;
      case 'laser':
        playTone(1200, 0, 0.24, 'sawtooth', 0.06, 140);
        break;
      case 'coin':
        playTone(987.77, 0, 0.09, 'square', 0.05);
        playTone(1318.51, 0.08, 0.26, 'square', 0.05);
        break;
      case 'levelup':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          playTone(f, i * 0.07, 0.22, 'triangle', 0.08)
        );
        break;
      case 'error':
        playTone(210, 0, 0.16, 'sawtooth', 0.06);
        playTone(165, 0.12, 0.22, 'sawtooth', 0.06);
        break;
      case 'pop':
        playTone(320, 0, 0.09, 'sine', 0.09, 780);
        break;
      case 'piano-c':
        [261.63, 329.63, 392.0, 523.25].forEach((f) => playTone(f, 0, 0.65, 'triangle', 0.05));
        break;
      case 'arpeggio':
        [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((f, i) =>
          playTone(f, i * 0.06, 0.3, 'sine', 0.07)
        );
        break;
      case 'doorbell':
        playTone(783.99, 0, 0.3, 'sine', 0.09);
        playTone(622.25, 0.26, 0.48, 'sine', 0.09);
        break;
      case 'ping':
        playTone(880, 0, 0.22, 'sine', 0.07, 940);
        break;
      case 'kick':
        playTone(150, 0, 0.22, 'sine', 0.18, 42);
        break;
      case 'snare':
        playTone(360, 0, 0.11, 'triangle', 0.11, 130);
        break;
      case 'zen':
        playTone(293.66, 0, 1.3, 'sine', 0.08);
        playTone(587.33, 0, 1.0, 'sine', 0.03);
        break;
      case 'jump8bit':
        playTone(240, 0, 0.18, 'square', 0.05, 680);
        break;
      case 'powerup8bit':
        [330, 392, 494, 587, 659, 784].forEach((f, i) =>
          playTone(f, i * 0.05, 0.14, 'square', 0.045)
        );
        break;
    }
  } catch {
    // ignore audio block
  }
}

export function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export const AR_QUOTES = [
  'النجاح هو مجموع خطوات صغيرة تتكرر كل يوم بثبات.',
  'أفضل وقت للبدء هو الآن، وأفضل مكان هو من حيث أنت.',
  'البساطة هي قمة الذكاء والتصميم المتقن.',
  'كل فكرة عظيمة بدأت بزر صغير وتجربة جريئة.',
  'لا تنتظر الفرصة المثالية، بل اصنعها بيديك.',
  'الإصرار يهزم الموهبة عندما تتوقف الموهبة عن العمل.',
];

export const AR_SECURITY_TIPS = [
  'استخدم دائماً كلمات مرور فريدة وطويلة لكل حساب مهم.',
  'تحقق من بصمة التشفير (Safety Number) عند بدء محادثة حساسة.',
  'فعّل ستار الخصوصية عند الابتعاد عن جهازك في الأماكن العامة.',
  'الرسائل المؤقتة تساعد على تقليل الأثر الرقمي في المحادثات.',
  'لا تشارك رموز التحقق أو مفاتيح النسخ الاحتياطي مع أي شخص.',
];

export const AR_FORTUNES = [
  'اليوم يحمل لك أخباراً مفرحة وفرصة غير متوقعة!',
  'فكرة تعمل عليها الآن ستحقق نجاحاً أكبر مما تتوقع.',
  'شخص عزيز سيتواصل معك برسالة تسعد يومك.',
  'طاقتك الإبداعية اليوم في أعلى مستوياتها — استغلها!',
  'خطوة جريئة واحدة اليوم ستوفر عليك أسابيع من الانتظار.',
];

export const AR_MAGIC_8BALL = [
  'نعم بالتأكيد، توكل على الله!',
  'كل المؤشرات تقول: نعم!',
  'الأمر يبدو مبشراً جداً.',
  'ربما، جرّب إعادة التفكير بهدوء.',
  'اسأل مرة أخرى بعد قليل.',
  'لا تعتمد على ذلك حالياً.',
  'الأفضل الانتظار لفرصة أنسب.',
  'نعم، وبنجاح باهر!',
];

export const AR_WOULD_YOU_RATHER = [
  'لو خيروك: تسافر لأي دولة مجاناً سنة كاملة أو تتعلم أي 5 مهارات في أسبوع؟',
  'لو خيروك: تعيش بدون إنترنت شهراً أو بدون هاتف ذكي 3 أشهر؟',
  'لو خيروك: قراءة أفكار الناس أو السفر عبر الزمن؟',
  'لو خيروك: العمل من الشاطئ مدى الحياة أو امتلاك قصر في مدينة صاخبة؟',
  'لو خيروك: تتقن كل لغات العالم أو تتكلم مع الحيوانات؟',
];

export const AR_TRUTH_PROMPTS = [
  'ما أكثر تطبيق تفتحه يومياً فور استيقاظك؟',
  'ما أجمل مفاجأة حصلت لك هذا العام؟',
  'ما المهارة التي تتمنى لو أتقنتها من الصغر؟',
  'ما أكثر فيلم أو مسلسل يمكنك مشاهدته 5 مرات دون ملل؟',
  'ما أفضل قرار اتخذته مؤخراً؟',
];

export const AR_DARE_PROMPTS = [
  'أرسل إيموجي 🔥 أو ❤️ لآخر صديق تحدثت معه الآن!',
  'اكتب رسالة تشجيعية لطيفة في ملاحظاتك أو لأقرب صديق.',
  'اشرب كوب ماء كامل الآن قبل الضغط على أي زر آخر!',
  'تنفس بعمق 3 مرات وابتسم لمدة 10 ثوانٍ!',
  'جرّب تغيير لون الواجهة أو الثيم واختر لوناً جديداً اليوم.',
];

export const AR_RIDDLES: Array<{ q: string; a: string }> = [
  { q: 'ما الشيء الذي كلما أخذت منه كبر؟', a: 'الحفرة!' },
  { q: 'ما الشيء الذي يمشي بلا أرجل ويبكي بلا عيون؟', a: 'السحاب!' },
  { q: 'له أسنان ولا يعض، فما هو؟', a: 'المشط!' },
  { q: 'ما الشيء الذي يكتب ولا يقرأ؟', a: 'القلم!' },
  { q: 'تراه في الليل ثلاث مرات وفي النهار مرة واحدة، فما هو؟', a: 'حرف اللام!' },
];

export const AR_FUN_FACTS = [
  'هل تعلم؟ العسل الطبيعي لا يفسد أبداً حتى بعد آلاف السنين.',
  'هل تعلم؟ للأخطبوط 3 قلوب ودمه أزرق اللون!',
  'هل تعلم؟ بصمة لسان كل إنسان فريدة تماماً مثل بصمة إصبعه.',
  'هل تعلم؟ كوكب الزهرة يدور حول نفسه ببطء شديد لدرجة أن يومه أطول من سنته!',
  'هل تعلم؟ الموز يُصنّف علمياً كنوع من التوت بينما الفراولة ليست كذلك!',
];

export const AR_JOKES = [
  'مبرمج ذهب للسوبر ماركت فقالت له زوجته: اشترِ علبة حليب، وإن وجدت بيضاً اشترِ ستة. فعاد بـ 6 علب حليب وقال: كان عندهم بيض!',
  'لماذا يرتدي المبرمج نظارة؟ لأن لغة C# حادة على عينيه!',
  'كم مبرمج نحتاج لتغيير مصباح؟ ولا واحد، فهذه مشكلة Hardware!',
  'دخل صفر وثمانية المطعم، فقال الثمانية للصفر: ما أحلى الحزام على خصرك!',
];

export const AR_COMPLIMENTS = [
  'أنت تصنع فرقاً رائعاً بتواجدك اليوم!',
  'ذوقك وإبداعك يظهران في كل تفصيلة تختارها.',
  'استمر! خطواتك الحالية تقودك لشيء عظيم.',
  'طاقتك الإيجابية تجعل المكان أجمل للجميع.',
];

export const AR_SPIN_PRIZES = [
  '🎁 جائزة التميز الذهبية +100 نقطة معنوية!',
  '🚀 تسارع خارق لبقية اليوم!',
  '👑 لقب ملك الحظ اليوم!',
  '💎 جوهرة الإبداع النادرة!',
  '✨ طاقة إلهام مضاعفة!',
  '🎯 ضربة حظ موفقة 100%!',
];

export function insertTextIntoActiveComposer(snippet: string): boolean {
  const candidates = Array.from(
    document.querySelectorAll('textarea, input[type="text"], input:not([type])')
  ).filter((el): el is HTMLInputElement | HTMLTextAreaElement => {
    if (!(el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement)) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 80 && rect.height > 20 && !el.disabled && !el.readOnly;
  });

  const target =
    (document.activeElement instanceof HTMLTextAreaElement ||
    document.activeElement instanceof HTMLInputElement
      ? document.activeElement
      : null) || candidates[candidates.length - 1];

  if (!target) return false;

  const start = target.selectionStart ?? target.value.length;
  const end = target.selectionEnd ?? target.value.length;
  const nextVal = target.value.slice(0, start) + snippet + target.value.slice(end);

  const proto =
    target instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (nativeSetter) {
    nativeSetter.call(target, nextVal);
  } else {
    target.value = nextVal;
  }
  target.dispatchEvent(new Event('input', { bubbles: true }));
  target.focus();
  const nextPos = start + snippet.length;
  try {
    target.setSelectionRange(nextPos, nextPos);
  } catch {
    // ignore selection error
  }
  return true;
}

export function clearActiveComposer(): boolean {
  const candidates = Array.from(document.querySelectorAll('textarea')).filter((el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 80 && rect.height > 20 && !el.disabled;
  });
  const target = candidates[candidates.length - 1];
  if (!target) return false;
  const nativeSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
  if (nativeSetter) {
    nativeSetter.call(target, '');
  } else {
    target.value = '';
  }
  target.dispatchEvent(new Event('input', { bubbles: true }));
  target.focus();
  return true;
}

export function triggerHeaderButtonByLabel(keywords: string[]): boolean {
  const buttons = Array.from(document.querySelectorAll('button'));
  for (const btn of buttons) {
    const label = `${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('title') || ''} ${btn.textContent || ''}`.toLowerCase();
    if (keywords.some((kw) => label.includes(kw.toLowerCase()))) {
      btn.click();
      return true;
    }
  }
  return false;
}

export function generateStrongPassword(len = 16): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+=';
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join('');
}

export function generateRandomHexColor(): string {
  const hex = Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, '0');
  return `#${hex.toUpperCase()}`;
}

export function applyDynamicFilterStyle(filterStr: string, extraCss?: string) {
  const root = document.documentElement;
  root.style.filter = filterStr;
  if (extraCss !== undefined) {
    let styleEl = document.getElementById('haven-fx-runtime-style') as HTMLStyleElement | null;
    if (!extraCss) {
      styleEl?.remove();
    } else {
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'haven-fx-runtime-style';
        document.head.appendChild(styleEl);
      }
      styleEl.textContent = extraCss;
    }
  }
}

export function applyAccentThemeCss(accentHex: string | null) {
  const existing = document.getElementById('haven-accent-override-style');
  if (!accentHex) {
    existing?.remove();
    return;
  }
  const styleEl =
    (existing as HTMLStyleElement | null) ||
    (() => {
      const s = document.createElement('style');
      s.id = 'haven-accent-override-style';
      document.head.appendChild(s);
      return s;
    })();
  styleEl.textContent = `
    .bg-emerald-600, .dark\\:bg-emerald-600 { background-color: ${accentHex} !important; }
    .text-emerald-600, .dark\\:text-emerald-400 { color: ${accentHex} !important; }
    .border-emerald-500, .border-emerald-600 { border-color: ${accentHex} !important; }
  `;
}

export function applyStylePresetCss(cssText: string | null) {
  const existing = document.getElementById('haven-style-preset-override');
  if (!cssText) {
    existing?.remove();
    return;
  }
  const styleEl =
    (existing as HTMLStyleElement | null) ||
    (() => {
      const s = document.createElement('style');
      s.id = 'haven-style-preset-override';
      document.head.appendChild(s);
      return s;
    })();
  styleEl.textContent = cssText;
}

export function playFrequencyHz(freq: number, wave: OscillatorType = 'triangle', duration = 0.55) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // ignore audio block
  }
}

export function playChordFreqs(freqs: number[], wave: OscillatorType = 'triangle', duration = 0.85) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(f, now + idx * 0.03);
      gain.gain.setValueAtTime(0.055, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.03);
      osc.stop(now + duration + 0.04);
    });
  } catch {
    // ignore audio block
  }
}

export function playCustomSfx(sfxKind: string) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const tone = (
      freq: number,
      offset: number,
      dur: number,
      type: OscillatorType = 'sine',
      vol = 0.08,
      endFreq?: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + offset);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + offset + dur);
      }
      gain.gain.setValueAtTime(vol, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.03);
    };

    switch (sfxKind) {
      case 'radar':
        tone(1240, 0, 0.38, 'sine', 0.09, 1180);
        break;
      case 'sonar':
        tone(680, 0, 0.75, 'sine', 0.1, 660);
        break;
      case 'fanfare':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.32, 'triangle', 0.08));
        break;
      case 'typewriter':
        tone(1800, 0, 0.035, 'square', 0.04, 520);
        break;
      case 'siren':
        tone(520, 0, 0.25, 'sawtooth', 0.05, 920);
        tone(920, 0.25, 0.25, 'sawtooth', 0.05, 520);
        break;
      case 'bubble':
        tone(280, 0, 0.14, 'sine', 0.1, 880);
        break;
      case 'scifi':
        tone(920, 0, 0.35, 'sawtooth', 0.05, 220);
        tone(440, 0.08, 0.28, 'sine', 0.07, 1320);
        break;
      case 'chime-up':
        [440, 554.37, 659.25, 880].forEach((f, i) => tone(f, i * 0.06, 0.25, 'sine', 0.07));
        break;
      case 'chime-down':
        [880, 659.25, 554.37, 440].forEach((f, i) => tone(f, i * 0.06, 0.25, 'sine', 0.07));
        break;
      case 'sparkle':
        [1046, 1318, 1567, 2093].forEach((f, i) => tone(f, i * 0.045, 0.18, 'sine', 0.05));
        break;
      case 'arcade':
        [330, 440, 587, 659].forEach((f, i) => tone(f, i * 0.05, 0.11, 'square', 0.045));
        break;
      case 'glitch':
        [190, 840, 260, 1120].forEach((f, i) => tone(f, i * 0.04, 0.05, 'sawtooth', 0.05));
        break;
      case 'bell-low':
        tone(392, 0, 0.85, 'sine', 0.1);
        tone(784, 0, 0.45, 'sine', 0.03);
        break;
      case 'bell-high':
        tone(1567.98, 0, 0.5, 'sine', 0.08);
        break;
      case 'woodblock':
        tone(790, 0, 0.07, 'triangle', 0.14, 620);
        break;
      case 'rimshot':
        tone(220, 0, 0.07, 'triangle', 0.12, 110);
        tone(580, 0.08, 0.06, 'square', 0.04, 240);
        tone(880, 0.16, 0.18, 'sine', 0.06);
        break;
      case 'bass-drop':
        tone(160, 0, 0.65, 'sine', 0.18, 36);
        break;
      case 'swoosh':
        tone(240, 0, 0.28, 'sine', 0.07, 1180);
        break;
      case 'harp':
        [261.6, 293.7, 329.6, 392, 440, 523.3, 659.3].forEach((f, i) =>
          tone(f, i * 0.05, 0.42, 'sine', 0.05)
        );
        break;
      case 'countdown-beep':
        tone(880, 0, 0.12, 'square', 0.05);
        tone(880, 0.25, 0.12, 'square', 0.05);
        tone(1320, 0.5, 0.25, 'square', 0.06);
        break;
      default:
        tone(660, 0, 0.18, 'sine', 0.08);
    }
  } catch {
    // ignore audio block
  }
}

export function speakPhrase(text: string, lang = 'ar-SA') {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = /[a-zA-Z]{4,}/.test(text) && !/[\u0600-\u06FF]/.test(text) ? 'en-US' : lang;
    window.speechSynthesis.speak(utter);
  }
}

export function generatePinCode(digits = 6): string {
  const arr = new Uint32Array(digits);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => String(n % 10)).join('');
}

export function generateHexToken(bytesLen = 16): string {
  const arr = new Uint8Array(bytesLen);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateUuidV4(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const h = generateHexToken(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

