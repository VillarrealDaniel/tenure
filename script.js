// ============================================================
// SAMPLE SESSIONS
// Realistic recent sessions from a new remote IC — individual
// contributor working across sales and CS as a consultant.
// These appear in the right sidebar to show the product's value
// over time. In v1, these are real saved sessions.
// ============================================================

const sampleSessions = [
  {
    id: 'session-001',
    category: 'Priorities',
    date: 'Jun 4',
    excerpt: 'I have three client deliverables due this week and my manager hasn\'t responded to my check-in about which one to finish first.',
    action: 'Sent a Slack to manager with a forced-choice: "Between the Hensley deck and the Rivera onboarding doc — which one if I can only finish one by Thursday?"'
  },
  {
    id: 'session-002',
    category: 'Relationships',
    date: 'May 29',
    excerpt: 'The CSM on my main account seems to be cutting me out of client emails. Not sure if I did something or if this is just how she works.',
    action: 'Scheduled a 20-minute intro call with her — no agenda, just to connect before assuming anything.'
  },
  {
    id: 'session-003',
    category: 'Process',
    date: 'May 22',
    excerpt: 'I spent two hours trying to find where to log client call notes and got four different answers from four different people.',
    action: 'Asked my onboarding contact to point me to the one canonical source of truth for client documentation.'
  }
];

// ============================================================
// COACHING RESPONSES
// Scripted "AI" responses keyed by category.
// Each entry has an opener, framing, action, and manager question.
// In v1 these are real Claude API calls with the situation text
// and the user's role context passed as input.
// ============================================================

const coachingResponses = {
  strategy: {
    opener: 'This is a situation where the right move is to slow down before you act.',
    framing: 'When you\'re new and remote, strategy questions feel urgent because you don\'t yet have the institutional context to know what "normal" looks like. That uncertainty is real — but it\'s information, not a problem. Your job right now isn\'t to have the right answer. It\'s to ask the right question of someone who does.',
    action: 'Write down in one sentence what you think the right move is — not so you can execute it, but so you can test it. Then bring that sentence to the person in the room closest to this decision. "Here\'s what I\'m thinking — am I missing something?" is the most useful thing a new person can say.',
    question: 'What would you want me to do here if you weren\'t available to ask?'
  },
  priorities: {
    opener: 'Competing priorities without a clear signal from above is one of the most common traps in a new remote role.',
    framing: 'Without regular 1:1s or hallway conversations, priority misalignment stays invisible until it becomes a problem. The issue isn\'t that you don\'t know what to do — it\'s that you don\'t yet know how your manager thinks about trade-offs. The fastest way to learn that is to force a choice in writing, not wait for a meeting.',
    action: 'List your top three competing items. Pick the one you think matters most. Send a short message: "I\'m planning to focus on X this week and push Y to next week — does that track with your priorities?" You\'re not asking permission. You\'re giving your manager a chance to course-correct before it\'s too late.',
    question: 'If I can only close one of these this week, which one matters most to you and to the client?'
  },
  relationships: {
    opener: 'Remote relationship friction is almost always invisible from your end until it isn\'t.',
    framing: 'When you\'re new and remote, you don\'t have the social context to know whether a dynamic is about you, about history, or just about how someone works. Assuming the worst closes doors. Assuming the best and doing nothing lets friction compound. The move is a low-stakes reach-out that doesn\'t require the other person to admit anything.',
    action: 'Send a short, warm message asking for 15–20 minutes — no agenda stated, just "I\'d love to get to know how you work and what matters to you on this account." Most friction dissolves when people feel seen. If it doesn\'t dissolve, you\'ll learn something useful about the dynamic.',
    question: 'Is there anything about how this team works that I should know as I\'m getting started — things that might not be written down anywhere?'
  },
  process: {
    opener: 'Undocumented process is the tax every new remote employee pays in year one.',
    framing: 'The frustrating reality of most companies is that the real process lives in people\'s heads, not in the LMS. You\'re not missing something obvious — you\'re running into a documentation gap that probably pre-dates you. The good news: naming it clearly and asking for the canonical answer usually surfaces one, even when no one thought to write it down.',
    action: 'Identify the single process that\'s costing you the most time or confidence right now. Don\'t try to solve the whole system. Send one message asking for the one source of truth: "I want to make sure I\'m doing X the right way — is there a place I should look, or a person I should ask?" One question, one answer. Build from there.',
    question: 'Who on the team is the best person to ask when I run into a process question that isn\'t documented anywhere?'
  },
  reflection: {
    opener: 'The fact that you\'re pausing to reflect is already more than most new employees do.',
    framing: 'New remote roles are disorienting in a specific way: you\'re performing competence in public (on calls, in Slack) while privately navigating a lot of uncertainty. The gap between those two experiences is normal, and it doesn\'t mean you\'re behind. What it does mean is that the questions you\'re sitting with right now are worth writing down — not to answer all of them, but to notice which ones keep coming back.',
    action: 'Write down the one thing you\'re most uncertain about in your role right now. Not the task list — the underlying question. "Am I making the right impression?" "Do I actually understand what success looks like here?" Then bring it to your next 1:1, or create one if you don\'t have them regularly.',
    question: 'What does a strong first 90 days look like from your perspective — and how will I know if I\'m on track?'
  }
};

// ============================================================
// CATEGORY LABELS
// Human-readable labels and prompt cues per category.
// ============================================================

const categoryMeta = {
  strategy:      { label: 'Strategy',      prompt: 'What strategic situation are you navigating?' },
  priorities:    { label: 'Priorities',    prompt: 'What\'s competing for your attention right now?' },
  relationships: { label: 'Relationships', prompt: 'What\'s happening with a colleague or client?' },
  process:       { label: 'Process',       prompt: 'What process or system has you stuck?' },
  reflection:    { label: 'Reflection',    prompt: 'What are you sitting with today?' }
};

// ============================================================
// APP STATE
// Everything the UI needs to remember between interactions.
// ============================================================

const state = {
  selectedCategory: null,
  situationText:    ''
};

// ============================================================
// INIT — runs on page load
// Renders the sessions sidebar. Everything else waits for input.
// ============================================================

function init() {
  renderSessions();
  renderGrowthPanel();
}

// ============================================================
// CATEGORY PIP SELECTION
// Selecting a pip reveals the text field with a tailored prompt.
// ============================================================

document.querySelectorAll('.pip').forEach(pip => {
  pip.addEventListener('click', () => {
    // Deselect all pips
    document.querySelectorAll('.pip').forEach(p => p.classList.remove('selected'));

    // Select this pip
    pip.classList.add('selected');
    state.selectedCategory = pip.dataset.category;

    // Update text field label to match the category
    const meta = categoryMeta[state.selectedCategory];
    document.getElementById('situationLabel').textContent = meta.prompt;

    // Clear any previous input
    const input = document.getElementById('situationInput');
    input.value = '';
    document.getElementById('charCount').textContent = '0';
    document.getElementById('coachBtn').disabled = true;

    // Reveal the text field
    const block = document.getElementById('situationBlock');
    block.style.display = 'block';

    // Focus the text field so the user can type immediately
    setTimeout(() => input.focus(), 50);
  });
});

// ============================================================
// SITUATION TEXT INPUT
// Character count + enable/disable coach button.
// ============================================================

document.getElementById('situationInput').addEventListener('input', function() {
  state.situationText = this.value;
  document.getElementById('charCount').textContent = this.value.length;

  // Enable the coach button only when there's meaningful content
  const hasContent = this.value.trim().length >= 20;
  document.getElementById('coachBtn').disabled = !hasContent;
});

// ============================================================
// REQUEST COACHING
// Shows thinking state, then renders the coaching response.
// Simulates the AI processing delay — in v1 this is a real
// Claude API call with the category and situation as input.
// ============================================================

function requestCoaching() {
  if (!state.selectedCategory || state.situationText.trim().length < 20) return;

  // Transition to thinking state
  showPanel('thinkingPanel');

  // Simulate AI response time: 1.8 seconds
  setTimeout(() => {
    renderResponse();
    showPanel('responsePanel');
    updateGrowth(state.selectedCategory);
  }, 1800);
}

// ============================================================
// RENDER RESPONSE
// Injects the scripted coaching response for the selected category.
// ============================================================

function renderResponse() {
  const response = coachingResponses[state.selectedCategory];
  const meta     = categoryMeta[state.selectedCategory];

  if (!response) return;

  document.getElementById('responseCategory').textContent = meta.label;
  document.getElementById('responseOpener').textContent   = response.opener;
  document.getElementById('framingText').textContent      = response.framing;
  document.getElementById('actionText').textContent       = response.action;
  document.getElementById('questionText').textContent     = '"' + response.question + '"';
}

// ============================================================
// SHOW PANEL
// Hides all three intake/thinking/response panels and shows one.
// ============================================================

function showPanel(panelId) {
  const panels = ['intakePanel', 'thinkingPanel', 'responsePanel'];
  panels.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  const target = document.getElementById(panelId);
  if (target) target.style.display = 'block';

  // Hide growth panel during active coaching; restore on intake
  const growth = document.getElementById('growthInline');
  if (growth) {
    growth.style.display = panelId === 'intakePanel' ? 'flex' : 'none';
  }
}

// ============================================================
// RESET COACH
// Returns to the intake state for a new question.
// ============================================================

function resetCoach() {
  // Clear state
  state.selectedCategory = null;
  state.situationText    = '';

  // Reset UI
  document.querySelectorAll('.pip').forEach(p => p.classList.remove('selected'));
  document.getElementById('situationInput').value = '';
  document.getElementById('charCount').textContent = '0';
  document.getElementById('coachBtn').disabled = true;
  document.getElementById('situationBlock').style.display = 'none';

  // Return to intake
  showPanel('intakePanel');

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ============================================================
// RENDER SESSIONS
// Builds the right-sidebar recent-sessions list from sample data.
// ============================================================

function renderSessions() {
  const container = document.getElementById('sessionsList');
  container.innerHTML = '';

  sampleSessions.forEach(session => {
    const card = document.createElement('div');
    card.className = 'session-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', 'Session from ' + session.date + ': ' + session.category);

    card.innerHTML = `
      <div class="session-meta">
        <span class="session-category">${session.category}</span>
        <span class="session-date">${session.date}</span>
      </div>
      <p class="session-excerpt">${session.excerpt}</p>
      <p class="session-action">→ ${session.action}</p>
    `;

    // Clicking a past session reloads it into the coaching area
    card.addEventListener('click', () => loadSession(session));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') loadSession(session);
    });

    container.appendChild(card);
  });
}

// ============================================================
// LOAD SESSION
// Clicking a past session replays the response in the main area.
// Shows what "session history" would feel like in v1.
// ============================================================

function loadSession(session) {
  // Map session category label back to key
  const categoryKey = Object.keys(categoryMeta).find(
    k => categoryMeta[k].label === session.category
  );

  if (!categoryKey) return;

  state.selectedCategory = categoryKey;

  // Show thinking briefly, then response
  showPanel('thinkingPanel');
  setTimeout(() => {
    renderResponse();
    showPanel('responsePanel');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, 800);
}

// ============================================================
// GROWTH DATA
// Tracks which categories the employee has used and how many
// total coaching moments they've had. In v1 this is persisted
// per user. In v0 it's seeded from the sample sessions so the
// panel feels real on first load.
//
// winsCount — the overall "clarity over assumption" counter.
// categoryWins — which categories have been used (for tiles).
// ============================================================

const growthData = {
  winsCount: 14,   // Seeded from sample sessions + implied history
  categoryWins: {
    priorities:    { count: 5, unlocked: true  },
    relationships: { count: 3, unlocked: true  },
    process:       { count: 4, unlocked: true  },
    strategy:      { count: 2, unlocked: true  },
    reflection:    { count: 0, unlocked: false }
  }
};

// Capability sentences — what each category unlocks in identity terms.
// These read like something you'd say in a performance review.
const capabilitySentences = {
  priorities:    'You know when to force a choice.',
  relationships: 'You reached out instead of pulling back.',
  process:       'You asked for the map instead of guessing.',
  strategy:      'You slowed down before acting.',
  reflection:    'You turned uncertainty into a question.'
};

// Overall counter sentence — grows with each session.
// In v1 this updates live when a new session completes.
function winsCounterSentence(count) {
  return count + ' times you chose clarity over assumption.';
}

// ============================================================
// RENDER GROWTH PANEL
// Builds the wins counter and capability tiles from growthData.
// Called on init and again after each new coaching session.
// ============================================================

function renderGrowthPanel() {
  renderWinsCounter();
  renderCapabilityTiles();
}

function renderWinsCounter() {
  const container = document.getElementById('growthInlineCounter');
  if (!container) return;
  container.innerHTML = `
    <div class="wins-number">${growthData.winsCount}</div>
    <p class="wins-sentence">${winsCounterSentence(growthData.winsCount)}</p>
  `;
}

function renderCapabilityTiles() {
  const container = document.getElementById('growthInlineTiles');
  if (!container) return;
  container.innerHTML = '';

  const keys     = Object.keys(growthData.categoryWins);
  const unlocked = keys.filter(k => growthData.categoryWins[k].unlocked);
  const locked   = keys.filter(k => !growthData.categoryWins[k].unlocked);

  [...unlocked, ...locked].forEach(key => {
    const data     = growthData.categoryWins[key];
    const meta     = categoryMeta[key];
    const sentence = capabilitySentences[key];

    const tile = document.createElement('div');
    tile.className = 'capability-tile' + (data.unlocked ? ' unlocked' : ' locked');

    tile.innerHTML = data.unlocked
      ? `<div class="tile-category">${meta.label}</div>
         <p class="tile-sentence">${sentence}</p>`
      : `<div class="tile-category tile-category--locked">${meta.label}</div>
         <p class="tile-sentence tile-sentence--locked">Not yet explored</p>`;

    container.appendChild(tile);
  });
}

// ============================================================
// UPDATE GROWTH ON NEW SESSION
// Called when a coaching response is rendered for the first time
// (not when replaying a past session from the sidebar).
// Increments the counter and marks the category as unlocked.
// ============================================================

function updateGrowth(category) {
  growthData.winsCount++;
  if (growthData.categoryWins[category]) {
    growthData.categoryWins[category].count++;
    growthData.categoryWins[category].unlocked = true;
  }
  renderGrowthPanel();
}

// ============================================================
// START
// ============================================================

init();
