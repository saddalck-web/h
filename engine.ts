export type AngleMode = 'deg' | 'rad';
export type ErrCode = 'div0' | 'syntax' | 'domain' | 'overflow';

export class CalcError extends Error {
  code: ErrCode;
  constructor(code: ErrCode) {
    super(code);
    this.code = code;
  }
}

export const ERROR_TEXT: Record<ErrCode, string> = {
  div0: 'لا يمكن القسمة على صفر',
  syntax: 'صيغة غير مكتملة',
  domain: 'قيمة خارج المجال',
  overflow: 'الناتج أكبر من الحد المسموح',
};

export const FUNCS = [
  'sin(',
  'cos(',
  'tan(',
  'sin⁻¹(',
  'cos⁻¹(',
  'tan⁻¹(',
  'ln(',
  'log(',
  '√(',
  '³√(',
];

export const isFunc = (t?: string) => !!t && FUNCS.includes(t);
export const isDigit = (t?: string) => !!t && t.length === 1 && t >= '0' && t <= '9';
/** A whole number in scientific notation stored as one token, e.g. 1.5E20 */
export const isENum = (t?: string) => !!t && /^\d.*E/.test(t);
export const isBinOp = (t?: string) => !!t && t.length === 1 && '+-×÷^'.includes(t);
export const opensGroup = (t?: string) => t === '(' || isFunc(t);

type Lex =
  | { k: 'num'; v: number }
  | { k: 'op'; v: string }
  | { k: 'fn'; v: string }
  | { k: 'lp' }
  | { k: 'rp' }
  | { k: 'pct' }
  | { k: 'fact' };

function lex(tokens: string[]): Lex[] {
  const out: Lex[] = [];
  let buf = '';
  const flush = () => {
    if (!buf) return;
    if (buf === '.') throw new CalcError('syntax');
    const n = Number(buf);
    if (Number.isNaN(n)) throw new CalcError('syntax');
    out.push({ k: 'num', v: n });
    buf = '';
  };
  for (const t of tokens) {
    if (isDigit(t) || t === '.') {
      buf += t;
      continue;
    }
    flush();
    if (isENum(t)) out.push({ k: 'num', v: Number(t) });
    else if (t === 'π') out.push({ k: 'num', v: Math.PI });
    else if (t === 'e') out.push({ k: 'num', v: Math.E });
    else if (isFunc(t)) out.push({ k: 'fn', v: t });
    else if (t === '(') out.push({ k: 'lp' });
    else if (t === ')') out.push({ k: 'rp' });
    else if (t === '%') out.push({ k: 'pct' });
    else if (t === '!') out.push({ k: 'fact' });
    else if (isBinOp(t)) out.push({ k: 'op', v: t });
    else throw new CalcError('syntax');
  }
  flush();
  return out;
}

const EPS = 1e-14;

function factorial(n: number): number {
  const r = Math.round(n);
  if (Math.abs(n - r) > 1e-9 || r < 0) throw new CalcError('domain');
  if (r > 170) throw new CalcError('overflow');
  let out = 1;
  for (let i = 2; i <= r; i++) out *= i;
  return out;
}

function applyFn(name: string, x: number, angle: AngleMode): number {
  const toRad = (v: number) => (angle === 'deg' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angle === 'deg' ? (v * 180) / Math.PI : v);
  const snap = (v: number) => (Math.abs(v) < EPS ? 0 : v);
  switch (name) {
    case 'sin(':
      return snap(Math.sin(toRad(x)));
    case 'cos(':
      return snap(Math.cos(toRad(x)));
    case 'tan(': {
      const r = toRad(x);
      if (Math.abs(Math.cos(r)) < EPS) throw new CalcError('domain');
      return snap(Math.tan(r));
    }
    case 'sin⁻¹(':
      if (x < -1 || x > 1) throw new CalcError('domain');
      return fromRad(Math.asin(x));
    case 'cos⁻¹(':
      if (x < -1 || x > 1) throw new CalcError('domain');
      return fromRad(Math.acos(x));
    case 'tan⁻¹(':
      return fromRad(Math.atan(x));
    case 'ln(':
      if (x <= 0) throw new CalcError('domain');
      return Math.log(x);
    case 'log(':
      if (x <= 0) throw new CalcError('domain');
      return Math.log10(x);
    case '√(':
      if (x < 0) throw new CalcError('domain');
      return Math.sqrt(x);
    case '³√(':
      return Math.cbrt(x);
    default:
      throw new CalcError('syntax');
  }
}

type Val = { v: number; pct: boolean };

class Parser {
  private i = 0;
  constructor(private l: Lex[], private angle: AngleMode) {}

  private peek(): Lex | undefined {
    return this.l[this.i];
  }
  private isOp(v: string): boolean {
    const p = this.peek();
    return !!p && p.k === 'op' && p.v === v;
  }

  run(): number {
    const v = this.expr();
    if (this.i < this.l.length) throw new CalcError('syntax');
    return v;
  }

  private expr(): number {
    let v = this.term().v;
    while (this.isOp('+') || this.isOp('-')) {
      const op = (this.l[this.i++] as { v: string }).v;
      const r = this.term();
      // "200 + 10%" means 200 + 10% of 200, as on a desk calculator.
      const rv = r.pct ? v * r.v : r.v;
      v = op === '+' ? v + rv : v - rv;
    }
    return v;
  }

  private term(): Val {
    const first = this.unary();
    let v = first.v;
    let pct = first.pct;
    for (;;) {
      const p = this.peek();
      if (this.isOp('×')) {
        this.i++;
        v *= this.unary().v;
        pct = false;
      } else if (this.isOp('÷')) {
        this.i++;
        const d = this.unary().v;
        if (d === 0) throw new CalcError('div0');
        v /= d;
        pct = false;
      } else if (p && (p.k === 'num' || p.k === 'fn' || p.k === 'lp')) {
        // implicit multiplication: 2π, 3(4+1), 2sin(30)
        v *= this.unary().v;
        pct = false;
      } else break;
    }
    return { v, pct };
  }

  private unary(): Val {
    if (this.isOp('-')) {
      this.i++;
      const r = this.unary();
      return { v: -r.v, pct: r.pct };
    }
    if (this.isOp('+')) {
      this.i++;
      return this.unary();
    }
    return this.power();
  }

  private power(): Val {
    const base = this.postfix();
    if (this.isOp('^')) {
      this.i++;
      const ex = this.unary().v;
      const r = Math.pow(base.v, ex);
      if (Number.isNaN(r)) throw new CalcError('domain');
      return { v: r, pct: false };
    }
    return base;
  }

  private postfix(): Val {
    let v = this.primary();
    let pct = false;
    for (;;) {
      const p = this.peek();
      if (p && p.k === 'fact') {
        this.i++;
        v = factorial(v);
        pct = false;
      } else if (p && p.k === 'pct') {
        this.i++;
        v = v / 100;
        pct = true;
      } else break;
    }
    return { v, pct };
  }

  private closeGroup() {
    const p = this.peek();
    if (!p) return; // missing ")" at the very end is closed automatically
    if (p.k !== 'rp') throw new CalcError('syntax');
    this.i++;
  }

  private primary(): number {
    const p = this.peek();
    if (!p) throw new CalcError('syntax');
    if (p.k === 'num') {
      this.i++;
      return p.v;
    }
    if (p.k === 'lp') {
      this.i++;
      const v = this.expr();
      this.closeGroup();
      return v;
    }
    if (p.k === 'fn') {
      this.i++;
      const v = this.expr();
      this.closeGroup();
      return applyFn(p.v, v, this.angle);
    }
    throw new CalcError('syntax');
  }
}

export function openParens(tokens: string[]): number {
  let n = 0;
  for (const t of tokens) {
    if (opensGroup(t)) n++;
    else if (t === ')') n = Math.max(0, n - 1);
  }
  return n;
}

/** Drops dangling operators / open groups at the end and closes parentheses. */
export function cleanTokens(tokens: string[]): string[] {
  const t = tokens.slice();
  while (t.length && (isBinOp(t[t.length - 1]) || opensGroup(t[t.length - 1]))) t.pop();
  const open = openParens(t);
  for (let i = 0; i < open; i++) t.push(')');
  return t;
}

export function evaluate(tokens: string[], angle: AngleMode): number {
  const cleaned = cleanTokens(tokens);
  if (!cleaned.length) throw new CalcError('syntax');
  const v = new Parser(lex(cleaned), angle).run();
  if (Number.isNaN(v)) throw new CalcError('domain');
  if (!Number.isFinite(v)) throw new CalcError('overflow');
  const r = Number(v.toPrecision(14));
  return r === 0 ? 0 : r;
}

/** True when the expression is more than a bare number (worth previewing / saving). */
export function isCompound(tokens: string[]): boolean {
  const c = cleanTokens(tokens);
  if (!c.length) return false;
  const body = c[0] === '-' ? c.slice(1) : c;
  return !body.every((t) => isDigit(t) || t === '.') && !(body.length === 1 && isENum(body[0]));
}

// ---------- formatting ----------

const trimZeros = (s: string) => (s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s);

function expo(value: number, maxDecimals: number): string {
  const [m, e] = value.toExponential(Math.min(maxDecimals, 10)).split('e');
  return trimZeros(m) + 'E' + Number(e);
}

/** Plain machine string: western digits, "." decimal, "-" minus, optional E exponent. */
export function toRaw(value: number, maxDecimals = 12): string {
  if (!Number.isFinite(value)) return '';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e15 || abs < 1e-7) return expo(value, maxDecimals);
  const mag = Math.floor(Math.log10(abs));
  const decimals = Math.max(0, Math.min(maxDecimals, 13 - mag, 20));
  const s = trimZeros(value.toFixed(decimals));
  if (Number(s) === 0) return expo(value, maxDecimals);
  return s;
}

export type Fmt = { grouping: boolean; arabic: boolean };

const AR = '٠١٢٣٤٥٦٧٨٩';
export const localDigits = (s: string, arabic: boolean) =>
  arabic ? s.replace(/[0-9]/g, (d) => AR[Number(d)]) : s;

/** Forces left-to-right order so Arabic-Indic digits never reorder around operators. */
export const ltr = (s: string) => '\u202D' + s + '\u202C';

export function pretty(raw: string, f: Fmt): string {
  let s = raw.replace(/\d+(\.\d*)?/g, (m) => {
    const dot = m.indexOf('.');
    const int = dot === -1 ? m : m.slice(0, dot);
    const rest = dot === -1 ? '' : m.slice(dot);
    const g = f.grouping ? int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : int;
    return g + rest;
  });
  s = s.replace(/-/g, '−');
  if (f.arabic) s = localDigits(s, true).replace(/,/g, '٬').replace(/\./g, '٫');
  return s;
}

export const formatValue = (value: number, decimals: number, f: Fmt) => pretty(toRaw(value, decimals), f);
export const formatTokens = (tokens: string[], f: Fmt) => pretty(tokens.join(''), f);

export function valueTokens(value: number): string[] {
  const raw = toRaw(value, 12);
  const neg = raw.startsWith('-');
  const body = neg ? raw.slice(1) : raw;
  const toks = body.includes('E') ? [body] : body.split('');
  return neg ? ['-', ...toks] : toks;
}

/** Normalises any digits/separators so history search matches both numeral systems. */
export function normalizeSearch(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)))
    .replace(/[٬,\s\u202D\u202C]/g, '')
    .replace(/٫/g, '.')
    .replace(/−/g, '-')
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .toLowerCase();
}
