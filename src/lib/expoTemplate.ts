import { CHAR_SETS, PASSPHRASE_WORDS, type PasswordConfig } from './passwordGenerator';

export const EXPO_SETUP_COMMANDS = `npx create-expo-app@latest pypass-mobile --template blank-typescript
cd pypass-mobile
npx expo install expo-crypto expo-clipboard @react-native-community/slider
# Replace App.tsx with the downloaded code, then run:
npx expo start`;

export function generateExpoAppCode(config: PasswordConfig): string {
  const sampleWords = PASSPHRASE_WORDS.slice(0, 48);
  const wordsRows: string[] = [];
  for (let i = 0; i < sampleWords.length; i += 6) {
    wordsRows.push(
      '  ' +
        sampleWords
          .slice(i, i + 6)
          .map((w) => `'${w}'`)
          .join(', ') +
        ',',
    );
  }

  return `import React, { useMemo, useState } from 'react';
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import * as Clipboard from 'expo-clipboard';
import * as Crypto from 'expo-crypto';

type Mode = 'password' | 'passphrase';
type Separator = '-' | '_' | '.' | ' ';

const CHAR_SETS = {
  lowercase: '${CHAR_SETS.lowercase}',
  uppercase: '${CHAR_SETS.uppercase}',
  digits: '${CHAR_SETS.digits}',
  symbols: '${CHAR_SETS.symbols}',
  ambiguous: '${CHAR_SETS.ambiguous}',
};

const WORDS = [
${wordsRows.join('\n')}
];

function cryptoRandBelow(max: number): number {
  if (max <= 0) return 0;
  const maxUint32 = 0xffffffff;
  const limit = maxUint32 - (maxUint32 % max);
  const buffer = new Uint32Array(1);
  let value = 0;
  do {
    Crypto.getRandomValues(buffer);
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

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = cryptoRandBelow(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

interface Options {
  mode: Mode;
  length: number;
  count: number;
  lowercase: boolean;
  uppercase: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
  ensureAllTypes: boolean;
  wordCount: number;
  separator: Separator;
  capitalizeWords: boolean;
  appendNumber: boolean;
}

const INITIAL_OPTIONS: Options = {
  mode: '${config.mode}',
  length: ${config.length},
  count: ${config.count},
  lowercase: ${config.lowercase},
  uppercase: ${config.uppercase},
  digits: ${config.digits},
  symbols: ${config.symbols},
  excludeAmbiguous: ${config.excludeAmbiguous},
  ensureAllTypes: ${config.ensureAllTypes},
  wordCount: ${config.wordCount},
  separator: ${JSON.stringify(config.separator)},
  capitalizeWords: ${config.capitalizeWords},
  appendNumber: ${config.appendNumber},
};

function getGroups(opts: Options): string[] {
  const clean = (s: string) => (opts.excludeAmbiguous ? stripAmbiguous(s) : s);
  const groups: string[] = [];
  if (opts.lowercase) groups.push(clean(CHAR_SETS.lowercase));
  if (opts.uppercase) groups.push(clean(CHAR_SETS.uppercase));
  if (opts.digits) groups.push(clean(CHAR_SETS.digits));
  if (opts.symbols) groups.push(clean(CHAR_SETS.symbols));
  return groups.filter((g) => g.length > 0);
}

function generateOne(opts: Options): string {
  if (opts.mode === 'passphrase') {
    const chosen: string[] = [];
    for (let i = 0; i < opts.wordCount; i += 1) {
      let word = WORDS[cryptoRandBelow(WORDS.length)];
      if (opts.capitalizeWords) {
        word = word.charAt(0).toUpperCase() + word.slice(1);
      }
      chosen.push(word);
    }
    const base = chosen.join(opts.separator);
    return opts.appendNumber ? \`\${base}\${cryptoRandBelow(90) + 10}\` : base;
  }

  const groups = getGroups(opts);
  const safeGroups = groups.length > 0 ? groups : [CHAR_SETS.lowercase];
  const pool = safeGroups.join('');

  if (opts.ensureAllTypes && opts.length >= safeGroups.length) {
    const chars = safeGroups.map((g) => g[cryptoRandBelow(g.length)]);
    while (chars.length < opts.length) {
      chars.push(pool[cryptoRandBelow(pool.length)]);
    }
    return shuffle(chars).join('');
  }

  let output = '';
  for (let i = 0; i < opts.length; i += 1) {
    output += pool[cryptoRandBelow(pool.length)];
  }
  return output;
}

function generateBatch(opts: Options): string[] {
  return Array.from({ length: opts.count }, () => generateOne(opts));
}

function getStrength(opts: Options): { label: string; bits: number; level: number; color: string } {
  let bits = 0;
  if (opts.mode === 'passphrase') {
    bits = opts.wordCount * Math.log2(WORDS.length) + (opts.appendNumber ? Math.log2(90) : 0);
  } else {
    const poolLen = Math.max(1, getGroups(opts).join('').length);
    bits = opts.length * Math.log2(poolLen);
  }
  const rounded = Math.round(bits * 10) / 10;
  if (rounded < 40) return { label: 'Weak', bits: rounded, level: 1, color: '#DC2626' };
  if (rounded < 60) return { label: 'Fair', bits: rounded, level: 2, color: '#D97706' };
  if (rounded < 85) return { label: 'Strong', bits: rounded, level: 3, color: '#0D9488' };
  return { label: 'Very Strong', bits: rounded, level: 4, color: '#16A34A' };
}

export default function App() {
  const [opts, setOpts] = useState<Options>(INITIAL_OPTIONS);
  const [passwords, setPasswords] = useState<string[]>(() => generateBatch(INITIAL_OPTIONS));
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const strength = useMemo(() => getStrength(opts), [opts]);

  const update = (patch: Partial<Options>) => {
    const next = { ...opts, ...patch };
    setOpts(next);
    setPasswords(generateBatch(next));
  };

  const toggleCharset = (
    key: 'lowercase' | 'uppercase' | 'digits' | 'symbols',
    value: boolean,
  ) => {
    const next = { ...opts, [key]: value };
    if (!next.lowercase && !next.uppercase && !next.digits && !next.symbols) return;
    update({ [key]: value });
  };

  const copyText = async (value: string, index: number) => {
    await Clipboard.setStringAsync(value);
    setCopiedIdx(index);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const primary = passwords[0] ?? '';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.brand}>PyPass</Text>
        <Text style={styles.subtitle}>Local cryptographic password generator</Text>

        {/* Mode Switcher */}
        <View style={styles.segmentRow}>
          {(['password', 'passphrase'] as Mode[]).map((mode) => {
            const active = opts.mode === mode;
            return (
              <TouchableOpacity
                key={mode}
                onPress={() => update({ mode })}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {mode === 'password' ? 'Password' : 'Passphrase'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Primary Output Card */}
        <View style={styles.card}>
          <Text selectable style={styles.passwordText}>
            {primary}
          </Text>

          <View style={styles.strengthBars}>
            {[1, 2, 3, 4].map((seg) => (
              <View
                key={seg}
                style={[
                  styles.bar,
                  { backgroundColor: seg <= strength.level ? strength.color : '#E5E7EB' },
                ]}
              />
            ))}
          </View>

          <View style={styles.strengthMeta}>
            <Text style={[styles.strengthLabel, { color: strength.color }]}>
              {strength.label}
            </Text>
            <Text style={styles.entropyText}>{strength.bits.toFixed(1)} bits</Text>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              onPress={() => copyText(primary, 0)}
              style={[styles.btn, styles.primaryBtn]}
            >
              <Text style={styles.primaryBtnText}>
                {copiedIdx === 0 ? 'Copied' : 'Copy'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setPasswords(generateBatch(opts))}
              style={[styles.btn, styles.secondaryBtn]}
            >
              <Text style={styles.secondaryBtnText}>Regenerate</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Controls Card */}
        <View style={styles.card}>
          {opts.mode === 'password' ? (
            <>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Length</Text>
                <Text style={styles.monoValue}>{opts.length}</Text>
              </View>
              <Slider
                minimumValue={4}
                maximumValue={64}
                step={1}
                value={opts.length}
                onSlidingComplete={(v) => update({ length: Math.round(v) })}
                minimumTrackTintColor="#2563EB"
                maximumTrackTintColor="#D8DDE5"
                thumbTintColor="#2563EB"
              />

              <View style={styles.divider} />

              <ToggleRow
                label="Lowercase (a-z)"
                value={opts.lowercase}
                onChange={(v) => toggleCharset('lowercase', v)}
              />
              <ToggleRow
                label="Uppercase (A-Z)"
                value={opts.uppercase}
                onChange={(v) => toggleCharset('uppercase', v)}
              />
              <ToggleRow
                label="Numbers (0-9)"
                value={opts.digits}
                onChange={(v) => toggleCharset('digits', v)}
              />
              <ToggleRow
                label="Symbols (!@#$...)"
                value={opts.symbols}
                onChange={(v) => toggleCharset('symbols', v)}
              />

              <View style={styles.divider} />

              <ToggleRow
                label="Include each selected set"
                value={opts.ensureAllTypes}
                onChange={(v) => update({ ensureAllTypes: v })}
              />
              <ToggleRow
                label="Exclude look-alikes (0O1lI)"
                value={opts.excludeAmbiguous}
                onChange={(v) => update({ excludeAmbiguous: v })}
              />
            </>
          ) : (
            <>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Word count</Text>
                <Text style={styles.monoValue}>{opts.wordCount}</Text>
              </View>
              <Slider
                minimumValue={3}
                maximumValue={8}
                step={1}
                value={opts.wordCount}
                onSlidingComplete={(v) => update({ wordCount: Math.round(v) })}
                minimumTrackTintColor="#2563EB"
                maximumTrackTintColor="#D8DDE5"
                thumbTintColor="#2563EB"
              />

              <View style={styles.divider} />

              <ToggleRow
                label="Capitalize words"
                value={opts.capitalizeWords}
                onChange={(v) => update({ capitalizeWords: v })}
              />
              <ToggleRow
                label="Append 2-digit number"
                value={opts.appendNumber}
                onChange={(v) => update({ appendNumber: v })}
              />
            </>
          )}

          <View style={styles.divider} />

          <View style={styles.labelRow}>
            <Text style={styles.label}>Output count</Text>
            <Text style={styles.monoValue}>{opts.count}</Text>
          </View>
          <Slider
            minimumValue={1}
            maximumValue={10}
            step={1}
            value={opts.count}
            onSlidingComplete={(v) => update({ count: Math.round(v) })}
            minimumTrackTintColor="#2563EB"
            maximumTrackTintColor="#D8DDE5"
            thumbTintColor="#2563EB"
          />
        </View>

        {/* Batch List */}
        {passwords.length > 1 && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Batch output ({passwords.length})</Text>
            {passwords.map((pw, idx) => (
              <View key={\`\${pw}-\${idx}\`} style={styles.batchRow}>
                <Text numberOfLines={1} style={styles.batchText}>
                  {pw}
                </Text>
                <TouchableOpacity onPress={() => copyText(pw, idx)}>
                  <Text style={styles.copyLink}>{copiedIdx === idx ? 'Copied' : 'Copy'}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
        thumbColor={value ? '#2563EB' : '#F8FAFC'}
      />
    </View>
  );
}

const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F6F7F9' },
  container: { padding: 20, gap: 16 },
  brand: { fontSize: 28, fontWeight: '700', color: '#0F172A' },
  subtitle: { fontSize: 14, color: '#525E70', marginTop: -10 },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: '#E8ECF2',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  segmentBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: '#FFFFFF' },
  segmentText: { fontSize: 14, fontWeight: '500', color: '#525E70' },
  segmentTextActive: { color: '#0F172A', fontWeight: '600' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E6EC',
    padding: 16,
  },
  passwordText: {
    fontFamily: mono,
    fontSize: 18,
    fontWeight: '600',
    color: '#0F172A',
    backgroundColor: '#F6F7F9',
    padding: 14,
    borderRadius: 8,
    overflow: 'hidden',
  },
  strengthBars: { flexDirection: 'row', gap: 6, marginTop: 14 },
  bar: { flex: 1, height: 6, borderRadius: 999 },
  strengthMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  strengthLabel: { fontSize: 12, fontWeight: '600' },
  entropyText: { fontFamily: mono, fontSize: 12, color: '#525E70' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  btn: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  primaryBtn: { backgroundColor: '#2563EB' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  secondaryBtn: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D8DDE5' },
  secondaryBtnText: { color: '#1F2937', fontSize: 14, fontWeight: '600' },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  label: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
  monoValue: { fontFamily: mono, fontSize: 14, fontWeight: '600', color: '#0F172A' },
  divider: { height: 1, backgroundColor: '#F1F3F6', marginVertical: 12 },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  toggleLabel: { fontSize: 14, color: '#374151' },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: '#525E70', marginBottom: 8 },
  batchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F3F6',
  },
  batchText: { flex: 1, fontFamily: mono, fontSize: 13, color: '#1F2937' },
  copyLink: { fontSize: 13, fontWeight: '600', color: '#2563EB' },
});
`;
}
