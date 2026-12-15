/* PORT 22 — écrans, déroulement de la partie et liens entre les modules. */
(function () {
  'use strict';

  const PORT22 = (window.PORT22 = window.PORT22 || {});
  const PSEUDO_KEY = 'port22_audit_urgence_pseudo_v1';
  const TICK_MS = 200;

  const ICONS = {
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 11a8 8 0 0 0-14.5-4.2L4 9M4 4v5h5M4 13a8 8 0 0 0 14.5 4.2L20 15M20 20v-5h-5"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12.5 4.2 4.2L19 7"/></svg>',
    dot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="6.5"/></svg>'
  };

  const state = {
    data: null,
    run: null,
    phase: 'boot',
    timerId: null,
    finishedSummary: null,
    board: null,
    lastPseudo: '',
    readyAnnounced: false,
    readyToastShown: false,
    toastTimer: null
  };

  const els = {};

  function icon(name) {
    return ICONS[name] || '';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function sanitizePseudo(value) {
    return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 18);
  }

  function pluralize(count, singular, plural) {
    return count + ' ' + (count > 1 ? plural : singular);
  }

  function formatScore(value) {
    return String(Math.max(0, Math.round(Number(value) || 0)));
  }

  /* ------------------------------------------------------------------ */
  /* Stockage local tolérant aux erreurs                                 */
  /* ------------------------------------------------------------------ */
  function readPseudo() {
    try {
      return sanitizePseudo(window.localStorage.getItem(PSEUDO_KEY));
    } catch (error) {
      return '';
    }
  }

  function writePseudo(pseudo) {
    try {
      window.localStorage.setItem(PSEUDO_KEY, pseudo);
    } catch (error) {
      // Le pseudo reste en mémoire pour la session.
    }
  }

  /* ------------------------------------------------------------------ */
  /* Progression                                                         */
  /* ------------------------------------------------------------------ */
  function getProgress(run) {
    const activeRun = run || state.run;
    const data = state.data;
    const flawIds = data.flaws.map(function (flaw) { return flaw.id; });
    const puzzleIds = data.puzzles.map(function (puzzle) { return puzzle.id; });

    const flawsFound = new Set(flawIds.filter(function (id) { return activeRun && activeRun.flawsFound.has(id); }));
    const puzzlesSolved = new Set(puzzleIds.filter(function (id) { return activeRun && activeRun.puzzlesSolved.has(id); }));
    const accessCounts = {};

    data.accessPoints.forEach(function (access) {
      const list = data.puzzles.filter(function (puzzle) { return puzzle.access === access.id; });
      accessCounts[access.id] = {
        solved: list.filter(function (puzzle) { return puzzlesSolved.has(puzzle.id); }).length,
        total: list.length
      };
    });

    const allFlaws = flawIds.length > 0 && flawsFound.size === flawIds.length;
    const allPuzzles = puzzleIds.length > 0 && puzzlesSolved.size === puzzleIds.length;

    return {
      flawsFound: flawsFound,
      puzzlesSolved: puzzlesSolved,
      allFlaws: allFlaws,
      allPuzzles: allPuzzles,
      ready: allFlaws && allPuzzles,
      accessCounts: accessCounts,
      flawsCount: flawsFound.size,
      puzzlesCount: puzzlesSolved.size,
      flawsTotal: flawIds.length,
      puzzlesTotal: puzzleIds.length
    };
  }

  /* ------------------------------------------------------------------ */
  /* Chrono                                                              */
  /* ------------------------------------------------------------------ */
  function updateTimerDisplay(remainingMs) {
    const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
    els.timerDisplay.textContent = PORT22.formatTime(seconds);
    els.timeStat.classList.toggle('is-warning', seconds <= 60 && seconds > 30);
    els.timeStat.classList.toggle('is-critical', seconds <= 30);
  }

  function startTimer() {
    stopTimer();
    tickTimer();
    state.timerId = window.setInterval(tickTimer, TICK_MS);
  }

  function stopTimer() {
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function tickTimer() {
    if (state.phase !== 'playing' || !state.run) return;
    const remaining = state.run.remainingMs();
    updateTimerDisplay(remaining);
    if (remaining <= 0) finishByTimeout();
  }

  function flashTimePenalty(seconds) {
    els.timeStat.classList.remove('is-penalized');
    void els.timeStat.offsetWidth;
    els.timeStat.classList.add('is-penalized');

    const oldFloat = els.timeStat.querySelector('.penalty-float');
    if (oldFloat) oldFloat.remove();
    const floatEl = document.createElement('span');
    floatEl.className = 'penalty-float';
    floatEl.setAttribute('aria-hidden', 'true');
    floatEl.textContent = '−' + seconds + ' s';
    els.timeStat.appendChild(floatEl);
    window.setTimeout(function () { floatEl.remove(); }, 1200);
  }

  function popScore() {
    els.scoreStat.classList.remove('is-bumped');
    void els.scoreStat.offsetWidth;
    els.scoreStat.classList.add('is-bumped');
  }

  /* ------------------------------------------------------------------ */
  /* HUD et consignes                                                    */
  /* ------------------------------------------------------------------ */
  function guidanceFor(progress) {
    const missingFlaws = progress.flawsTotal - progress.flawsCount;
    const missingPuzzles = progress.puzzlesTotal - progress.puzzlesCount;

    if (progress.ready) {
      return 'Toutes les conditions sont réunies. Clique sur la porte blindée pour sortir.';
    }
    if (progress.flawsCount === 0 && progress.puzzlesCount === 0) {
      return 'Inspecte la salle : clique sur un élément qui brille. Les énigmes se cachent sur le terminal du poste et sur la porte.';
    }
    if (progress.allFlaws && !progress.allPuzzles) {
      return 'Toutes les failles sont corrigées. Résous les énigmes restantes sur le terminal et la porte.';
    }
    if (!progress.allFlaws && progress.allPuzzles) {
      return 'Toutes les énigmes sont résolues. Il reste ' + pluralize(missingFlaws, 'faille', 'failles') + ' à corriger dans la salle.';
    }
    if (progress.allFlaws) {
      return 'Toutes les failles sont corrigées. Il reste ' + pluralize(missingPuzzles, 'énigme', 'énigmes') + ' à résoudre.';
    }
    return 'Continue l’audit : ' + pluralize(missingFlaws, 'faille', 'failles') + ' et ' + pluralize(missingPuzzles, 'énigme', 'énigmes') + ' avant d’ouvrir la porte.';
  }

  function updateHud() {
    if (!state.run || !state.data) return null;
    const progress = getProgress(state.run);

    els.scoreDisplay.textContent = formatScore(state.run.score);
    els.flawsDisplay.textContent = progress.flawsCount + '/' + progress.flawsTotal;
    els.puzzlesDisplay.textContent = progress.puzzlesCount + '/' + progress.puzzlesTotal;
    els.lockProgress.textContent = (progress.flawsCount + progress.puzzlesCount) + '/' + (progress.flawsTotal + progress.puzzlesTotal);

    const guidance = guidanceFor(progress);
    if (els.guidanceText.textContent !== guidance) els.guidanceText.textContent = guidance;
    els.roomCard.classList.toggle('is-ready', progress.ready);

    PORT22.Room.update(progress);

    if (progress.ready && !state.readyAnnounced) {
      state.readyAnnounced = true;
      announce('Toutes les conditions sont réunies. La porte blindée peut être déverrouillée.');
    }
    if (progress.ready && !PORT22.Puzzles.isOpen()) {
      window.setTimeout(showReadyToastIfNeeded, 0);
    }
    return progress;
  }

  function showReadyToastIfNeeded() {
    if (state.phase !== 'playing' || state.readyToastShown) return;
    const progress = getProgress();
    if (!progress.ready) return;
    state.readyToastShown = true;
    showToast('Accès autorisé : clique sur la porte blindée pour sortir.');
  }

  function showToast(message) {
    if (!els.toast) return;
    window.clearTimeout(state.toastTimer);
    els.toast.textContent = message;
    els.toast.hidden = false;
    els.toast.classList.remove('is-visible');
    void els.toast.offsetWidth;
    els.toast.classList.add('is-visible');
    state.toastTimer = window.setTimeout(closeToast, 4200);
  }

  function closeToast() {
    window.clearTimeout(state.toastTimer);
    if (!els.toast) return;
    els.toast.classList.remove('is-visible');
    els.toast.hidden = true;
  }

  function announce(message) {
    if (!els.liveRegion) return;
    els.liveRegion.textContent = '';
    window.setTimeout(function () { els.liveRegion.textContent = message; }, 30);
  }

  /* ------------------------------------------------------------------ */
  /* Navigation entre les écrans                                         */
  /* ------------------------------------------------------------------ */
  function showScreen(name, options) {
    const opts = options || {};
    const screens = { home: els.homeScreen, game: els.gameScreen, end: els.endScreen };
    Object.keys(screens).forEach(function (key) {
      const active = key === name;
      screens[key].hidden = !active;
      screens[key].classList.toggle('is-active', active);
    });
    window.scrollTo(0, 0);
    if (opts.focus !== false) {
      const target = screens[name] ? screens[name].querySelector('[data-screen-title]') : null;
      if (target) target.focus({ preventScroll: true });
    }
  }

  function clearHomeError() {
    els.pseudoError.textContent = '';
    els.pseudoInput.removeAttribute('aria-invalid');
  }

  function goHome() {
    stopTimer();
    closeToast();
    if (PORT22.Puzzles.isOpen()) PORT22.Puzzles.close();
    state.run = null;
    state.finishedSummary = null;
    state.board = null;
    state.phase = 'home';
    els.pseudoInput.value = state.lastPseudo || '';
    clearHomeError();
    renderHomeLeaderboard();
    showScreen('home');
  }

  function startGame(rawPseudo) {
    if (!state.data) return;
    const pseudo = sanitizePseudo(rawPseudo);
    if (!pseudo) {
      els.pseudoError.textContent = 'Choisis un pseudo pour signer ton audit.';
      els.pseudoInput.setAttribute('aria-invalid', 'true');
      els.pseudoInput.focus();
      return;
    }

    clearHomeError();
    state.lastPseudo = pseudo;
    writePseudo(pseudo);
    closeToast();
    stopTimer();
    if (PORT22.Puzzles.isOpen()) PORT22.Puzzles.close();

    state.run = new PORT22.AuditRun(pseudo, state.data.meta);
    state.finishedSummary = null;
    state.board = null;
    state.readyAnnounced = false;
    state.readyToastShown = false;
    state.phase = 'playing';

    PORT22.Room.reset();
    updateTimerDisplay(state.run.remainingMs());
    updateHud();
    showScreen('game');
    startTimer();
    announce('L’audit commence, ' + pseudo + '. Tu as 10 minutes pour sortir.');
  }

  /* ------------------------------------------------------------------ */
  /* Actions des failles, énigmes et indices                             */
  /* ------------------------------------------------------------------ */
  function handleOpenFlaw(flawId) {
    if (state.phase !== 'playing') return;
    PORT22.Puzzles.openFlaw(flawId);
  }

  function handleOpenAccess(accessId) {
    if (state.phase !== 'playing') return;
    PORT22.Puzzles.openHub(accessId);
  }

  function handleSolveFlaw(flawId) {
    if (state.phase !== 'playing' || !state.run) return { credited: false, points: 0 };
    const flaw = state.data.flaws.find(function (item) { return item.id === flawId; });
    if (!flaw) return { credited: false, points: 0 };
    const credited = state.run.creditFlaw(flaw.id, flaw.points);
    if (credited > 0) {
      popScore();
      updateHud();
    }
    return { credited: credited > 0, points: credited > 0 ? credited : flaw.points };
  }

  function handleSolvePuzzle(puzzleId) {
    if (state.phase !== 'playing' || !state.run) return { credited: false, points: 0 };
    const puzzle = state.data.puzzles.find(function (item) { return item.id === puzzleId; });
    if (!puzzle) return { credited: false, points: 0 };
    const credited = state.run.creditPuzzle(puzzle.id, puzzle.points);
    if (credited > 0) {
      popScore();
      updateHud();
    }
    return { credited: credited > 0, points: credited > 0 ? credited : puzzle.points };
  }

  function handleWrongAnswer() {
    if (state.phase !== 'playing' || !state.run || state.run.finished) {
      return { timedOut: true, penaltySeconds: 0, remainingMs: 0 };
    }
    const penaltySeconds = state.data.meta.wrongPenaltySeconds;
    const result = state.run.applyTimePenalty(penaltySeconds);
    updateTimerDisplay(result.remainingMs);
    flashTimePenalty(penaltySeconds);

    if (result.remainingMs <= 0) {
      finishByTimeout();
      return { timedOut: true, penaltySeconds: penaltySeconds, remainingMs: 0 };
    }
    return { timedOut: false, penaltySeconds: penaltySeconds, remainingMs: result.remainingMs };
  }

  function handleUnlockHint(puzzle, hintIndex) {
    if (state.phase !== 'playing' || !state.run) return { ok: false, reason: 'inactive' };
    const hint = puzzle.hints[hintIndex];
    if (!hint) return { ok: false, reason: 'max' };
    const result = state.run.unlockHint(puzzle.id, hint.cost, puzzle.hints.length);
    if (result.ok) updateHud();
    return result;
  }

  function handleRequestUnlock() {
    if (state.phase !== 'playing' || !state.run) return;
    const progress = getProgress();
    if (!progress.ready) return;
    unlockDoor();
  }

  /* ------------------------------------------------------------------ */
  /* Fins de partie                                                      */
  /* ------------------------------------------------------------------ */
  function unlockDoor() {
    if (state.phase !== 'playing' || !state.run) return;
    const progress = getProgress();
    if (!progress.ready) return;

    stopTimer();
    closeToast();

    const now = Date.now();
    if (state.run.remainingMs(now) <= 0) {
      finishByTimeout();
      return;
    }

    const summary = state.run.finish(true, now);
    state.phase = 'ending';
    state.finishedSummary = summary;
    updateTimerDisplay(summary.remainingSeconds * 1000);

    if (PORT22.Puzzles.isOpen()) PORT22.Puzzles.close();
    announce('Toutes les conditions sont réunies. La porte se déverrouille.');

    PORT22.Room.openDoor(function () {
      state.phase = 'over';
      completeRun(summary, true, 'door');
    });
  }

  function finishByTimeout() {
    if (state.phase !== 'playing' || !state.run) return;
    stopTimer();
    closeToast();
    if (PORT22.Puzzles.isOpen()) PORT22.Puzzles.close();
    updateTimerDisplay(0);
    const summary = state.run.finish(false, Date.now());
    state.phase = 'over';
    state.finishedSummary = summary;
    completeRun(summary, false, 'timeout');
  }

  function completeRun(summary, success, reason) {
    const board = PORT22.Leaderboard.add(summary);
    state.board = board;
    state.phase = 'over';
    renderEndScreen(summary, board, success, reason);
    showScreen('end');
    closeToast();
    announce(success
      ? 'Porte déverrouillée. Score final : ' + summary.score + ' points.'
      : 'Temps écoulé. La porte est restée verrouillée. Score final : ' + summary.score + ' points.');
  }

  /* ------------------------------------------------------------------ */
  /* Classement                                                          */
  /* ------------------------------------------------------------------ */
  function leaderboardMarkup(entries, options) {
    const opts = options || {};
    const limit = typeof opts.limit === 'number' ? opts.limit : entries.length;
    const list = entries.slice(0, limit);
    const totalFlaws = state.data.flaws.length;
    const totalPuzzles = state.data.puzzles.length;

    if (!list.length) {
      return (
        '<div class="board-empty">' +
          '<span class="board-empty__icon" aria-hidden="true">' + icon('trophy') + '</span>' +
          '<p><strong>Aucun agent classé pour l’instant.</strong><span>Termine un audit pour inscrire ton score ici.</span></p>' +
        '</div>'
      );
    }

    return (
      '<ol class="board-list">' +
        list.map(function (entry, index) {
          const place = index + 1;
          const isNew = opts.highlightId && entry.id === opts.highlightId;
          const classes = ['board-row'];
          if (place <= 3) classes.push('board-row--top');
          if (isNew) classes.push('is-new');
          return (
            '<li class="' + classes.join(' ') + '">' +
              '<span class="board-row__rank" aria-label="Place ' + place + '">' + place + '</span>' +
              '<div class="board-row__who">' +
                '<span class="board-row__name"><span class="board-row__name-text">' + escapeHtml(entry.playerName) + '</span>' + (isNew ? '<span class="you-tag">toi</span>' : '') + '</span>' +
                '<span class="board-row__meta">' + entry.flawsFound + '/' + totalFlaws + ' failles · ' + entry.puzzlesSolved + '/' + totalPuzzles + ' énigmes · ' + (entry.success ? 'Sortie' : 'Échec') + '</span>' +
              '</div>' +
              '<span class="board-row__score">' + formatScore(entry.score) + '<small> pts</small></span>' +
              '<span class="board-row__time" title="Temps restant">' + PORT22.formatTime(entry.remainingSeconds) + '</span>' +
            '</li>'
          );
        }).join('') +
      '</ol>'
    );
  }

  function renderHomeLeaderboard() {
    const entries = PORT22.Leaderboard.load();
    els.homeBoardList.innerHTML = leaderboardMarkup(entries, { limit: 5 });
    if (els.homeBoardNote) {
      els.homeBoardNote.textContent = entries.length
        ? 'Top 5 sur cet appareil · ' + entries.length + ' score' + (entries.length > 1 ? 's' : '') + ' enregistré' + (entries.length > 1 ? 's' : '')
        : 'Les scores restent dans ce navigateur.';
    }
  }

  function rankLabel(rank, inTop, limit) {
    if (!inTop) return 'Hors du top ' + limit + ' pour cette partie';
    return (rank === 1 ? '1re' : rank + 'e') + ' place du classement local';
  }

  /* ------------------------------------------------------------------ */
  /* Écran de fin                                                        */
  /* ------------------------------------------------------------------ */
  function renderEndScreen(summary, board, success, reason) {
    const data = state.data;
    const meta = data.meta;
    const run = state.run;
    const totalFlaws = data.flaws.length;
    const totalPuzzles = data.puzzles.length;
    const flawsCount = run ? data.flaws.filter(function (flaw) { return run.flawsFound.has(flaw.id); }).length : summary.flawsFound;
    const puzzlesCount = run ? data.puzzles.filter(function (puzzle) { return run.puzzlesSolved.has(puzzle.id); }).length : summary.puzzlesSolved;

    const title = success ? 'La porte est ouverte.' : 'Le temps est écoulé.';
    const eyebrow = success ? 'AUDIT RÉUSSI · SAS B-02' : 'AUDIT INTERROMPU · SAS B-02';
    const lead = success
      ? 'Bien joué, ' + escapeHtml(summary.playerName) + '. Tu as corrigé les ' + pluralize(totalFlaws, 'faille', 'failles') + ' et résolu les ' + pluralize(totalPuzzles, 'énigme', 'énigmes') + ' à temps.'
      : 'Dommage, ' + escapeHtml(summary.playerName) + '. La salle est restée verrouillée, mais tes points sont gardés et tu peux retenter ta chance.';

    const recapItems = data.flaws.map(function (flaw, index) {
      const done = run ? run.flawsFound.has(flaw.id) : false;
      return (
        '<li class="recap-item ' + (done ? 'is-done' : 'is-missed') + '">' +
          '<span class="recap-item__num" aria-hidden="true">' + String(index + 1).padStart(2, '0') + '</span>' +
          '<div class="recap-item__body">' +
            '<div class="recap-item__head">' +
              '<h3>' + escapeHtml(flaw.title) + '</h3>' +
              '<span class="pill ' + (done ? 'pill--solved' : 'pill--missed') + '">' + (done ? 'Corrigée' : 'Manquée') + '</span>' +
            '</div>' +
            '<p>' + escapeHtml(flaw.practice) + '</p>' +
          '</div>' +
        '</li>'
      );
    }).join('');

    const techItems = data.puzzles.map(function (puzzle) {
      const done = run ? run.puzzlesSolved.has(puzzle.id) : false;
      return (
        '<li class="tech-item ' + (done ? 'is-done' : 'is-missed') + '">' +
          '<span class="tech-item__icon" aria-hidden="true">' + icon(done ? 'check' : 'dot') + '</span>' +
          '<div><b>' + escapeHtml(puzzle.title) + '</b><p>' + escapeHtml(puzzle.takeaway) + '</p></div>' +
        '</li>'
      );
    }).join('');

    const boardMarkup = leaderboardMarkup(board.entries, { highlightId: summary.id });
    const boardFoot = board.inTop
      ? 'Ton score est enregistré dans ce navigateur.'
      : 'Ton score est enregistré, mais il n’entre pas dans le top ' + meta.leaderboardLimit + '.';

    els.endScreen.innerHTML =
      '<div class="end ' + (success ? 'end--win' : 'end--loss') + '">' +
        '<section class="end__hero" aria-labelledby="end-title">' +
          '<div class="end__hero-main">' +
            '<p class="eyebrow ' + (success ? 'eyebrow--green' : 'eyebrow--red') + '">' + eyebrow + '</p>' +
            '<h1 id="end-title" class="end__title" tabindex="-1" data-screen-title>' + title + '</h1>' +
            '<p class="end__lead">' + lead + '</p>' +
            '<div class="end__actions">' +
              '<button type="button" class="btn btn--primary btn--lg" id="btn-replay">Rejouer ' + icon('refresh') + '</button>' +
              '<button type="button" class="btn btn--secondary btn--lg" id="btn-home">Retour à l’accueil</button>' +
            '</div>' +
          '</div>' +
          '<div class="end__score-card" aria-label="Score final">' +
            '<p class="eyebrow">SCORE FINAL</p>' +
            '<p class="end__score"><span class="end__score-value">' + formatScore(summary.score) + '</span><span class="end__score-unit">pts</span></p>' +
            '<p class="end__rank">' + rankLabel(board.rank, board.inTop, meta.leaderboardLimit) + '</p>' +
            '<dl class="score-breakdown">' +
              '<div><dt>Points d’audit</dt><dd>+' + summary.earnedPoints + '</dd></div>' +
              '<div><dt>Indices</dt><dd>' + (summary.spentPoints > 0 ? '−' + summary.spentPoints : '0') + '</dd></div>' +
              '<div><dt>Bonus de temps <small>' + (summary.timeBonus > 0 ? '(' + PORT22.formatTime(summary.remainingSeconds) + ' restantes)' : '(aucun)') + '</small></dt><dd>+' + summary.timeBonus + '</dd></div>' +
            '</dl>' +
          '</div>' +
        '</section>' +

        '<section class="end__stats" aria-label="Résumé de la partie">' +
          '<div class="end-stat"><span>Temps restant</span><b>' + PORT22.formatTime(summary.remainingSeconds) + '</b></div>' +
          '<div class="end-stat"><span>Failles corrigées</span><b>' + flawsCount + ' / ' + totalFlaws + '</b></div>' +
          '<div class="end-stat"><span>Énigmes résolues</span><b>' + puzzlesCount + ' / ' + totalPuzzles + '</b></div>' +
          '<div class="end-stat"><span>Indices utilisés</span><b>' + summary.hintsUsed + '</b></div>' +
        '</section>' +

        '<div class="end__grid">' +
          '<section class="recap" aria-labelledby="recap-title">' +
            '<div class="section-head">' +
              '<div><p class="eyebrow">RÉCAPITULATIF</p><h2 id="recap-title">Les bonnes pratiques à garder</h2></div>' +
              '<span class="section-count">' + flawsCount + ' / ' + totalFlaws + ' corrigées</span>' +
            '</div>' +
            '<ol class="recap-list">' + recapItems + '</ol>' +
            '<h3 class="recap__subtitle">Réflexes techniques</h3>' +
            '<ul class="tech-list">' + techItems + '</ul>' +
          '</section>' +

          '<aside class="end-board" aria-labelledby="end-board-title">' +
            '<div class="section-head">' +
              '<div><p class="eyebrow">CLASSEMENT LOCAL</p><h2 id="end-board-title">Meilleurs agents</h2></div>' +
              '<span class="section-icon" aria-hidden="true">' + icon('trophy') + '</span>' +
            '</div>' +
            boardMarkup +
            '<p class="board-foot">' + boardFoot + '</p>' +
          '</aside>' +
        '</div>' +
      '</div>';

    const replayBtn = els.endScreen.querySelector('#btn-replay');
    const homeBtn = els.endScreen.querySelector('#btn-home');
    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        const pseudo = state.run && state.run.playerName ? state.run.playerName : state.lastPseudo;
        startGame(pseudo);
      });
    }
    if (homeBtn) homeBtn.addEventListener('click', goHome);
  }

  /* ------------------------------------------------------------------ */
  /* Liaison avec les modules                                            */
  /* ------------------------------------------------------------------ */
  const puzzleCallbacks = {
    getRun: function () { return state.run; },
    onSolveFlaw: handleSolveFlaw,
    onSolvePuzzle: handleSolvePuzzle,
    onWrongAnswer: handleWrongAnswer,
    onUnlockHint: handleUnlockHint,
    onRequestUnlock: handleRequestUnlock
  };

  function bindStaticEvents() {
    els.startForm.addEventListener('submit', function (event) {
      event.preventDefault();
      startGame(els.pseudoInput.value);
    });
    els.pseudoInput.addEventListener('input', clearHomeError);

    const dialog = document.getElementById('game-dialog');
    dialog.addEventListener('close', function () {
      window.setTimeout(showReadyToastIfNeeded, 0);
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) tickTimer();
    });
    window.addEventListener('focus', tickTimer);
  }

  function cacheElements() {
    els.boot = document.getElementById('boot');
    els.app = document.getElementById('app');
    els.fatal = document.getElementById('fatal-error');
    els.fatalMessage = document.getElementById('fatal-message');
    els.homeScreen = document.getElementById('screen-home');
    els.gameScreen = document.getElementById('screen-game');
    els.endScreen = document.getElementById('screen-end');
    els.startForm = document.getElementById('start-form');
    els.pseudoInput = document.getElementById('pseudo-input');
    els.pseudoError = document.getElementById('pseudo-error');
    els.homeBoardList = document.getElementById('home-board-list');
    els.homeBoardNote = document.getElementById('home-board-note');
    els.roomStage = document.getElementById('room-stage');
    els.inspectDock = document.getElementById('inspect-dock');
    els.roomCard = document.getElementById('room-card');
    els.guidanceText = document.getElementById('guidance-text');
    els.lockProgress = document.getElementById('lock-progress');
    els.timerDisplay = document.getElementById('timer-display');
    els.scoreDisplay = document.getElementById('score-display');
    els.flawsDisplay = document.getElementById('flaws-display');
    els.puzzlesDisplay = document.getElementById('puzzles-display');
    els.timeStat = document.getElementById('stat-time');
    els.scoreStat = document.getElementById('stat-score');
    els.toast = document.getElementById('toast');
    els.liveRegion = document.getElementById('live-region');
  }

  function showFatalError(error) {
    console.error(error);
    if (els.boot) els.boot.hidden = true;
    if (els.app) els.app.hidden = true;
    if (els.fatal) {
      els.fatal.hidden = false;
      els.fatalMessage.textContent = error && error.message ? error.message : 'Erreur inconnue.';
    }
  }

  function boot() {
    cacheElements();
    bindStaticEvents();

    PORT22.loadData().then(function (data) {
      state.data = data;
      state.lastPseudo = readPseudo();
      PORT22.Leaderboard.configure(data.meta);

      PORT22.Puzzles.init({ data: data, callbacks: puzzleCallbacks });
      PORT22.Room.mount({
        stage: els.roomStage,
        dock: els.inspectDock,
        data: data,
        handlers: { onFlaw: handleOpenFlaw, onAccess: handleOpenAccess }
      });

      els.pseudoInput.value = state.lastPseudo;
      renderHomeLeaderboard();

      els.app.hidden = false;
      els.boot.hidden = true;
      state.phase = 'home';
      showScreen('home', { focus: false });
    }).catch(showFatalError);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* Exposé pour le diagnostic et les vérifications locales. */
  PORT22.__debug = {
    state: state,
    getProgress: getProgress
  };
})();
