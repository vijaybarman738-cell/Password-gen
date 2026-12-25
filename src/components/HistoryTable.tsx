import { useMemo, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Search, Trash2 } from 'lucide-react';
import { type HistoryEntry } from '../lib/passwordGenerator';

interface HistoryTableProps {
  entries: HistoryEntry[];
  onClear: () => void;
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function HistoryTable({ entries, onClear }: HistoryTableProps) {
  const [query, setQuery] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return entries;
    return entries.filter(
      (entry) =>
        entry.value.toLowerCase().includes(trimmed) ||
        entry.mode.toLowerCase().includes(trimmed) ||
        entry.lengthOrWords.toLowerCase().includes(trimmed),
    );
  }, [entries, query]);

  const handleCopy = async (entry: HistoryEntry) => {
    try {
      await navigator.clipboard.writeText(entry.value);
      setCopiedId(entry.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <section
      id="history"
      aria-label="Recent generated passwords"
      className="rounded-xl border border-[#E2E6EC] bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] px-6 py-4">
        <div>
          <h2 className="text-base font-semibold text-[#111827]">
            Recent history
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Stored locally in your browser · {entries.length}{' '}
            {entries.length === 1 ? 'item' : 'items'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {entries.length > 0 && (
            <>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter history"
                  aria-label="Filter history"
                  className="w-44 rounded-lg border border-[#D8DDE5] bg-white py-1.5 pl-8 pr-3 text-xs text-[#111827] placeholder:text-[#9CA3AF]"
                />
              </div>

              <button
                type="button"
                onClick={() => setRevealed((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DDE5] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] transition-colors hover:bg-[#F6F7F9] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {revealed ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Hide
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Show
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DDE5] bg-white px-3 py-1.5 text-xs font-medium text-[#B91C1C] transition-colors hover:bg-[#FEF2F2] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            </>
          )}
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#374151]">
            No passwords saved yet
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Click Copy on any generated password to keep a quick local record here.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="px-6 py-8 text-center text-xs text-[#6B7280]">
          No entries match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#F1F3F6] text-xs font-medium text-[#6B7280]">
                <th className="py-2.5 pl-6 pr-4 font-medium">Value</th>
                <th className="px-4 py-2.5 font-medium">Mode</th>
                <th className="px-4 py-2.5 font-medium">Size</th>
                <th className="px-4 py-2.5 text-right font-medium">Entropy</th>
                <th className="px-4 py-2.5 text-right font-medium">Saved</th>
                <th className="py-2.5 pl-4 pr-6 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F6]">
              {filtered.map((entry) => (
                <tr
                  key={entry.id}
                  className="h-11 transition-colors hover:bg-[#F9FAFB]"
                >
                  <td className="max-w-[320px] py-2 pl-6 pr-4 font-mono text-xs text-[#111827]">
                    <span className="block truncate">
                      {revealed ? entry.value : '•'.repeat(Math.min(20, entry.value.length))}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-xs text-[#525E70] capitalize whitespace-nowrap">
                    {entry.mode}
                  </td>
                  <td className="px-4 py-2 text-xs text-[#525E70] tabular-nums whitespace-nowrap">
                    {entry.lengthOrWords}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-xs text-[#374151] tabular-nums whitespace-nowrap">
                    {entry.entropyBits.toFixed(1)} bits
                  </td>
                  <td className="px-4 py-2 text-right text-xs text-[#6B7280] tabular-nums whitespace-nowrap">
                    {formatRelativeTime(entry.createdAt)}
                  </td>
                  <td className="py-2 pl-4 pr-6 text-right">
                    <button
                      type="button"
                      onClick={() => handleCopy(entry)}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#2563EB] transition-colors hover:bg-[#EFF6FF] whitespace-nowrap cursor-pointer"
                    >
                      {copiedId === entry.id ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
