import { useState } from 'react';
import { Check, Copy, RefreshCw } from 'lucide-react';
import {
  getActiveCharacterGroups,
  type GeneratorMode,
  type PasswordConfig,
  type StrengthInfo,
} from '../lib/passwordGenerator';

interface GeneratorPanelProps {
  config: PasswordConfig;
  passwords: string[];
  strength: StrengthInfo;
  onUpdateConfig: (patch: Partial<PasswordConfig>) => void;
  onRegenerate: () => void;
  onCopyText: (value: string) => void;
}

export function GeneratorPanel({
  config,
  passwords,
  strength,
  onUpdateConfig,
  onRegenerate,
  onCopyText,
}: GeneratorPanelProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const primaryPassword = passwords[0] ?? '';

  const handleCopyOne = async (value: string, index: number) => {
    try {
      await navigator.clipboard.writeText(value);
      onCopyText(value);
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 1600);
    } catch {
      setCopiedIndex(null);
    }
  };

  const handleCopyAll = async () => {
    try {
      await navigator.clipboard.writeText(passwords.join('\n'));
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1600);
    } catch {
      setCopiedAll(false);
    }
  };

  const handleToggleCharset = (
    key: 'lowercase' | 'uppercase' | 'digits' | 'symbols',
    checked: boolean,
  ) => {
    const next = { ...config, [key]: checked };
    const anyEnabled = next.lowercase || next.uppercase || next.digits || next.symbols;
    if (!anyEnabled) return;
    onUpdateConfig({ [key]: checked });
  };

  const modeOptions: { id: GeneratorMode; label: string }[] = [
    { id: 'password', label: 'Password' },
    { id: 'passphrase', label: 'Passphrase' },
  ];

  const separatorOptions: { value: '-' | '_' | '.' | ' '; label: string }[] = [
    { value: '-', label: 'Hyphen (-)' },
    { value: '_', label: 'Underscore (_)' },
    { value: '.', label: 'Dot (.)' },
    { value: ' ', label: 'Space' },
  ];

  const activePoolSize = getActiveCharacterGroups(config).join('').length;

  return (
    <section
      id="generator"
      aria-label="Password generator controls"
      className="flex h-full flex-col rounded-xl border border-[#E2E6EC] bg-white p-6"
    >
      {/* Mode switcher */}
      <div className="mb-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-lg bg-[#F1F3F6] p-1">
          {modeOptions.map((opt) => {
            const active = config.mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateConfig({ mode: opt.id })}
                className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#525E70] hover:text-[#111827]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onRegenerate}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DDE5] bg-white px-3.5 py-2 text-xs font-medium text-[#1F2937] transition-colors hover:bg-[#F6F7F9] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Regenerate
        </button>
      </div>

      {/* Primary generated output */}
      <div className="mb-4 rounded-lg bg-[#F6F7F9] px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 flex-1 break-all font-mono text-lg font-medium tracking-wide text-[#0F172A] sm:text-xl">
            {primaryPassword}
          </p>
          <button
            type="button"
            onClick={() => handleCopyOne(primaryPassword, 0)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedIndex === 0 ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      {/* Strength indicator */}
      <div className="mb-6">
        <div className="mb-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
          {[1, 2, 3, 4].map((segment) => (
            <div
              key={segment}
              className={`h-1.5 rounded-full transition-colors ${
                segment <= strength.level ? strength.barClass : 'bg-[#E5E7EB]'
              }`}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className={`font-semibold ${strength.textClass}`}>
            {strength.label}
          </span>
          <div className="flex items-center gap-2 text-[#525E70] tabular-nums">
            <span>{strength.entropyBits.toFixed(1)} bits</span>
            <span aria-hidden="true">·</span>
            <span>{strength.crackTimeEstimate}</span>
          </div>
        </div>
      </div>

      {/* Controls divider */}
      <div className="border-t border-[#E5E7EB] pt-5 flex-1 flex flex-col gap-5">
        {config.mode === 'password' ? (
          <>
            {/* Length slider */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="pw-length"
                  className="text-sm font-medium text-[#1F2937]"
                >
                  Password length
                </label>
                <span className="font-mono text-sm font-semibold text-[#111827] tabular-nums">
                  {config.length}
                </span>
              </div>
              <input
                id="pw-length"
                type="range"
                min={4}
                max={64}
                value={config.length}
                onChange={(e) => onUpdateConfig({ length: Number(e.target.value) })}
                className="w-full cursor-pointer"
              />
              <div className="mt-1 flex justify-between text-xs text-[#6B7280] tabular-nums">
                <span>4</span>
                <span>16</span>
                <span>32</span>
                <span>64</span>
              </div>
            </div>

            {/* Character sets */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-sm font-medium text-[#1F2937]">
                  Character sets
                </span>
                <span className="text-xs text-[#6B7280] tabular-nums">
                  {activePoolSize} symbols in pool
                </span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                {[
                  { key: 'lowercase' as const, label: 'Lowercase', hint: 'a–z' },
                  { key: 'uppercase' as const, label: 'Uppercase', hint: 'A–Z' },
                  { key: 'digits' as const, label: 'Numbers', hint: '0–9' },
                  { key: 'symbols' as const, label: 'Symbols', hint: '!@#$…' },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex min-h-[40px] cursor-pointer items-center justify-between border-b border-[#F1F3F6] py-1.5 text-sm text-[#1F2937]"
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={config[item.key]}
                        onChange={(e) => handleToggleCharset(item.key, e.target.checked)}
                        className="h-4 w-4 rounded border-[#CBD5E1]"
                      />
                      <span>{item.label}</span>
                    </span>
                    <span className="font-mono text-xs text-[#6B7280]">
                      {item.hint}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Rules */}
            <div className="flex flex-col gap-2">
              <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm text-[#374151]">
                <input
                  type="checkbox"
                  checked={config.ensureAllTypes}
                  onChange={(e) => onUpdateConfig({ ensureAllTypes: e.target.checked })}
                  className="h-4 w-4 rounded border-[#CBD5E1]"
                />
                <span>Include at least one character from each selected set</span>
              </label>
              <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm text-[#374151]">
                <input
                  type="checkbox"
                  checked={config.excludeAmbiguous}
                  onChange={(e) =>
                    onUpdateConfig({ excludeAmbiguous: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-[#CBD5E1]"
                />
                <span>
                  Exclude look-alike characters{' '}
                  <span className="font-mono text-xs text-[#6B7280]">(0 O 1 l I)</span>
                </span>
              </label>
            </div>
          </>
        ) : (
          <>
            {/* Word count slider */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="word-count"
                  className="text-sm font-medium text-[#1F2937]"
                >
                  Word count
                </label>
                <span className="font-mono text-sm font-semibold text-[#111827] tabular-nums">
                  {config.wordCount}
                </span>
              </div>
              <input
                id="word-count"
                type="range"
                min={3}
                max={8}
                value={config.wordCount}
                onChange={(e) => onUpdateConfig({ wordCount: Number(e.target.value) })}
                className="w-full cursor-pointer"
              />
              <div className="mt-1 flex justify-between text-xs text-[#6B7280] tabular-nums">
                <span>3</span>
                <span>4</span>
                <span>6</span>
                <span>8</span>
              </div>
            </div>

            {/* Separator */}
            <div>
              <label
                htmlFor="word-separator"
                className="mb-2 block text-sm font-medium text-[#1F2937]"
              >
                Word separator
              </label>
              <select
                id="word-separator"
                value={config.separator}
                onChange={(e) =>
                  onUpdateConfig({
                    separator: e.target.value as PasswordConfig['separator'],
                  })
                }
                className="w-full rounded-lg border border-[#D8DDE5] bg-white px-3 py-2 text-sm text-[#111827]"
              >
                {separatorOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Passphrase toggles */}
            <div className="flex flex-col gap-2">
              <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm text-[#374151]">
                <input
                  type="checkbox"
                  checked={config.capitalizeWords}
                  onChange={(e) =>
                    onUpdateConfig({ capitalizeWords: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-[#CBD5E1]"
                />
                <span>Capitalize each word</span>
              </label>
              <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm text-[#374151]">
                <input
                  type="checkbox"
                  checked={config.appendNumber}
                  onChange={(e) => onUpdateConfig({ appendNumber: e.target.checked })}
                  className="h-4 w-4 rounded border-[#CBD5E1]"
                />
                <span>Append a random 2-digit number</span>
              </label>
            </div>
          </>
        )}

        {/* Batch count */}
        <div className="border-t border-[#E5E7EB] pt-4">
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="batch-count"
              className="text-sm font-medium text-[#1F2937]"
            >
              Output count
            </label>
            <span className="font-mono text-sm font-semibold text-[#111827] tabular-nums">
              {config.count}
            </span>
          </div>
          <input
            id="batch-count"
            type="range"
            min={1}
            max={10}
            value={config.count}
            onChange={(e) => onUpdateConfig({ count: Number(e.target.value) })}
            className="w-full cursor-pointer"
          />
        </div>

        {/* Additional generated items */}
        {passwords.length > 1 && (
          <div className="border-t border-[#E5E7EB] pt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-[#525E70]">
                Batch results ({passwords.length})
              </span>
              <button
                type="button"
                onClick={handleCopyAll}
                className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
              >
                {copiedAll ? 'Copied all' : 'Copy all'}
              </button>
            </div>
            <ul className="divide-y divide-[#F1F3F6]">
              {passwords.slice(1).map((pw, offset) => {
                const idx = offset + 1;
                return (
                  <li
                    key={`${pw}-${idx}`}
                    className="flex h-10 items-center justify-between gap-3"
                  >
                    <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#1F2937]">
                      {pw}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyOne(pw, idx)}
                      aria-label={`Copy password ${idx + 1}`}
                      className="rounded px-2 py-1 text-xs font-medium text-[#525E70] transition-colors hover:bg-[#F1F3F6] hover:text-[#111827] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedIndex === idx ? 'Copied' : 'Copy'}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
