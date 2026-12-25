export type GeneratorMode = 'password' | 'passphrase';
export type PythonModule = 'secrets' | 'random';
export type ScriptStyle = 'minimal' | 'guaranteed' | 'cli';

export interface PasswordConfig {
  mode: GeneratorMode;
  length: number;
  count: number;
  uppercase: boolean;
  lowercase: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
  ensureAllTypes: boolean;
  pythonModule: PythonModule;
  scriptStyle: ScriptStyle;
  // Passphrase options
  wordCount: number;
  separator: '-' | '_' | '.' | ' ';
  capitalizeWords: boolean;
  appendNumber: boolean;
}

export interface StrengthInfo {
  label: 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  entropyBits: number;
  level: 1 | 2 | 3 | 4;
  colorClass: string;
  barClass: string;
  textClass: string;
  crackTimeEstimate: string;
}

export interface HistoryEntry {
  id: string;
  value: string;
  mode: GeneratorMode;
  lengthOrWords: string;
  entropyBits: number;
  createdAt: number;
}

export const CHAR_SETS = {
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}?',
  ambiguous: '0O1lI',
} as const;

export const PASSPHRASE_WORDS = [
  'acorn', 'anchor', 'apple', 'apron', 'arch', 'arrow', 'atlas', 'autumn',
  'badge', 'bamboo', 'barn', 'basin', 'beacon', 'beaver', 'bench', 'birch',
  'blade', 'bloom', 'board', 'boulder', 'breeze', 'bridge', 'brook', 'brush',
  'cabin', 'cactus', 'canyon', 'caravan', 'cedar', 'cellar', 'chalk', 'charm',
  'cherry', 'chime', 'cinder', 'circle', 'cliff', 'cloud', 'clover', 'coach',
  'cobble', 'comet', 'compass', 'copper', 'coral', 'cottage', 'crane', 'creek',
  'crest', 'cricket', 'crown', 'crystal', 'daisy', 'dawn', 'delta', 'desert',
  'dolphin', 'drift', 'dune', 'eagle', 'echo', 'ember', 'fable', 'falcon',
  'feather', 'fennel', 'fern', 'field', 'finch', 'fjord', 'flame', 'flint',
  'flora', 'forest', 'fossil', 'fountain', 'frost', 'garden', 'garnet', 'glacier',
  'glade', 'globe', 'granite', 'gravel', 'grove', 'harbor', 'harvest', 'haven',
  'hawk', 'hazel', 'hearth', 'hedge', 'heron', 'hilltop', 'hollow', 'honey',
  'horizon', 'island', 'ivory', 'jacket', 'jasper', 'juniper', 'kayak', 'kettle',
  'lantern', 'larch', 'laurel', 'ledger', 'lemon', 'lichen', 'linden', 'lodge',
  'lotus', 'magnet', 'maple', 'marble', 'marsh', 'meadow', 'melon', 'mesa',
  'miller', 'mint', 'mirror', 'moss', 'mountain', 'nectar', 'needle', 'nickel',
  'north', 'nutmeg', 'oak', 'oasis', 'olive', 'onion', 'opal', 'orbit',
  'orchard', 'osprey', 'otter', 'paddle', 'palace', 'paper', 'pebble', 'pelican',
  'pepper', 'petal', 'pine', 'planet', 'plaza', 'plum', 'pocket', 'poplar',
  'port', 'prairie', 'prism', 'quartz', 'quill', 'radar', 'raven', 'reed',
  'ridge', 'ripple', 'river', 'robin', 'rocket', 'saddle', 'saffron', 'sage',
  'sail', 'salmon', 'sand', 'satin', 'scout', 'shell', 'shore', 'signal',
  'silver', 'sketch', 'slate', 'slope', 'snow', 'solar', 'sparrow', 'spruce',
  'stable', 'star', 'stone', 'storm', 'stream', 'summit', 'sun', 'swift',
  'table', 'temple', 'thistle', 'timber', 'token', 'trail', 'tulip', 'tunnel',
  'umber', 'valley', 'velvet', 'vessel', 'violet', 'walnut', 'water', 'willow',
];

export const DEFAULT_CONFIG: PasswordConfig = {
  mode: 'password',
  length: 16,
  count: 3,
  uppercase: true,
  lowercase: true,
  digits: true,
  symbols: true,
  excludeAmbiguous: false,
  ensureAllTypes: false,
  pythonModule: 'secrets',
  scriptStyle: 'minimal',
  wordCount: 4,
  separator: '-',
  capitalizeWords: true,
  appendNumber: true,
};

/**
 * Unbiased cryptographic random integer in [0, max).
 * Mirrors Python's secrets.randbelow(max).
 */
function cryptoRandBelow(max: number): number {
  if (max <= 0) return 0;
  const maxUint32 = 0xffffffff;
  const limit = maxUint32 - (maxUint32 % max);
  const buffer = new Uint32Array(1);
  let value: number;
  do {
    window.crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % max;
}

function stripAmbiguous(chars: string): string {
  const blocked = new Set(CHAR_SETS.ambiguous.split(''));
  return chars
    .split('')
    .filter((ch) => !blocked.has(ch))
    .join('');
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = cryptoRandBelow(i + 1);
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}

export function getActiveCharacterGroups(config: PasswordConfig): string[] {
  const groups: string[] = [];
  const clean = (s: string) => (config.excludeAmbiguous ? stripAmbiguous(s) : s);

  if (config.lowercase) groups.push(clean(CHAR_SETS.lowercase));
  if (config.uppercase) groups.push(clean(CHAR_SETS.uppercase));
  if (config.digits) groups.push(clean(CHAR_SETS.digits));
  if (config.symbols) groups.push(clean(CHAR_SETS.symbols));

  return groups.filter((g) => g.length > 0);
}

export function generateSinglePassword(config: PasswordConfig): string {
  if (config.mode === 'passphrase') {
    const words: string[] = [];
    for (let i = 0; i < config.wordCount; i += 1) {
      let word = PASSPHRASE_WORDS[cryptoRandBelow(PASSPHRASE_WORDS.length)];
      if (config.capitalizeWords) {
        word = word.charAt(0).toUpperCase() + word.slice(1);
      }
      words.push(word);
    }
    let phrase = words.join(config.separator);
    if (config.appendNumber) {
      phrase += String(cryptoRandBelow(90) + 10);
    }
    return phrase;
  }

  const groups = getActiveCharacterGroups(config);
  const safeGroups = groups.length > 0 ? groups : [CHAR_SETS.lowercase];
  const pool = safeGroups.join('');
  const length = Math.max(4, Math.min(64, config.length));

  if (config.ensureAllTypes && length >= safeGroups.length) {
    const chars = safeGroups.map((group) => group[cryptoRandBelow(group.length)]);
    while (chars.length < length) {
      chars.push(pool[cryptoRandBelow(pool.length)]);
    }
    return shuffleInPlace(chars).join('');
  }

  let output = '';
  for (let i = 0; i < length; i += 1) {
    output += pool[cryptoRandBelow(pool.length)];
  }
  return output;
}

export function generatePasswordBatch(config: PasswordConfig): string[] {
  const count = Math.max(1, Math.min(10, config.count));
  const results: string[] = [];
  for (let i = 0; i < count; i += 1) {
    results.push(generateSinglePassword(config));
  }
  return results;
}

function formatCrackTime(entropyBits: number): string {
  // Assumes an offline attacker testing 10 billion (10^10) guesses/second.
  // Average time to crack is half the search space: 2^(entropy - 1) / 10^10.
  const seconds = Math.pow(2, Math.max(0, entropyBits - 1)) / 1e10;
  if (seconds < 1) return 'Under 1 second';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 31536000) return `${Math.round(seconds / 86400)} days`;
  const years = seconds / 31536000;
  if (years < 1e3) return `${Math.round(years).toLocaleString()} years`;
  if (years < 1e6) return `${(years / 1e3).toFixed(1)}k years`;
  if (years < 1e9) return `${(years / 1e6).toFixed(1)}M years`;
  if (years < 1e12) return `${(years / 1e9).toFixed(1)}B years`;
  return 'Over 1T years';
}

export function calculateStrength(config: PasswordConfig): StrengthInfo {
  let entropyBits = 0;

  if (config.mode === 'passphrase') {
    entropyBits = config.wordCount * Math.log2(PASSPHRASE_WORDS.length);
    if (config.appendNumber) {
      entropyBits += Math.log2(90);
    }
  } else {
    const pool = getActiveCharacterGroups(config).join('');
    const poolSize = pool.length > 0 ? pool.length : 26;
    entropyBits = config.length * Math.log2(poolSize);
  }

  const rounded = Math.round(entropyBits * 10) / 10;
  const crackTimeEstimate = formatCrackTime(rounded);

  if (rounded < 40) {
    return {
      label: 'Weak',
      entropyBits: rounded,
      level: 1,
      colorClass: 'bg-[#DC2626]',
      barClass: 'bg-[#DC2626]',
      textClass: 'text-[#B91C1C]',
      crackTimeEstimate,
    };
  }
  if (rounded < 60) {
    return {
      label: 'Fair',
      entropyBits: rounded,
      level: 2,
      colorClass: 'bg-[#D97706]',
      barClass: 'bg-[#D97706]',
      textClass: 'text-[#B45309]',
      crackTimeEstimate,
    };
  }
  if (rounded < 85) {
    return {
      label: 'Strong',
      entropyBits: rounded,
      level: 3,
      colorClass: 'bg-[#0D9488]',
      barClass: 'bg-[#0D9488]',
      textClass: 'text-[#0F766E]',
      crackTimeEstimate,
    };
  }
  return {
    label: 'Very Strong',
    entropyBits: rounded,
    level: 4,
    colorClass: 'bg-[#16A34A]',
    barClass: 'bg-[#16A34A]',
    textClass: 'text-[#15803D]',
    crackTimeEstimate,
  };
}

function buildPythonGroupLines(config: PasswordConfig): {
  names: string[];
  declarations: string[];
  usesStringModule: boolean;
} {
  const names: string[] = [];
  const declarations: string[] = [];
  let usesStringModule = false;

  if (config.lowercase) {
    names.push('string.ascii_lowercase');
    declarations.push('string.ascii_lowercase');
    usesStringModule = true;
  }
  if (config.uppercase) {
    names.push('string.ascii_uppercase');
    declarations.push('string.ascii_uppercase');
    usesStringModule = true;
  }
  if (config.digits) {
    names.push('string.digits');
    declarations.push('string.digits');
    usesStringModule = true;
  }
  if (config.symbols) {
    names.push(`"${CHAR_SETS.symbols}"`);
    declarations.push(`"${CHAR_SETS.symbols}"`);
  }

  if (names.length === 0) {
    usesStringModule = true;
    return {
      names: ['string.ascii_lowercase'],
      declarations: ['string.ascii_lowercase'],
      usesStringModule,
    };
  }

  return { names, declarations, usesStringModule };
}

export function generatePythonCode(config: PasswordConfig): string {
  const mod = config.pythonModule;
  const pickFn = `${mod}.choice`;

  if (config.mode === 'passphrase') {
    const sampleWords = PASSPHRASE_WORDS.slice(0, 12);
    const wordsLiteral = sampleWords.map((w) => `"${w}"`).join(', ');
    const sepLiteral = JSON.stringify(config.separator);
    const capExpr = config.capitalizeWords
      ? `[${pickFn}(WORDS).capitalize() for _ in range(words)]`
      : `[${pickFn}(WORDS) for _ in range(words)]`;
    const numLine = config.appendNumber
      ? mod === 'secrets'
        ? '    suffix = str(secrets.randbelow(90) + 10)\n    return phrase + suffix'
        : '    suffix = str(random.randint(10, 99))\n    return phrase + suffix'
      : '    return phrase';

    if (config.scriptStyle === 'cli') {
      return `import argparse
import ${mod}

WORDS = [
    ${wordsLiteral},
    # Add more words from a wordlist (e.g., /usr/share/dict/words)
]


def generate_passphrase(words=${config.wordCount}, separator=${sepLiteral}):
    chosen = ${capExpr}
    phrase = separator.join(chosen)
${numLine}


def main():
    parser = argparse.ArgumentParser(description="Generate random passphrases.")
    parser.add_argument("-w", "--words", type=int, default=${config.wordCount}, help="Number of words")
    parser.add_argument("-c", "--count", type=int, default=${config.count}, help="How many passphrases")
    args = parser.parse_args()

    for _ in range(args.count):
        print(generate_passphrase(args.words))


if __name__ == "__main__":
    main()
`;
    }

    const printBlock =
      config.count > 1
        ? `if __name__ == "__main__":\n    for _ in range(${config.count}):\n        print(generate_passphrase())`
        : `if __name__ == "__main__":\n    print(generate_passphrase())`;

    return `import ${mod}

WORDS = [
    ${wordsLiteral},
    # Add more words from a wordlist for higher entropy
]


def generate_passphrase(words=${config.wordCount}, separator=${sepLiteral}):
    chosen = ${capExpr}
    phrase = separator.join(chosen)
${numLine}


${printBlock}
`;
  }

  const { names, usesStringModule } = buildPythonGroupLines(config);
  const imports: string[] = [];
  if (config.scriptStyle === 'cli') imports.push('import argparse');
  imports.push(`import ${mod}`);
  if (usesStringModule) imports.push('import string');

  const poolExpr = names.join(' + ');
  const ambiguousFilterLine = config.excludeAmbiguous
    ? `\n    chars = "".join(c for c in chars if c not in "${CHAR_SETS.ambiguous}")`
    : '';

  // Simple minimal script
  if (config.scriptStyle === 'minimal' && !config.ensureAllTypes) {
    const printBlock =
      config.count > 1
        ? `if __name__ == "__main__":\n    for _ in range(${config.count}):\n        print(generate_password())`
        : `if __name__ == "__main__":\n    print(generate_password())`;

    return `${imports.join('\n')}


def generate_password(length=${config.length}):
    chars = ${poolExpr}${ambiguousFilterLine}
    return "".join(${pickFn}(chars) for _ in range(length))


${printBlock}
`;
  }

  // Guaranteed character mix (or minimal with ensureAllTypes enabled)
  if (config.scriptStyle === 'minimal' || config.scriptStyle === 'guaranteed') {
    const groupLines = names.map((n) => `        ${n},`).join('\n');
    const ambFilter = config.excludeAmbiguous
      ? `\n    ambiguous = "${CHAR_SETS.ambiguous}"\n    groups = ["".join(c for c in g if c not in ambiguous) for g in groups]`
      : '';
    const shuffleLine =
      mod === 'secrets'
        ? '    secrets.SystemRandom().shuffle(password)'
        : '    random.shuffle(password)';
    const printBlock =
      config.count > 1
        ? `if __name__ == "__main__":\n    for _ in range(${config.count}):\n        print(generate_password())`
        : `if __name__ == "__main__":\n    print(generate_password())`;

    return `${imports.join('\n')}


def generate_password(length=${config.length}):
    groups = [
${groupLines}
    ]${ambFilter}
    if length < len(groups):
        raise ValueError(f"Length must be at least {len(groups)}")

    pool = "".join(groups)
    password = [${pickFn}(g) for g in groups]
    password.extend(${pickFn}(pool) for _ in range(length - len(groups)))
${shuffleLine}
    return "".join(password)


${printBlock}
`;
  }

  // Full CLI Tool with argparse
  const groupLines = names.map((n) => `        ${n},`).join('\n');
  const ambFilter = config.excludeAmbiguous
    ? `\n    ambiguous = "${CHAR_SETS.ambiguous}"\n    groups = ["".join(c for c in g if c not in ambiguous) for g in groups]`
    : '';
  const shuffleLine =
    mod === 'secrets'
      ? '    secrets.SystemRandom().shuffle(password)'
      : '    random.shuffle(password)';

  const body = config.ensureAllTypes
    ? `    groups = [
${groupLines}
    ]${ambFilter}
    if length < len(groups):
        raise ValueError(f"Length must be at least {len(groups)}")

    pool = "".join(groups)
    password = [${pickFn}(g) for g in groups]
    password.extend(${pickFn}(pool) for _ in range(length - len(groups)))
${shuffleLine}
    return "".join(password)`
    : `    chars = ${poolExpr}${ambiguousFilterLine}
    return "".join(${pickFn}(chars) for _ in range(length))`;

  return `${imports.join('\n')}


def generate_password(length=${config.length}):
${body}


def main():
    parser = argparse.ArgumentParser(description="Generate simple secure passwords.")
    parser.add_argument("-l", "--length", type=int, default=${config.length}, help="Password length")
    parser.add_argument("-c", "--count", type=int, default=${config.count}, help="Number of passwords")
    args = parser.parse_args()

    for _ in range(args.count):
        print(generate_password(args.length))


if __name__ == "__main__":
    main()
`;
}
