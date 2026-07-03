'use client';

import { useState, useTransition } from 'react';
import type { TodayCard, CoachingNoteCardData, InterventionCardData } from '@/lib/types';

interface AETodayClientProps {
  cards: TodayCard[];
}

export function AETodayClient({ cards: initialCards }: AETodayClientProps) {
  const [cards, setCards] = useState<TodayCard[]>(initialCards);

  function dismiss(interventionId: string) {
    setCards((prev) => prev.filter((c) => c.interventionId !== interventionId));
  }

  if (cards.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400 text-sm">
        Queue clear — nothing waiting for you.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-gray-900 mb-6">Today</h1>
      {cards.map((card) => {
        if (card.type === 'coaching_note') {
          return (
            <CoachingNoteCard
              key={card.interventionId}
              card={card}
              onDismiss={() => dismiss(card.interventionId)}
            />
          );
        }
        return (
          <InterventionCard
            key={card.interventionId}
            card={card}
            onDismiss={() => dismiss(card.interventionId)}
          />
        );
      })}
    </div>
  );
}

// ─── Coaching Note Card ────────────────────────────────────────────────────

type CoachingNoteState = 'collapsed' | 'expanded' | 'responding' | 'done';

function CoachingNoteCard({
  card,
  onDismiss,
}: {
  card: CoachingNoteCardData;
  onDismiss: () => void;
}) {
  const [state, setState] = useState<CoachingNoteState>('collapsed');
  const [response, setResponse] = useState('');
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSeeNote() {
    setState('expanded');
  }

  function handleGotIt() {
    setState('responding');
  }

  function handleCancelResponse() {
    setState('expanded');
    setResponse('');
  }

  function handleDefer() {
    // Client-side only — hides until next load
    onDismiss();
  }

  function handleDismiss() {
    startTransition(async () => {
      await fetch(`/api/interventions/${card.interventionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'decline' }),
      });
      onDismiss();
    });
  }

  function handleSubmitResponse() {
    if (!response.trim()) return;
    setError(null);

    startTransition(async () => {
      const res = await fetch(`/api/interventions/${card.interventionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'acknowledge',
          rep_response: response.trim(),
        }),
      });

      if (!res.ok) {
        setError('Failed to submit — try again.');
        return;
      }

      setState('done');
      setTimeout(onDismiss, 1200);
    });
  }

  if (state === 'done') {
    return (
      <div className="border-l-4 border-purple-400 bg-purple-50 rounded-lg p-4 text-sm text-purple-700 transition-all">
        Acknowledged — {card.managerFirstName} will see your response.
      </div>
    );
  }

  return (
    <div className="border-l-4 border-purple-500 bg-white rounded-lg shadow-sm p-5 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-700 uppercase tracking-wide">
            Coaching Note
          </span>
          <span className="text-sm font-semibold text-gray-900">{card.dealCompany}</span>
          <span className="text-xs text-gray-400">· {card.managerFirstName}</span>
        </div>
      </div>

      {/* Body */}
      {state === 'collapsed' && (
        <p className="text-sm text-gray-700">
          {card.managerFirstName} flagged something on {card.dealCompany}
          {card.readTypes.length > 0
            ? ` — ${card.readTypes.join(', ').toLowerCase()}`
            : ''}
          . See her note before your next call.
        </p>
      )}

      {(state === 'expanded' || state === 'responding') && (
        <div className="rounded-md bg-purple-50 border border-purple-100 p-3 text-sm text-gray-800 leading-relaxed">
          {card.interventionText}
        </div>
      )}

      {state === 'responding' && (
        <div className="space-y-2">
          <label className="block text-xs font-medium text-gray-500">
            What will you do differently?{' '}
            <span className="text-purple-600">{card.managerFirstName} sees this.</span>
          </label>
          <textarea
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-purple-400 focus:outline-none focus:ring-1 focus:ring-purple-400 resize-none"
            rows={3}
            placeholder="e.g. I'll surface the EB on the next call and send a recap to Diana."
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            autoFocus
          />
          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        {state === 'collapsed' && (
          <>
            <button
              onClick={handleSeeNote}
              className="rounded-md bg-purple-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-purple-700 transition-colors"
            >
              See her note
            </button>
            <button
              onClick={handleDefer}
              className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Defer
            </button>
            <button
              onClick={handleDismiss}
              disabled={isPending}
              className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Dismiss
            </button>
          </>
        )}

        {state === 'expanded' && (
          <>
            <button
              onClick={handleGotIt}
              className="rounded-md bg-purple-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-purple-700 transition-colors"
            >
              Got it — I&apos;ll adjust
            </button>
            <button
              onClick={handleDefer}
              className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Defer
            </button>
            <button
              onClick={handleDismiss}
              disabled={isPending}
              className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Dismiss
            </button>
          </>
        )}

        {state === 'responding' && (
          <>
            <button
              onClick={handleSubmitResponse}
              disabled={isPending || !response.trim()}
              className="rounded-md bg-purple-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending ? 'Saving…' : 'Submit'}
            </button>
            <button
              onClick={handleCancelResponse}
              disabled={isPending}
              className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Standard Intervention Card ───────────────────────────────────────────

function InterventionCard({
  card,
  onDismiss,
}: {
  card: InterventionCardData;
  onDismiss: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleDismiss() {
    startTransition(async () => {
      await fetch(`/api/interventions/${card.interventionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'decline' }),
      });
      setDismissed(true);
      setTimeout(onDismiss, 600);
    });
  }

  if (dismissed) {
    return (
      <div className="border-l-4 border-red-200 bg-red-50 rounded-lg p-4 text-sm text-red-400 transition-all">
        Dismissed
      </div>
    );
  }

  return (
    <div className="border-l-4 border-red-500 bg-white rounded-lg shadow-sm p-5 space-y-3">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700 uppercase tracking-wide">
          Intervention
        </span>
        <span className="text-sm font-semibold text-gray-900">{card.dealCompany}</span>
        {card.signalType && (
          <span className="text-xs text-gray-400">· {card.signalType.replace(/_/g, ' ')}</span>
        )}
      </div>

      <p className="text-sm text-gray-700 leading-relaxed">{card.interventionText}</p>

      {expanded && card.suggestedNextStep && (
        <div className="rounded-md bg-gray-50 border border-gray-100 p-3 text-sm text-gray-600">
          <span className="font-medium text-gray-700">Suggested: </span>
          {card.suggestedNextStep}
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <button
          onClick={() => setExpanded((e) => !e)}
          className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
        >
          {expanded ? 'Hide why' : 'Why?'}
        </button>
        <button
          onClick={handleDismiss}
          disabled={isPending}
          className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
