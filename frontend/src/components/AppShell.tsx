import { useState } from 'react';
import { useAuth } from '../context/AuthProvider';
import { useSessions } from '../hooks/useSessions';
import { useGrowthStats } from '../hooks/useGrowthStats';
import { requestCoaching, requestDeepDive, CoachRequestError } from '../lib/api';
import { CATEGORY_META, type Category, type DeepDiveRow, type SessionRow } from '../types/domain';
import { Header } from './Header';
import { CategoryPips } from './CategoryPips';
import { SituationInput } from './SituationInput';
import { ThinkingState } from './ThinkingState';
import { ResponsePanel } from './ResponsePanel';
import { DeepDivePanel } from './DeepDivePanel';
import { GrowthPanel } from './GrowthPanel';
import { SessionsSidebar } from './SessionsSidebar';

// 'deepdive' keeps the active session in state so "Back to coaching"
// returns to the response the user came from, not a blank intake.
type CoachPhase = 'intake' | 'thinking' | 'response' | 'deepdive';

// Owns the coaching state machine — a direct port of the prototype's
// script.js `state` object + `showPanel()` logic, just expressed as React
// state and conditional rendering instead of DOM `display` toggles.
export function AppShell() {
  const { session } = useAuth();
  const { sessions, loading: sessionsLoading, refetch: refetchSessions } = useSessions();
  const { stats, refetch: refetchGrowth } = useGrowthStats();

  const [phase, setPhase] = useState<CoachPhase>('intake');
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [situationText, setSituationText] = useState('');
  const [activeSession, setActiveSession] = useState<SessionRow | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Deep-dive state: which topic is open, its result once loaded, and any
  // error (shown inside the deep-dive panel, not as a global error).
  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const [activeDeepDive, setActiveDeepDive] = useState<DeepDiveRow | null>(null);
  const [deepDiveError, setDeepDiveError] = useState<string | null>(null);

  function handleSelectCategory(category: Category) {
    setSelectedCategory(category);
    setSituationText('');
    setErrorMessage(null);
  }

  async function handleSubmit() {
    if (!selectedCategory || !session) return;

    setPhase('thinking');
    setErrorMessage(null);

    try {
      const newSession = await requestCoaching(session.access_token, selectedCategory, situationText);
      setActiveSession(newSession);
      setPhase('response');
      // Both hooks re-query Supabase directly, so the new session shows up
      // in the sidebar and growth panel without any manual cache updates.
      refetchSessions();
      refetchGrowth();
    } catch (err) {
      const message = err instanceof CoachRequestError ? err.message : 'Something went wrong. Please try again.';
      setErrorMessage(message);
      setPhase('intake');
    }
  }

  function handleAskSomethingElse() {
    setPhase('intake');
    setSelectedCategory(null);
    setSituationText('');
    setActiveSession(null);
    setErrorMessage(null);
    setActiveTopic(null);
    setActiveDeepDive(null);
    setDeepDiveError(null);
  }

  function handleSelectSession(pastSession: SessionRow) {
    setActiveSession(pastSession);
    setPhase('response');
  }

  async function handleSelectTopic(topic: string) {
    if (!session) return;

    setActiveTopic(topic);
    setActiveDeepDive(null);
    setDeepDiveError(null);
    setPhase('deepdive');

    try {
      const deepDive = await requestDeepDive(session.access_token, topic);
      setActiveDeepDive(deepDive);
    } catch (err) {
      const message = err instanceof CoachRequestError ? err.message : 'Something went wrong. Please try again.';
      setDeepDiveError(message);
    }
  }

  function handleBackFromDeepDive() {
    setActiveTopic(null);
    setActiveDeepDive(null);
    setDeepDiveError(null);
    // activeSession is still set, so this lands back on the response the
    // user came from.
    setPhase('response');
  }

  return (
    <div className="app-shell">
      <Header />

      <main className="coaching-area">
        {phase === 'intake' && (
          <div className="intake-panel">
            <CategoryPips selected={selectedCategory} onSelect={handleSelectCategory} />
            <GrowthPanel stats={stats} />
            {selectedCategory && (
              <SituationInput
                prompt={CATEGORY_META[selectedCategory].prompt}
                value={situationText}
                onChange={setSituationText}
                onSubmit={handleSubmit}
              />
            )}
            {errorMessage && <div className="coach-error">{errorMessage}</div>}
          </div>
        )}

        {phase === 'thinking' && <ThinkingState />}

        {phase === 'response' && activeSession && (
          <ResponsePanel
            session={activeSession}
            onAskSomethingElse={handleAskSomethingElse}
            onSelectTopic={handleSelectTopic}
          />
        )}

        {phase === 'deepdive' && activeTopic && (
          <DeepDivePanel
            topic={activeTopic}
            deepDive={activeDeepDive}
            error={deepDiveError}
            onRetry={() => handleSelectTopic(activeTopic)}
            onBack={handleBackFromDeepDive}
          />
        )}
      </main>

      <SessionsSidebar sessions={sessions} loading={sessionsLoading} onSelectSession={handleSelectSession} />
    </div>
  );
}
