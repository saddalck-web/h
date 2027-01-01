import {
  ErrCode,
  isBinOp,
  isDigit,
  isENum,
  isFunc,
  openParens,
  opensGroup,
  valueTokens,
} from './engine';

export type CalcState = {
  tokens: string[];
  /** true right after "=": tokens hold the result, prev holds the expression */
  evaluated: boolean;
  prev: string[] | null;
  value: number | null;
  error: ErrCode | null;
};

export const INITIAL: CalcState = { tokens: [], evaluated: false, prev: null, value: null, error: null };

const MAX_TOKENS = 200;
const MAX_DIGITS = 15;

const last = (t: string[]) => t[t.length - 1];
const isConst = (t?: string) => t === 'π' || t === 'e';
const endsValue = (t?: string) =>
  isDigit(t) || t === '.' || t === ')' || isConst(t) || t === '%' || t === '!' || isENum(t);
const needsTimes = (t?: string) => t === ')' || isConst(t) || t === '%' || t === '!' || isENum(t);

/** Index where the number currently being typed starts (tokens.length if none). */
function runStart(tokens: string[]): number {
  let i = tokens.length;
  if (isENum(tokens[i - 1])) return i - 1;
  while (i > 0 && (isDigit(tokens[i - 1]) || tokens[i - 1] === '.')) i--;
  return i;
}

function next(state: CalcState, tokens: string[]): CalcState {
  if (tokens.length > MAX_TOKENS) return { ...state, error: null };
  return { tokens, evaluated: false, prev: null, value: null, error: null };
}

export function applyKey(state: CalcState, key: string): CalcState {
  if (key === 'clear') return INITIAL;

  if (key === 'back') {
    // After "=", backspace brings the original expression back for editing.
    if (state.evaluated && state.prev) return next(state, state.prev);
    return next(state, state.tokens.slice(0, -1));
  }

  let tokens = state.tokens;
  if (state.evaluated) {
    const continues = isBinOp(key) || key === '%' || key === '!' || key === 'sq' || key === 'cube' || key === 'neg';
    if (!continues) tokens = [];
  }
  const l = last(tokens);
  const keep = state.error ? { ...state, error: null } : state;

  if (isDigit(key)) {
    if (needsTimes(l)) return next(state, [...tokens, '×', key]);
    const start = runStart(tokens);
    const run = tokens.slice(start).join('');
    if (run === '0') return next(state, [...tokens.slice(0, -1), key]);
    if (run.replace('.', '').length >= MAX_DIGITS) return keep;
    return next(state, [...tokens, key]);
  }

  if (key === '.') {
    if (needsTimes(l)) return next(state, [...tokens, '×', '0', '.']);
    const run = tokens.slice(runStart(tokens)).join('');
    if (run.includes('.')) return keep;
    if (run === '') return next(state, [...tokens, '0', '.']);
    return next(state, [...tokens, '.']);
  }

  if (isBinOp(key)) {
    if (!tokens.length) return key === '-' ? next(state, ['-']) : keep;
    if (opensGroup(l)) return key === '-' ? next(state, [...tokens, '-']) : keep;
    if (isBinOp(l)) {
      if (key === '-' && (l === '×' || l === '÷' || l === '^')) return next(state, [...tokens, '-']);
      const t = tokens.slice();
      while (t.length && isBinOp(last(t))) t.pop();
      if (!t.length || opensGroup(last(t))) return next(state, key === '-' ? [...t, '-'] : t);
      return next(state, [...t, key]);
    }
    return next(state, [...tokens, key]);
  }

  if (key === '%') {
    if (endsValue(l) && l !== '%') return next(state, [...tokens, '%']);
    return keep;
  }

  if (key === '!') {
    if (endsValue(l) && l !== '.' && l !== '%') return next(state, [...tokens, '!']);
    return keep;
  }

  if (key === 'sq' || key === 'cube') {
    if (endsValue(l) && l !== '.') return next(state, [...tokens, '^', key === 'sq' ? '2' : '3']);
    return keep;
  }

  if (isConst(key) || isFunc(key) || key === '(') {
    if (endsValue(l)) return next(state, [...tokens, '×', key]);
    return next(state, [...tokens, key]);
  }

  if (key === 'exp' || key === 'pow10') {
    const seq = key === 'exp' ? ['e', '^', '('] : ['1', '0', '^', '('];
    return next(state, endsValue(l) ? [...tokens, '×', ...seq] : [...tokens, ...seq]);
  }

  if (key === ')') {
    if (openParens(tokens) > 0 && endsValue(l)) return next(state, [...tokens, ')']);
    return keep;
  }

  if (key === 'paren') {
    if (!tokens.length || isBinOp(l) || opensGroup(l)) return next(state, [...tokens, '(']);
    if (openParens(tokens) > 0) return next(state, [...tokens, ')']);
    return next(state, [...tokens, '×', '(']);
  }

  if (key === 'neg') {
    const start = runStart(tokens);
    if (start < tokens.length) {
      const before = tokens[start - 1];
      const before2 = tokens[start - 2];
      const head = tokens.slice(0, start);
      const run = tokens.slice(start);
      if (before === '-' && (start === 1 || isBinOp(before2) || opensGroup(before2))) {
        const cut = before2 === '(' ? 2 : 1;
        return next(state, [...head.slice(0, head.length - cut), ...run]);
      }
      if (start === 0 || opensGroup(before) || before === '×' || before === '÷' || before === '^') {
        return next(state, [...head, '-', ...run]);
      }
      return next(state, [...head, '(', '-', ...run]);
    }
    if (!tokens.length || isBinOp(l) || opensGroup(l)) return next(state, [...tokens, '(', '-']);
    return keep;
  }

  return keep;
}

/** Inserts a stored value (memory recall / history result) in the most useful place. */
export function insertValue(state: CalcState, value: number): CalcState {
  const vt = valueTokens(value);
  const wrapped = vt[0] === '-' ? ['(', ...vt, ')'] : vt;
  if (state.evaluated || !state.tokens.length) return next(state, vt);
  const tokens = state.tokens;
  const l = last(tokens);
  if (isBinOp(l) || opensGroup(l)) return next(state, [...tokens, ...wrapped]);
  const start = runStart(tokens);
  if (start < tokens.length) {
    return next(state, start === 0 ? vt : [...tokens.slice(0, start), ...wrapped]);
  }
  return next(state, [...tokens, '×', ...wrapped]);
}
