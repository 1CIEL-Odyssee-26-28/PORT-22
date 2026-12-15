/* PORT 22 — chrono, score, indices et classement local. */
(function () {
  'use strict';

  const PORT22 = (window.PORT22 = window.PORT22 || {});

  function clampInt(value, fallback) {
    return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback;
  }

  function formatTime(seconds) {
    const safe = Math.max(0, Math.ceil(Number(seconds) || 0));
    const minutes = Math.floor(safe / 60);
    const rest = safe % 60;
    return String(minutes).padStart(2, '0') + ':' + String(rest).padStart(2, '0');
  }

  /* ------------------------------------------------------------------ */
  /* Une partie : le temps est calculé depuis une date de fin absolue,   */
  /* ce qui reste juste même si l'onglet ralentit les minuteurs.         */
  /* ------------------------------------------------------------------ */
  class AuditRun {
    constructor(playerName, meta, now) {
      const start = typeof now === 'number' ? now : Date.now();
      this.id = 'run-' + start.toString(36) + '-' + Math.random().toString(36).slice(2, 8);
      this.playerName = playerName;
      this.meta = meta;
      this.startedAt = start;
      this.endsAt = start + meta.durationSeconds * 1000;
      this.earnedPoints = 0;
      this.spentPoints = 0;
      this.penaltiesSeconds = 0;
      this.flawsFound = new Set();
      this.puzzlesSolved = new Set();
      this.hintsUsed = {};
      this.finished = false;
      this.result = null;
    }

    get score() {
      return Math.max(0, this.earnedPoints - this.spentPoints);
    }

    remainingMs(now) {
      const current = typeof now === 'number' ? now : Date.now();
      return Math.max(0, this.endsAt - current);
    }

    remainingSeconds(now) {
      return Math.max(0, Math.ceil(this.remainingMs(now) / 1000));
    }

    creditFlaw(flawId, points) {
      if (this.finished || this.flawsFound.has(flawId)) return 0;
      this.flawsFound.add(flawId);
      this.earnedPoints += points;
      return points;
    }

    creditPuzzle(puzzleId, points) {
      if (this.finished || this.puzzlesSolved.has(puzzleId)) return 0;
      this.puzzlesSolved.add(puzzleId);
      this.earnedPoints += points;
      return points;
    }

    hintCount(puzzleId) {
      return this.hintsUsed[puzzleId] || 0;
    }

    unlockHint(puzzleId, cost, totalHints) {
      if (this.finished) return { ok: false, reason: 'finished' };
      const used = this.hintCount(puzzleId);
      if (used >= totalHints) return { ok: false, reason: 'max' };
      if (this.score < cost) {
        return { ok: false, reason: 'points', missing: cost - this.score };
      }
      this.spentPoints += cost;
      this.hintsUsed[puzzleId] = used + 1;
      return { ok: true, cost: cost, remainingScore: this.score };
    }

    /* Retire du temps au chrono. La fin de partie est décidée par l'appelant. */
    applyTimePenalty(seconds, now) {
      if (this.finished) return { applied: 0, remainingMs: 0 };
      const current = typeof now === 'number' ? now : Date.now();
      const before = Math.max(0, this.endsAt - current);
      this.endsAt = Math.max(current, this.endsAt - seconds * 1000);
      this.penaltiesSeconds += seconds;
      return { applied: seconds, remainingMs: Math.max(0, this.endsAt - current), beforeMs: before };
    }

    finish(success, now) {
      if (this.finished) return this.result;
      const current = typeof now === 'number' ? now : Date.now();
      this.finished = true;
      const remainingSeconds = success ? Math.max(0, Math.ceil((this.endsAt - current) / 1000)) : 0;
      const timeBonus = success ? remainingSeconds * this.meta.timeBonusPerSecond : 0;
      const baseScore = this.score;
      const totalScore = Math.max(0, baseScore + timeBonus);
      const hintsUsed = Object.keys(this.hintsUsed).reduce((sum, key) => sum + this.hintsUsed[key], 0);

      this.result = {
        id: this.id,
        playerName: this.playerName,
        success: Boolean(success),
        score: totalScore,
        baseScore: baseScore,
        earnedPoints: this.earnedPoints,
        spentPoints: this.spentPoints,
        timeBonus: timeBonus,
        remainingSeconds: remainingSeconds,
        flawsFound: this.flawsFound.size,
        puzzlesSolved: this.puzzlesSolved.size,
        hintsUsed: hintsUsed,
        penaltiesSeconds: this.penaltiesSeconds,
        durationSeconds: this.meta.durationSeconds,
        finishedAt: new Date(current).toISOString()
      };
      return this.result;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Classement local (localStorage) avec repli en mémoire si bloqué.    */
  /* ------------------------------------------------------------------ */
  const Leaderboard = (function () {
    let storageKey = 'port22_audit_urgence_scores_v1';
    let limit = 10;
    let memory = [];
    let useMemory = false;

    function configure(meta) {
      storageKey = meta.leaderboardKey;
      limit = Math.max(1, clampInt(meta.leaderboardLimit, 10));
    }

    function sortEntries(entries) {
      return entries.slice().sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        if (b.remainingSeconds !== a.remainingSeconds) return b.remainingSeconds - a.remainingSeconds;
        const dateA = Date.parse(a.finishedAt) || 0;
        const dateB = Date.parse(b.finishedAt) || 0;
        if (dateA !== dateB) return dateA - dateB;
        return String(a.id).localeCompare(String(b.id));
      });
    }

    function sanitize(raw) {
      if (!Array.isArray(raw)) return [];
      return raw
        .filter(function (entry) {
          return entry && typeof entry === 'object' && typeof entry.playerName === 'string' &&
            typeof entry.score === 'number' && Number.isFinite(entry.score);
        })
        .map(function (entry) {
          return {
            id: typeof entry.id === 'string' && entry.id ? entry.id : 'legacy-' + Math.random().toString(36).slice(2),
            playerName: entry.playerName.slice(0, 18),
            score: Math.max(0, Math.round(entry.score)),
            remainingSeconds: Math.max(0, clampInt(entry.remainingSeconds, 0)),
            flawsFound: Math.max(0, clampInt(entry.flawsFound, 0)),
            puzzlesSolved: Math.max(0, clampInt(entry.puzzlesSolved, 0)),
            hintsUsed: Math.max(0, clampInt(entry.hintsUsed, 0)),
            success: Boolean(entry.success),
            durationSeconds: Math.max(1, clampInt(entry.durationSeconds, 600)),
            finishedAt: typeof entry.finishedAt === 'string' ? entry.finishedAt : new Date(0).toISOString()
          };
        });
    }

    function readAll() {
      // Après un échec d'écriture (quota, stockage bloqué), la mémoire fait foi.
      if (useMemory) return memory.slice();
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw === null) return memory.slice();
        return sanitize(JSON.parse(raw));
      } catch (error) {
        useMemory = true;
        return memory.slice();
      }
    }

    function writeAll(entries) {
      memory = entries.slice();
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(entries.slice(0, limit)));
        useMemory = false;
      } catch (error) {
        // Stockage indisponible : le classement reste utilisable pendant la session.
        useMemory = true;
      }
    }

    function load() {
      return sortEntries(readAll()).slice(0, limit);
    }

    /* Renvoie le rang réel de la nouvelle entrée, même si elle sort du top. */
    function add(result) {
      const entry = {
        id: result.id,
        playerName: String(result.playerName || 'Auditeur').slice(0, 18),
        score: Math.max(0, Math.round(result.score)),
        remainingSeconds: Math.max(0, clampInt(result.remainingSeconds, 0)),
        flawsFound: Math.max(0, clampInt(result.flawsFound, 0)),
        puzzlesSolved: Math.max(0, clampInt(result.puzzlesSolved, 0)),
        hintsUsed: Math.max(0, clampInt(result.hintsUsed, 0)),
        success: Boolean(result.success),
        durationSeconds: Math.max(1, clampInt(result.durationSeconds, 600)),
        finishedAt: result.finishedAt || new Date().toISOString()
      };

      const all = sortEntries(readAll().concat(entry));
      const rank = all.findIndex(function (item) { return item.id === entry.id; }) + 1;
      writeAll(all.slice(0, limit));
      return {
        entry: entry,
        entries: all.slice(0, limit),
        rank: rank,
        inTop: rank <= limit,
        total: all.length
      };
    }

    return { configure: configure, load: load, add: add, sortEntries: sortEntries };
  })();

  PORT22.AuditRun = AuditRun;
  PORT22.Leaderboard = Leaderboard;
  PORT22.formatTime = formatTime;
})();
