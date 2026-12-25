import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { GeneratorPanel } from './components/GeneratorPanel';
import { HistoryTable } from './components/HistoryTable';
import { PythonCodePanel, type CodeTab } from './components/PythonCodePanel';
import { generateExpoAppCode } from './lib/expoTemplate';
import {
  DEFAULT_CONFIG,
  calculateStrength,
  generatePasswordBatch,
  generatePythonCode,
  type HistoryEntry,
  type PasswordConfig,
  type PythonModule,
  type ScriptStyle,
} from './lib/passwordGenerator';

const HISTORY_STORAGE_KEY = 'pypass_history_v1';
const MAX_HISTORY_ITEMS = 20;

function loadHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export default function App() {
  const [config, setConfig] = useState<PasswordConfig>(DEFAULT_CONFIG);
  const [activeTab, setActiveTab] = useState<CodeTab>('expo');
  const [passwords, setPasswords] = useState<string[]>(() =>
    generatePasswordBatch(DEFAULT_CONFIG),
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }, [history]);

  const strength = useMemo(() => calculateStrength(config), [config]);
  const pythonCode = useMemo(() => generatePythonCode(config), [config]);
  const expoCode = useMemo(() => generateExpoAppCode(config), [config]);

  const handleUpdateConfig = useCallback(
    (patch: Partial<PasswordConfig>) => {
      const next: PasswordConfig = { ...config, ...patch };
      if (patch.ensureAllTypes === true && next.scriptStyle === 'minimal') {
        next.scriptStyle = 'guaranteed';
      } else if (patch.ensureAllTypes === false && next.scriptStyle === 'guaranteed') {
        next.scriptStyle = 'minimal';
      }
      setConfig(next);
      setPasswords(generatePasswordBatch(next));
    },
    [config],
  );

  const handleRegenerate = useCallback(() => {
    setPasswords(generatePasswordBatch(config));
  }, [config]);

  const handleChangeModule = useCallback((pythonModule: PythonModule) => {
    setConfig((prev) => ({ ...prev, pythonModule }));
  }, []);

  const handleChangeStyle = useCallback(
    (scriptStyle: ScriptStyle) => {
      const next: PasswordConfig = {
        ...config,
        scriptStyle,
        ensureAllTypes:
          scriptStyle === 'minimal'
            ? false
            : scriptStyle === 'guaranteed'
              ? true
              : config.ensureAllTypes,
      };
      setConfig(next);
      setPasswords(generatePasswordBatch(next));
    },
    [config],
  );

  const handleRecordHistory = useCallback(
    (value: string) => {
      if (!value) return;
      setHistory((prev) => {
        const deduped = prev.filter((item) => item.value !== value);
        const entry: HistoryEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          value,
          mode: config.mode,
          lengthOrWords:
            config.mode === 'passphrase'
              ? `${config.wordCount} words`
              : `${config.length} chars`,
          entropyBits: strength.entropyBits,
          createdAt: Date.now(),
        };
        return [entry, ...deduped].slice(0, MAX_HISTORY_ITEMS);
      });
    },
    [config.length, config.mode, config.wordCount, strength.entropyBits],
  );

  const handleClearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const triggerDownload = (content: string, fileName: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPython = useCallback(() => {
    const fileName =
      config.mode === 'passphrase' ? 'passphrase_gen.py' : 'password_gen.py';
    triggerDownload(pythonCode, fileName, 'text/x-python;charset=utf-8');
  }, [config.mode, pythonCode]);

  const handleDownloadExpo = useCallback(() => {
    triggerDownload(expoCode, 'App.tsx', 'text/typescript;charset=utf-8');
  }, [expoCode]);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827]">
      {/* Top navigation bar: 3-zone contract */}
      <header className="sticky top-0 z-20 border-b border-[#E2E6EC] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-6">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
          >
            PyPass
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium text-[#525E70] md:flex"
          >
            <a
              href="#generator"
              className="transition-colors hover:text-[#111827] whitespace-nowrap shrink-0"
            >
              Generator
            </a>
            <a
              href="#code-panel"
              onClick={() => setActiveTab('expo')}
              className="transition-colors hover:text-[#111827] whitespace-nowrap shrink-0"
            >
              Expo App
            </a>
            <a
              href="#code-panel"
              onClick={() => setActiveTab('python')}
              className="transition-colors hover:text-[#111827] whitespace-nowrap shrink-0"
            >
              Python Code
            </a>
            <a
              href="#history"
              className="transition-colors hover:text-[#111827] whitespace-nowrap shrink-0"
            >
              History
            </a>
          </nav>

          <button
            type="button"
            onClick={activeTab === 'expo' ? handleDownloadExpo : handleDownloadPython}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {activeTab === 'expo' ? 'Download App.tsx' : 'Download .py'}
          </button>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-[1280px] px-6 py-10 md:py-12">
        {/* Intro heading */}
        <div className="mb-8 max-w-2xl">
          <h1 className="text-balance text-[clamp(1.875rem,3vw,2.5rem)] font-bold leading-tight tracking-tight text-[#0F172A]">
            Password generator for Expo &amp; Python
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[#525E70]">
            Test and tweak your rules live, then copy or download the ready-to-run React Native (Expo) <code className="font-mono text-[13px] text-[#1F2937]">App.tsx</code> or the matching Python 3 script.
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
            <span>Expo Go compatible</span>
            <span aria-hidden="true">·</span>
            <span>Python 3.8+</span>
            <span aria-hidden="true">·</span>
            <span>Cryptographically secure locally</span>
          </p>
        </div>

        {/* Main 2-column workbench */}
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <GeneratorPanel
              config={config}
              passwords={passwords}
              strength={strength}
              onUpdateConfig={handleUpdateConfig}
              onRegenerate={handleRegenerate}
              onCopyText={handleRecordHistory}
            />
          </div>

          <div className="lg:col-span-7">
            <PythonCodePanel
              activeTab={activeTab}
              pythonCode={pythonCode}
              expoCode={expoCode}
              config={config}
              passwords={passwords}
              onChangeTab={setActiveTab}
              onChangeModule={handleChangeModule}
              onChangeStyle={handleChangeStyle}
              onRunPreview={handleRegenerate}
              onDownloadPython={handleDownloadPython}
              onDownloadExpo={handleDownloadExpo}
            />
          </div>
        </div>

        {/* Quick guide section */}
        <section
          id="guide"
          aria-label="How to run in Expo or Python"
          className="mt-14 border-t border-[#E2E6EC] pt-10"
        >
          <h2 className="mb-6 text-lg font-semibold text-[#111827]">
            Running in Expo Go
          </h2>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <h3 className="text-sm font-semibold text-[#111827]">
                01. Open the expo-app folder
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#525E70]">
                A complete Expo project with <code className="font-mono text-xs text-[#1F2937]">package.json</code>,{' '}
                <code className="font-mono text-xs text-[#1F2937]">app.json</code>, and{' '}
                <code className="font-mono text-xs text-[#1F2937]">App.tsx</code> lives inside{' '}
                <code className="font-mono text-xs text-[#1F2937]">expo-app/</code>.
              </p>
              <p className="mt-3 rounded-lg bg-[#EFF1F5] px-3 py-2 font-mono text-xs text-[#1F2937]">
                cd expo-app
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#111827]">
                02. Install dependencies
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#525E70]">
                Installs Expo, React Native, <code className="font-mono text-xs text-[#1F2937]">expo-crypto</code>,{' '}
                <code className="font-mono text-xs text-[#1F2937]">expo-clipboard</code>, and the native slider package.
              </p>
              <p className="mt-3 rounded-lg bg-[#EFF1F5] px-3 py-2 font-mono text-xs text-[#1F2937]">
                npm install &amp;&amp; npx expo install --fix
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#111827]">
                03. Launch Expo Go
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#525E70]">
                Start the dev server and scan the QR code using the Expo Go app on iOS or Android.
              </p>
              <p className="mt-3 rounded-lg bg-[#EFF1F5] px-3 py-2 font-mono text-xs text-[#1F2937]">
                npx expo start
              </p>
            </div>
          </div>
        </section>

        {/* Local history table */}
        <div className="mt-12">
          <HistoryTable entries={history} onClear={handleClearHistory} />
        </div>
      </main>

      <footer className="mt-14 border-t border-[#E2E6EC] bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-[#6B7280]">
          <span>PyPass · Local password generator for Expo &amp; Python</span>
          <span>Generated in-browser with Web Crypto API. Nothing is uploaded.</span>
        </div>
      </footer>
    </div>
  );
}
