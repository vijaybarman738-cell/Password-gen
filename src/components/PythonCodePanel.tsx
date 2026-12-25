import { useMemo, useState } from 'react';
import { Check, Copy, Download, Play, Terminal } from 'lucide-react';
import {
  type PasswordConfig,
  type PythonModule,
  type ScriptStyle,
} from '../lib/passwordGenerator';
import { TOKEN_CLASSES, tokenizePythonLine } from '../lib/pythonHighlight';

interface PythonCodePanelProps {
  code: string;
  config: PasswordConfig;
  passwords: string[];
  onChangeModule: (mod: PythonModule) => void;
  onChangeStyle: (style: ScriptStyle) => void;
  onRunPreview: () => void;
  onDownload: () => void;
}

export function PythonCodePanel({
  code,
  config,
  passwords,
  onChangeModule,
  onChangeStyle,
  onRunPreview,
  onDownload,
}: PythonCodePanelProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const fileName = config.mode === 'passphrase' ? 'passphrase_gen.py' : 'password_gen.py';
  const runCommand =
    config.scriptStyle === 'cli'
      ? config.mode === 'passphrase'
        ? `python3 ${fileName} -w ${config.wordCount} -c ${config.count}`
        : `python3 ${fileName} -l ${config.length} -c ${config.count}`
      : `python3 ${fileName}`;

  const lines = useMemo(() => code.replace(/\n$/, '').split('\n'), [code]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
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
      id="python-code"
      aria-label="Python source code"
      className="flex h-full flex-col overflow-hidden rounded-xl border border-[#1E2530] bg-[#11151C] text-[#E2E8F0]"
    >
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2530] bg-[#0D1117] px-5 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-sm font-medium text-[#F8FAFC] truncate">
            {fileName}
          </span>
          <span aria-hidden="true" className="text-[#475569]">
            ·
          </span>
          <span className="text-xs text-[#94A3B8] tabular-nums whitespace-nowrap shrink-0">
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
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Save .py
          </button>
        </div>
      </div>

      {/* Script style & module controls */}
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
          Note: Python&apos;s <code className="font-mono">random</code> module is great for learning,
          while <code className="font-mono">secrets</code> is recommended for real passwords.
        </div>
      )}

      {/* Code viewport */}
      <div className="flex-1 overflow-x-auto px-5 py-4 font-mono text-[13px] leading-6">
        <pre className="m-0">
          <code>
            {lines.map((line, index) => {
              const tokens = tokenizePythonLine(line);
              return (
                <div key={index} className="flex min-w-max">
                  <span
                    aria-hidden="true"
                    className="mr-5 w-6 select-none text-right text-[#475569] tabular-nums"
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

      {/* Terminal output preview */}
      <div className="border-t border-[#1E2530] bg-[#0D1117] px-5 py-4">
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#94A3B8] min-w-0">
            <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate font-mono text-[#CBD5E1]">$ {runCommand}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyCmd}
              className="rounded px-2 py-1 text-xs font-medium text-[#94A3B8] transition-colors hover:bg-[#1E2530] hover:text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedCmd ? 'Copied' : 'Copy Cmd'}
            </button>
            <button
              type="button"
              onClick={onRunPreview}
              className="inline-flex items-center gap-1 rounded bg-[#1E2530] px-2.5 py-1 text-xs font-medium text-[#F8FAFC] transition-colors hover:bg-[#2B3442] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-3 w-3" aria-hidden="true" />
              Run
            </button>
          </div>
        </div>
        <div className="font-mono text-[13px] leading-6 text-[#86EFAC]">
          {passwords.map((pw, idx) => (
            <div key={`${pw}-${idx}`} className="truncate">
              {pw}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
