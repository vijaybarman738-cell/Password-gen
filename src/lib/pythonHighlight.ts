export type TokenType =
  | 'keyword'
  | 'builtin'
  | 'string'
  | 'number'
  | 'comment'
  | 'function'
  | 'punctuation'
  | 'plain';

export interface CodeToken {
  type: TokenType;
  value: string;
}

const KEYWORDS = new Set([
  'import',
  'from',
  'def',
  'return',
  'if',
  'else',
  'elif',
  'for',
  'in',
  'not',
  'and',
  'or',
  'raise',
  'with',
  'as',
  'True',
  'False',
  'None',
]);

const BUILTINS = new Set([
  'print',
  'range',
  'len',
  'str',
  'int',
  'ValueError',
]);

const TOKEN_REGEX =
  /(#.*$)|(f?"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)|([()[\]{}:,=+.-]+)/gm;

export function tokenizePythonLine(line: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let lastIndex = 0;
  let prevKeyword: string | null = null;

  for (const match of line.matchAll(TOKEN_REGEX)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      tokens.push({ type: 'plain', value: line.slice(lastIndex, index) });
    }

    const [full, comment, str, num, ident, punct] = match;
    if (comment) {
      tokens.push({ type: 'comment', value: comment });
      prevKeyword = null;
    } else if (str) {
      tokens.push({ type: 'string', value: str });
      prevKeyword = null;
    } else if (num) {
      tokens.push({ type: 'number', value: num });
      prevKeyword = null;
    } else if (ident) {
      if (KEYWORDS.has(ident)) {
        tokens.push({ type: 'keyword', value: ident });
        prevKeyword = ident;
      } else if (prevKeyword === 'def') {
        tokens.push({ type: 'function', value: ident });
        prevKeyword = null;
      } else if (BUILTINS.has(ident)) {
        tokens.push({ type: 'builtin', value: ident });
        prevKeyword = null;
      } else {
        tokens.push({ type: 'plain', value: ident });
        prevKeyword = null;
      }
    } else if (punct) {
      tokens.push({ type: 'punctuation', value: punct });
      prevKeyword = null;
    }

    lastIndex = index + full.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'plain', value: line.slice(lastIndex) });
  }

  return tokens;
}

export const TOKEN_CLASSES: Record<TokenType, string> = {
  keyword: 'text-[#7DD3FC]',
  builtin: 'text-[#C4B5FD]',
  function: 'text-[#FDE68A]',
  string: 'text-[#86EFAC]',
  number: 'text-[#FDBA74]',
  comment: 'text-[#64748B] italic',
  punctuation: 'text-[#94A3B8]',
  plain: 'text-[#E2E8F0]',
};

const TS_KEYWORDS = new Set([
  'import',
  'export',
  'default',
  'from',
  'function',
  'const',
  'let',
  'return',
  'if',
  'else',
  'for',
  'while',
  'do',
  'new',
  'as',
  'type',
  'interface',
  'async',
  'await',
  'true',
  'false',
  'null',
  'number',
  'string',
  'boolean',
  'void',
]);

const TS_BUILTINS = new Set([
  'React',
  'useState',
  'useMemo',
  'Array',
  'Math',
  'Set',
  'Uint32Array',
  'setTimeout',
  'SafeAreaView',
  'ScrollView',
  'StatusBar',
  'StyleSheet',
  'Switch',
  'Text',
  'TouchableOpacity',
  'View',
  'Slider',
  'Platform',
  'Clipboard',
  'Crypto',
]);

const TSX_TOKEN_REGEX =
  /(\/\/.*$)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b0x[0-9a-fA-F]+\b|\b\d+\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)|([()[\]{}:,=+.<>!?&|/-]+)/gm;

export function tokenizeTsxLine(line: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let lastIndex = 0;
  let prevKeyword: string | null = null;

  for (const match of line.matchAll(TSX_TOKEN_REGEX)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      tokens.push({ type: 'plain', value: line.slice(lastIndex, index) });
    }

    const [full, comment, str, num, ident, punct] = match;
    if (comment) {
      tokens.push({ type: 'comment', value: comment });
      prevKeyword = null;
    } else if (str) {
      tokens.push({ type: 'string', value: str });
      prevKeyword = null;
    } else if (num) {
      tokens.push({ type: 'number', value: num });
      prevKeyword = null;
    } else if (ident) {
      if (TS_KEYWORDS.has(ident)) {
        tokens.push({ type: 'keyword', value: ident });
        prevKeyword = ident;
      } else if (prevKeyword === 'function' || prevKeyword === 'interface' || prevKeyword === 'type') {
        tokens.push({ type: 'function', value: ident });
        prevKeyword = null;
      } else if (TS_BUILTINS.has(ident)) {
        tokens.push({ type: 'builtin', value: ident });
        prevKeyword = null;
      } else {
        tokens.push({ type: 'plain', value: ident });
        prevKeyword = null;
      }
    } else if (punct) {
      tokens.push({ type: 'punctuation', value: punct });
      prevKeyword = null;
    }

    lastIndex = index + full.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'plain', value: line.slice(lastIndex) });
  }

  return tokens;
}
