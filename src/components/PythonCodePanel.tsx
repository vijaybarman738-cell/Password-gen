import { useMemo, useState } from 'react';
import { Check, Copy, Download, Play, Terminal } from 'lucide-react';
import { EXPO_SETUP_COMMANDS } from '../lib/expoTemplate';
import {
  type PasswordConfig,
  type PythonModule,
  type ScriptStyle,
} from '../lib/passwordGenerator';
import {
  TOKEN_CLASSES,
  tokenizePythonLine,
  tokenizeTsxLine,
} from '../lib/pythonHighlight';

export type CodeTab = 'python' | 'expo';

interface PythonCodePanelProps {
  activeTab: CodeTab;
  pythonCode: string;
  expoCode: string;
  config: PasswordConfig;
  passwords: string[];
  onChangeTab: (tab: CodeTab) => void;
  onChangeModule: (mod: PythonModule) => void;
  onChangeStyle: (style: ScriptStyle) => void;
  onRunPreview: () => void;
  onDownloadPython: () => void;
  onDownloadExpo: () => void;
}

export function PythonCodePanel({
  activeTab,
  pythonCode,
  expoCode,
  config,
  passwords,
  onChangeTab,
  onChangeModule,
  onChangeStyle,
  onRunPreview,
  onDownloadPython,
  onDownloadExpo,
}: PythonCodePanelProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const isExpo = activeTab === 'expo';
  const activeCode = isExpo ? expoCode : pythonCode;
  const fileName = isExpo
    ? 'App.tsx'
    : config.mode === 'passphrase'
      ? 'passphrase_gen.py'
      : 'password_gen.py';

  const runCommand = isExpo
    ? EXPO_SETUP_COMMANDS
    : config.scriptStyle === 'cli'
      ? config.mode === 'passphrase'
        ? `python3 ${fileName} -w ${config.wordCount} -c ${config.count}`
        : `python3 ${fileName} -l ${config.length} -c ${config.count}`
      : `python3 ${fileName}`;

  const lines = useMemo(
    () => activeCode.replace(/\n$/, '').split('\n'),
    [activeCode],
  );

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText(runCommand);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      setCopiedCmd(false);
    }
  };

  const styleOptions: { id: ScriptStyle; label: string }[] = [
    { id: 'minimal', label: 'Minimal' },
    { id: 'guaranteed', label: 'Guaranteed' },
    { id: 'cli', label: 'CLI Script' },
  ];

  return (
    <section
      id="code-panel"
      aria-label="Exportable source code"
      className="flex h-full flex-col overflow-hidden rounded-xl border border-[#1E2530] bg-[#11151C] text-[#E2E8F0]"
    >
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2530] bg-[#0D1117] px-5 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1 rounded-lg bg-[#161B24] p-0.5">
            <button
              type="button"
              onClick={() => onChangeTab('expo')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isExpo
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              Expo App.tsx
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('python')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !isExpo
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              Python .py
            </button>
          </div>
          <span aria-hidden="true" className="hidden text-[#475569] sm:inline">
            ·
          </span>
          <span className="hidden text-xs text-[#94A3B8] tabular-nums whitespace-nowrap shrink-0 sm:inline">
            {lines.length} lines
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B3442] bg-[#161B24] px-3 py-1.5 text-xs font-medium text-[#E2E8F0] transition-colors hover:bg-[#1E2530] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedCode ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#86EFAC]" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
                Copy Code
              </>
            )}
          </button>
          <button
            type="button"
            onClick={isExpo ? onDownloadExpo : onDownloadPython}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {isExpo ? 'Save App.tsx' : 'Save .py'}
          </button>
        </div>
      </div>

      {/* Sub-toolbar: Python style/module OR Expo note */}
      {isExpo ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2530] bg-[#11151C] px-5 py-2.5 text-xs text-[#94A3B8]">
          <span>
            Ready for Expo Go (iOS &amp; Android) · Uses{' '}
            <code className="font-mono text-[#CBD5E1]">expo-crypto</code> &amp;{' '}
            <code className="font-mono text-[#CBD5E1]">expo-clipboard</code>
          </span>
          <span className="font-mono text-[#CBD5E1] whitespace-nowrap">
            {fileName}
          </span>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2530] bg-[#11151C] px-5 py-3">
            <div className="flex items-center gap-1 rounded-lg bg-[#0D1117] p-1">
              {styleOptions.map((opt) => {
                const active = config.scriptStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeStyle(opt.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#0D1117] p-1">
              <button
                type="button"
                onClick={() => onChangeModule('secrets')}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.pythonModule === 'secrets'
                    ? 'bg-[#1E293B] text-[#7DD3FC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                secrets
              </button>
              <button
                type="button"
                onClick={() => onChangeModule('random')}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.pythonModule === 'random'
                    ? 'bg-[#1E293B] text-[#FDE68A]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                random
              </button>
            </div>
          </div>

          {config.pythonModule === 'random' && (
            <div className="border-b border-[#2D2A1E] bg-[#1C1A12] px-5 py-2.5 text-xs text-[#FDE68A]">
              Note: Python&apos;s <code className="font-mono">random</code> module is great for
              learning, while <code className="font-mono">secrets</code> is recommended for real
              passwords.
            </div>
          )}
        </>
      )}

      {/* Code viewport */}
      <div className="max-h-[440px] flex-1 overflow-auto px-5 py-4 font-mono text-[13px] leading-6">
        <pre className="m-0">
          <code>
            {lines.map((line, index) => {
              const tokens = isExpo
                ? tokenizeTsxLine(line)
                : tokenizePythonLine(line);
              return (
                <div key={index} className="flex min-w-max">
                  <span
                    aria-hidden="true"
                    className="mr-5 w-7 select-none text-right text-[#475569] tabular-nums"
                  >
                    {index + 1}
                  </span>
                  <span className="whitespace-pre">
                    {line.length === 0
                      ? ' '
                      : tokens.map((token, tIndex) => (
                          <span key={tIndex} className={TOKEN_CLASSES[token.type]}>
                            {token.value}
                          </span>
                        ))}
                  </span>
                </div>
              );
            })}
          </code>
        </pre>
      </div>

      {/* Terminal / Setup instructions preview */}
      <div className="border-t border-[#1E2530] bg-[#0D1117] px-5 py-4">
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#94A3B8] min-w-0">
            <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate font-mono text-[#CBD5E1]">
              {isExpo ? 'Run in Expo Go' : `$ ${runCommand}`}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyCmd}
              className="rounded px-2 py-1 text-xs font-medium text-[#94A3B8] transition-colors hover:bg-[#1E2530] hover:text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedCmd ? 'Copied' : isExpo ? 'Copy Setup' : 'Copy Cmd'}
            </button>
            {!isExpo && (
              <button
                type="button"
                onClick={onRunPreview}
                className="inline-flex items-center gap-1 rounded bg-[#1E2530] px-2.5 py-1 text-xs font-medium text-[#F8FAFC] transition-colors hover:bg-[#2B3442] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                Run
              </button>
            )}
          </div>
        </div>

        {isExpo ? (
          <pre className="m-0 overflow-x-auto font-mono text-[12px] leading-5 text-[#86EFAC]">
            {EXPO_SETUP_COMMANDS}
          </pre>
        ) : (
          <div className="font-mono text-[13px] leading-6 text-[#86EFAC]">
            {passwords.map((pw, idx) => (
              <div key={`${pw}-${idx}`} className="truncate">
                {pw}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
