'use client';

import { useState, useTransition } from 'react';
import type { CoachingSignal } from '@/lib/types';
import { READ_TYPE_OPTIONS } from '@/lib/types';

interface MorningTabProps {
  signals: CoachingSignal[];
}

export function MorningTab({ signals }: MorningTabProps) {
  if (signals.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400 text-sm">
        No coaching signals this morning.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-base font-semibold text-gray-700">Morning coaching signals</h2>
      {signals.map((signal) => (
        <CoachingCard key={signal.id} signal={signal} />
      ))}
    </div>
  );
}

// ─── CoachingCard ─────────────────────────────────────────────────────────

type CardState = 'idle' | 'submitting' | 'submitted' | 'error';

function CoachingCard({ signal }: { signal: CoachingSignal }) {
  const [checkedTypes, setCheckedTypes] = useState<Set<string>>(new Set());
  const [cardState, setCardState] = useState<CardState>('idle');
  const [isPending, startTransition] = useTransition();

  function toggleType(type: string) {
    setCheckedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  }

  function handleSubmit() {
    if (checkedTypes.size === 0 || isPending) return;

    startTransition(async () => {
      setCardState('submitting');

      const res = await fetch('/api/manager/morning/coaching-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rep_id: signal.rep_id,
          deal_id: signal.deal_id,
          deal_company: signal.company_name,
          read_types: Array.from(checkedTypes),
          signal_type: signal.signal_type,
          signal_context: signal.signal_context,
        }),
      });

      if (res.ok) {
        setCardState('submitted');
      } else {
        setCardState('error');
      }
    });
  }

  if (cardState === 'submitted') {
    return (
      <div className="border border-gray-200 rounded-lg bg-gray-50 p-5 text-sm text-gray-500">
        Read submitted for{' '}
        <span className="font-medium text-gray-700">{signal.company_name}</span> —{' '}
        {signal.rep_name} will see a coaching note on their Today queue.
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-lg bg-white p-5 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-gray-900">{signal.company_name}</span>
            <span className="text-xs text-gray-400">·</span>
            <span className="text-xs text-gray-500">{signal.rep_name}</span>
            <span className="text-xs text-gray-400">·</span>
            <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              {signal.signal_type.replace(/_/g, ' ')}
            </span>
          </div>
          {signal.days_to_close != null && (
            <p className="text-xs text-orange-600 mt-0.5">
              {signal.days_to_close} days to close
            </p>
          )}
        </div>
      </div>

      {/* Signal context */}
      <p className="text-sm text-gray-700 bg-gray-50 rounded-md px-3 py-2 border border-gray-100">
        {signal.signal_context}
      </p>

      {/* Read type checkboxes */}
      <div>
        <p className="text-xs font-medium text-gray-500 mb-2">What&apos;s your read?</p>
        <div className="grid grid-cols-2 gap-2">
          {READ_TYPE_OPTIONS.map((option) => {
            const checked = checkedTypes.has(option);
            return (
              <label
                key={option}
                className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm cursor-pointer transition-colors ${
                  checked
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                    : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 rounded accent-indigo-600"
                  checked={checked}
                  onChange={() => toggleType(option)}
                />
                {option}
              </label>
            );
          })}
        </div>
      </div>

      {cardState === 'error' && (
        <p className="text-xs text-red-500">Something went wrong — try again.</p>
      )}

      {/* Submit */}
      <div className="flex justify-end">
        <button
          onClick={handleSubmit}
          disabled={checkedTypes.size === 0 || isPending}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isPending ? 'Submitting…' : 'Submit read'}
        </button>
      </div>
    </div>
  );
}
