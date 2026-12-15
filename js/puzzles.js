/* PORT 22 — affichage et vérification des failles et des énigmes. */
(function () {
  'use strict';

  const PORT22 = (window.PORT22 = window.PORT22 || {});

  const ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12.5 4.2 4.2L19 7"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.3 1 2.3h6c0-1 .3-1.8 1-2.3A7 7 0 0 0 12 2Z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><path d="M12 15v2.5"/></svg>',
    unlock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/><path d="M12 15v2.5"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>',
    dot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="7"/></svg>'
  };

  let dialog = null;
  let ui = null;
  let data = null;
  let ctx = null;
  let view = null;

  function icon(name) {
    return ICONS[name] || '';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function normalizeAnswer(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
  }

  function findFlaw(id) {
    return data.flaws.find(function (flaw) { return flaw.id === id; });
  }

  function findPuzzle(id) {
    return data.puzzles.find(function (puzzle) { return puzzle.id === id; });
  }

  function findAccess(id) {
    return data.accessPoints.find(function (access) { return access.id === id; });
  }

  function currentRun() {
    return ctx.getRun();
  }

  function pulseShake(element) {
    if (!element) return;
    element.classList.remove('is-shaking');
    void element.offsetWidth;
    element.classList.add('is-shaking');
  }

  function setDialogVariant(variant) {
    dialog.classList.toggle('game-dialog--wide', variant === 'wide');
  }

  function setHeader(eyebrow, title, showBack) {
    ui.eyebrow.textContent = eyebrow;
    ui.title.textContent = title;
    ui.back.hidden = !showBack;
  }

  function focusContent() {
    window.requestAnimationFrame(function () {
      ui.content.focus({ preventScroll: true });
      ui.content.scrollTop = 0;
    });
  }

  function openDialog(variant) {
    setDialogVariant(variant);
    if (!dialog.open) {
      dialog.showModal();
    }
    focusContent();
  }

  function close() {
    if (dialog && dialog.open) dialog.close();
    view = null;
  }

  /* ------------------------------------------------------------------ */
  /* Choix de réponse (failles, adresse IP, mot de passe)                */
  /* ------------------------------------------------------------------ */
  function optionsHtml(options, mono) {
    return options.map(function (option) {
      return (
        '<label class="answer-option' + (mono ? ' answer-option--mono' : '') + '" data-option="' + escapeHtml(option.id) + '">' +
          '<input type="radio" name="answer" value="' + escapeHtml(option.id) + '">' +
          '<span class="answer-option__mark" aria-hidden="true"></span>' +
          '<span class="answer-option__text">' + escapeHtml(option.text) + '</span>' +
        '</label>'
      );
    }).join('');
  }

  function bindChoiceForm(form, answerId, onCorrect) {
    const submit = form.querySelector('#submit-btn');
    const feedback = form.querySelector('#form-feedback');

    function clearWrong() {
      form.querySelectorAll('.answer-option.is-wrong').forEach(function (el) { el.classList.remove('is-wrong'); });
      if (feedback) feedback.textContent = '';
    }

    form.addEventListener('change', function () {
      clearWrong();
      if (submit) submit.disabled = !form.querySelector('input[name="answer"]:checked');
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const selected = form.querySelector('input[name="answer"]:checked');
      if (!selected) return;
      const label = selected.closest('.answer-option');
      if (selected.value === answerId) {
        onCorrect();
        return;
      }
      const penalty = ctx.onWrongAnswer();
      if (!penalty || penalty.timedOut) return;
      clearWrong();
      if (label) label.classList.add('is-wrong');
      if (feedback) feedback.textContent = 'Ce n’est pas la bonne réponse. −' + penalty.penaltySeconds + ' s sur le chrono.';
      pulseShake(form);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Failles                                                             */
  /* ------------------------------------------------------------------ */
  function openFlaw(flawId) {
    const flaw = findFlaw(flawId);
    if (!flaw) return;
    view = { type: 'flaw', flaw: flaw };
    setHeader('FAILLE À CORRIGER · +' + flaw.points + ' PTS', flaw.title, false);

    if (currentRun().flawsFound.has(flaw.id)) {
      renderFlawSolved(flaw, false);
    } else {
      renderFlawQuestion(flaw);
    }
    openDialog('normal');
  }

  function renderFlawQuestion(flaw) {
    ui.content.innerHTML =
      '<div class="question-view">' +
        '<p class="lead">' + escapeHtml(flaw.question) + '</p>' +
        '<form id="answer-form" class="answer-form" novalidate>' +
          '<fieldset class="answers-fieldset">' +
            '<legend class="sr-only">Choisis la bonne pratique</legend>' +
            '<div class="answers">' + optionsHtml(flaw.options, false) + '</div>' +
          '</fieldset>' +
          '<div class="action-row">' +
            '<p class="form-feedback" id="form-feedback" role="alert" aria-live="assertive"></p>' +
            '<button type="submit" class="btn btn--primary" id="submit-btn" disabled>Valider ' + icon('arrowRight') + '</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    const form = ui.content.querySelector('#answer-form');
    bindChoiceForm(form, flaw.answer, function () {
      const result = ctx.onSolveFlaw(flaw.id);
      renderFlawSolved(flaw, Boolean(result && result.credited), result && result.points);
    });
  }

  function renderFlawSolved(flaw, justSolved, awardedPoints) {
    const points = typeof awardedPoints === 'number' && awardedPoints > 0 ? awardedPoints : flaw.points;
    ui.content.innerHTML =
      '<div class="result-view">' +
        '<div class="result-view__badge" aria-hidden="true">' + icon('check') + '</div>' +
        '<p class="result-view__kicker">' + (justSolved ? '+' + points + ' pts · Bonne pratique' : 'Faille déjà corrigée') + '</p>' +
        '<h3 class="result-view__title">' + (justSolved ? 'Faille neutralisée' : 'Faille déjà neutralisée') + '</h3>' +
        '<p class="result-view__lead">' + escapeHtml(flaw.explanation) + '</p>' +
        '<div class="takeaway">' +
          '<span class="takeaway__label">La bonne pratique</span>' +
          '<p>' + escapeHtml(flaw.practice) + '</p>' +
        '</div>' +
        '<div class="action-row action-row--end">' +
          '<button type="button" class="btn btn--primary" data-action="close">Continuer l’audit ' + icon('arrowRight') + '</button>' +
        '</div>' +
      '</div>';

    const button = ui.content.querySelector('[data-action="close"]');
    if (button) button.addEventListener('click', close);
    focusContent();
  }

  /* ------------------------------------------------------------------ */
  /* Terminal / Porte : listes d'énigmes                                 */
  /* ------------------------------------------------------------------ */
  function puzzleCard(puzzle, index) {
    const solved = currentRun().puzzlesSolved.has(puzzle.id);
    return (
      '<article class="puzzle-card' + (solved ? ' is-solved' : '') + '">' +
        '<div class="puzzle-card__num" aria-hidden="true">' + String(index + 1).padStart(2, '0') + '</div>' +
        '<div class="puzzle-card__body">' +
          '<p class="puzzle-card__cat">' + escapeHtml(puzzle.category) + '</p>' +
          '<h4 class="puzzle-card__title">' + escapeHtml(puzzle.title) + '</h4>' +
        '</div>' +
        '<div class="puzzle-card__side">' +
          '<span class="pill ' + (solved ? 'pill--solved' : 'pill--todo') + '">' + (solved ? 'Résolue' : '+' + puzzle.points + ' pts') + '</span>' +
          '<button type="button" class="btn btn--small ' + (solved ? 'btn--secondary' : 'btn--primary') + '" data-action="open-puzzle" data-puzzle-id="' + escapeHtml(puzzle.id) + '">' + (solved ? 'Revoir' : 'Ouvrir') + '</button>' +
        '</div>' +
      '</article>'
    );
  }

  function hubEyebrow(access) {
    return access.kind === 'door' ? 'SORTIE · DIGICODE' : 'POSTE NOVA-07 · ACCÈS TERMINAL';
  }

  function openHub(accessId) {
    const access = findAccess(accessId);
    if (!access) return;
    view = { type: 'hub', access: access };
    setHeader(hubEyebrow(access), access.label, false);

    if (access.kind === 'door') {
      renderDoorHub(access);
    } else {
      renderPcHub(access);
    }
    openDialog('wide');
  }

  function bindHub(access) {
    ui.content.querySelectorAll('[data-action="open-puzzle"]').forEach(function (button) {
      button.addEventListener('click', function () {
        openPuzzle(button.getAttribute('data-puzzle-id'));
      });
    });
    const unlockBtn = ui.content.querySelector('[data-action="unlock-door"]');
    if (unlockBtn) {
      unlockBtn.addEventListener('click', function () {
        if (unlockBtn.disabled) return;
        ctx.onRequestUnlock();
      });
    }
    // Le bouton « Retour » de l'en-tête ramène toujours au hub courant.
    ui.back.dataset.access = access.id;
  }

  function renderPcHub(access) {
    const run = currentRun();
    const puzzles = data.puzzles.filter(function (puzzle) { return puzzle.access === access.id; });
    const solvedCount = puzzles.filter(function (puzzle) { return run.puzzlesSolved.has(puzzle.id); }).length;
    const percent = puzzles.length ? Math.round((solvedCount / puzzles.length) * 100) : 0;

    ui.content.innerHTML =
      '<div class="hub">' +
        '<p class="lead">' + escapeHtml(access.description) + '</p>' +
        '<div class="hub__summary">' +
          '<div class="hub__summary-text"><strong>' + solvedCount + ' / ' + puzzles.length + '</strong><span>énigmes résolues sur ce poste</span></div>' +
          '<div class="progress" role="progressbar" aria-label="Énigmes du poste résolues" aria-valuemin="0" aria-valuemax="' + puzzles.length + '" aria-valuenow="' + solvedCount + '"><span style="width:' + percent + '%"></span></div>' +
        '</div>' +
        '<div class="puzzle-list">' + puzzles.map(puzzleCard).join('') + '</div>' +
        (solvedCount === puzzles.length
          ? '<p class="hub__complete">' + icon('check') + ' Toutes les énigmes de ce poste sont résolues.</p>'
          : '<p class="hub__note">' + icon('bulb') + ' Les indices se débloquent avec les points gagnés pendant l’audit.</p>') +
      '</div>';

    bindHub(access);
    focusContent();
  }

  function checklistHtml(items, solvedSet) {
    return items.map(function (item) {
      const solved = solvedSet.has(item.id);
      return (
        '<li class="check-item' + (solved ? ' is-done' : '') + '">' +
          '<span class="check-item__mark" aria-hidden="true">' + icon(solved ? 'check' : 'dot') + '</span>' +
          '<span>' + escapeHtml(item.label) + '</span>' +
          '<span class="sr-only">' + (solved ? ' : fait' : ' : à faire') + '</span>' +
        '</li>'
      );
    }).join('');
  }

  function renderDoorHub(access) {
    const run = currentRun();
    const flawTotal = data.flaws.length;
    const puzzleTotal = data.puzzles.length;
    const flawsSolved = data.flaws.filter(function (flaw) { return run.flawsFound.has(flaw.id); }).length;
    const puzzlesSolved = data.puzzles.filter(function (puzzle) { return run.puzzlesSolved.has(puzzle.id); }).length;
    const ready = flawsSolved === flawTotal && puzzlesSolved === puzzleTotal;
    const missingFlaws = flawTotal - flawsSolved;
    const missingPuzzles = puzzleTotal - puzzlesSolved;
    const missingParts = [];
    if (missingFlaws > 0) missingParts.push(missingFlaws + (missingFlaws > 1 ? ' failles' : ' faille'));
    if (missingPuzzles > 0) missingParts.push(missingPuzzles + (missingPuzzles > 1 ? ' énigmes' : ' énigme'));
    const missingText = ready
      ? 'Toutes les conditions sont réunies. Tu peux ouvrir la porte et sortir.'
      : 'Il manque encore ' + missingParts.join(' et ') + '.';

    const doorPuzzles = data.puzzles.filter(function (puzzle) { return puzzle.access === access.id; });
    const doorSolved = doorPuzzles.filter(function (puzzle) { return run.puzzlesSolved.has(puzzle.id); }).length;

    ui.content.innerHTML =
      '<div class="hub">' +
        '<p class="lead">La porte ne s’ouvrira que lorsque les ' + flawTotal + ' failles seront corrigées et les ' + puzzleTotal + ' énigmes résolues.</p>' +
        '<section class="door-console' + (ready ? ' is-ready' : '') + '" aria-label="État du verrouillage">' +
          '<div class="door-console__checks">' +
            '<div class="check-group">' +
              '<h3>Failles corrigées <span>' + flawsSolved + ' / ' + flawTotal + '</span></h3>' +
              '<ul class="check-list">' + checklistHtml(data.flaws, run.flawsFound) + '</ul>' +
            '</div>' +
            '<div class="check-group">' +
              '<h3>Énigmes résolues <span>' + puzzlesSolved + ' / ' + puzzleTotal + '</span></h3>' +
              '<ul class="check-list">' + checklistHtml(data.puzzles.map(function (puzzle) { return { id: puzzle.id, label: puzzle.title }; }), run.puzzlesSolved) + '</ul>' +
            '</div>' +
          '</div>' +
          '<div class="door-console__action">' +
            '<div class="door-console__lock" aria-hidden="true">' + icon(ready ? 'unlock' : 'lock') + '</div>' +
            '<p class="door-console__title">' + (ready ? 'Accès autorisé' : 'Porte verrouillée') + '</p>' +
            '<p class="door-console__text">' + missingText + '</p>' +
            '<button type="button" class="btn ' + (ready ? 'btn--success' : 'btn--primary') + '" data-action="unlock-door"' + (ready ? '' : ' disabled') + '>' +
              (ready ? 'Déverrouiller la porte ' + icon('arrowRight') : 'Verrouillage actif') +
            '</button>' +
          '</div>' +
        '</section>' +
        '<div class="hub__section-head">' +
          '<h3>Énigmes de la porte</h3>' +
          '<span>' + doorSolved + ' / ' + doorPuzzles.length + ' résolues</span>' +
        '</div>' +
        '<div class="puzzle-list">' + doorPuzzles.map(puzzleCard).join('') + '</div>' +
      '</div>';

    bindHub(access);
    focusContent();
  }

  /* ------------------------------------------------------------------ */
  /* Énigmes : texte, choix, boîte mail                                  */
  /* ------------------------------------------------------------------ */
  function openPuzzle(puzzleId) {
    const puzzle = findPuzzle(puzzleId);
    if (!puzzle) return;
    const access = findAccess(puzzle.access);
    view = { type: 'puzzle', puzzle: puzzle, access: access };

    setHeader(access.label.toUpperCase() + ' · ' + puzzle.category.toUpperCase(), puzzle.title, true);
    if (currentRun().puzzlesSolved.has(puzzle.id)) {
      renderPuzzleSolved(puzzle, false);
    } else {
      renderPuzzleQuestion(puzzle);
    }
    openDialog(puzzle.type === 'email' ? 'wide' : 'normal');
  }

  function renderDisplay(puzzle) {
    if (!puzzle.display) return '';
    if (puzzle.display.kind === 'code') {
      const tokens = String(puzzle.display.value).split(/\s+/).filter(Boolean);
      return (
        '<div class="signal-box">' +
          '<div class="signal-box__bar"><span class="signal-box__dots" aria-hidden="true"><i></i><i></i><i></i></span><span>' + escapeHtml(puzzle.display.label) + '</span></div>' +
          '<code class="signal-tokens" aria-label="' + escapeHtml(puzzle.display.value) + '">' +
            tokens.map(function (token) { return '<span class="signal-token">' + escapeHtml(token) + '</span>'; }).join('') +
          '</code>' +
        '</div>'
      );
    }
    return '';
  }

  function hintsMarkup(puzzle) {
    const run = currentRun();
    const total = puzzle.hints.length;
    const used = Math.min(run.hintCount(puzzle.id), total);
    const next = puzzle.hints[used];
    const enough = !next || run.score >= next.cost;

    let list = '';
    if (used > 0) {
      list = '<ol class="hints__list">' + puzzle.hints.slice(0, used).map(function (hint, index) {
        return (
          '<li class="hint' + (index === used - 1 ? ' hint--latest' : '') + '">' +
            '<span class="hint__icon" aria-hidden="true">' + icon('bulb') + '</span>' +
            '<p>' + escapeHtml(hint.text) + '</p>' +
          '</li>'
        );
      }).join('') + '</ol>';
    }

    let buy = '';
    if (next) {
      buy =
        '<div class="hints__buy">' +
          '<button type="button" class="btn btn--hint" data-action="unlock-hint"' + (enough ? '' : ' disabled') + '>' +
            icon('bulb') + ' Débloquer l’indice ' + (used + 1) + '<span class="hint-cost">−' + next.cost + ' pts</span>' +
          '</button>' +
          '<p class="hints__note">' +
            (enough
              ? 'Chaque indice est déduit de ton score.'
              : 'Il te manque ' + (next.cost - run.score) + ' pts. Gagne des points en corrigeant une faille ou en résolvant une énigme.') +
          '</p>' +
        '</div>';
    } else {
      buy = '<p class="hints__done">Tous les indices sont débloqués.</p>';
    }

    return (
      '<section class="hints" aria-label="Indices">' +
        '<div class="hints__head">' +
          '<span class="hints__title">' + icon('bulb') + ' Indices</span>' +
          '<span class="hints__count">' + used + ' / ' + total + ' débloqué' + (used > 1 ? 's' : '') + '</span>' +
        '</div>' +
        list +
        buy +
        '<p class="hints__feedback" role="status"></p>' +
      '</section>'
    );
  }

  function bindHints(puzzle) {
    const slot = ui.content.querySelector('#hints-slot');
    if (!slot) return;
    const button = slot.querySelector('[data-action="unlock-hint"]');
    if (!button) return;
    button.addEventListener('click', function () {
      const run = currentRun();
      const index = Math.min(run.hintCount(puzzle.id), puzzle.hints.length - 1);
      const result = ctx.onUnlockHint(puzzle, index);
      const feedback = slot.querySelector('.hints__feedback');
      if (result && result.ok) {
        slot.innerHTML = hintsMarkup(puzzle);
        bindHints(puzzle);
        const newFeedback = ui.content.querySelector('#hints-slot .hints__feedback');
        if (newFeedback) {
          newFeedback.textContent = 'Indice débloqué : −' + result.cost + ' pts.';
          newFeedback.tabIndex = -1;
        }
        // Le bouton qui avait le focus vient d'être recréé : on garde le focus dans la modale.
        const nextButton = slot.querySelector('[data-action="unlock-hint"]');
        if (nextButton) {
          nextButton.focus({ preventScroll: true });
        } else if (newFeedback) {
          newFeedback.focus({ preventScroll: true });
        }
      } else if (feedback) {
        const missing = result && typeof result.missing === 'number' ? result.missing : 0;
        feedback.textContent = missing > 0
          ? 'Points insuffisants : il te manque ' + missing + ' pts.'
          : 'Cet indice n’est pas disponible.';
      }
    });
  }

  function renderPuzzleQuestion(puzzle) {
    let formInner = '';

    if (puzzle.type === 'text') {
      formInner =
        '<div class="field">' +
          '<label class="field__label" for="answer-input">Ta réponse</label>' +
          '<input class="code-input" id="answer-input" name="answer" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="60" placeholder="' + escapeHtml(puzzle.placeholder || 'Écris ta réponse') + '">' +
        '</div>' +
        '<div class="action-row">' +
          '<p class="form-feedback" id="form-feedback" role="alert" aria-live="assertive"></p>' +
          '<button type="submit" class="btn btn--primary" id="submit-btn">Valider ' + icon('arrowRight') + '</button>' +
        '</div>';
    } else if (puzzle.type === 'choice') {
      formInner =
        '<fieldset class="answers-fieldset">' +
          '<legend class="sr-only">Choisis la bonne réponse</legend>' +
          '<div class="answers">' + optionsHtml(puzzle.options, Boolean(puzzle.monospaceOptions)) + '</div>' +
        '</fieldset>' +
        '<div class="action-row">' +
          '<p class="form-feedback" id="form-feedback" role="alert" aria-live="assertive"></p>' +
          '<button type="submit" class="btn btn--primary" id="submit-btn" disabled>Valider ' + icon('arrowRight') + '</button>' +
        '</div>';
    } else if (puzzle.type === 'email') {
      formInner = renderMailbox(puzzle, isSmallScreen() ? null : puzzle.messages[0].id);
    }

    ui.content.innerHTML =
      '<div class="puzzle-view puzzle-view--' + escapeHtml(puzzle.type) + '">' +
        '<p class="lead">' + escapeHtml(puzzle.question) + '</p>' +
        renderDisplay(puzzle) +
        '<form id="puzzle-form" class="puzzle-form" novalidate>' + formInner + '</form>' +
        '<div id="hints-slot">' + hintsMarkup(puzzle) + '</div>' +
      '</div>';

    const form = ui.content.querySelector('#puzzle-form');
    if (puzzle.type === 'text') {
      bindTextPuzzle(form, puzzle);
    } else if (puzzle.type === 'choice') {
      bindChoiceForm(form, puzzle.answer, function () {
        const result = ctx.onSolvePuzzle(puzzle.id);
        renderPuzzleSolved(puzzle, Boolean(result && result.credited), result && result.points);
      });
    } else if (puzzle.type === 'email') {
      bindEmailPuzzle(form, puzzle);
    }
    bindHints(puzzle);
    focusContent();
  }

  function isSmallScreen() {
    return window.matchMedia('(max-width: 720px)').matches;
  }

  function bindTextPuzzle(form, puzzle) {
    const input = form.querySelector('#answer-input');
    const feedback = form.querySelector('#form-feedback');

    if (input) {
      input.addEventListener('input', function () {
        if (feedback) feedback.textContent = '';
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const raw = input ? input.value : '';
      if (!normalizeAnswer(raw)) {
        if (feedback) feedback.textContent = 'Écris une réponse avant de valider.';
        if (input) input.focus();
        return;
      }
      const normalized = normalizeAnswer(raw);
      const correct = puzzle.answers.some(function (answer) {
        return normalizeAnswer(answer) === normalized;
      });
      if (correct) {
        const result = ctx.onSolvePuzzle(puzzle.id);
        renderPuzzleSolved(puzzle, Boolean(result && result.credited), result && result.points);
        return;
      }
      const penalty = ctx.onWrongAnswer();
      if (!penalty || penalty.timedOut) return;
      if (feedback) feedback.textContent = 'Ce n’est pas le bon décodage. −' + penalty.penaltySeconds + ' s sur le chrono.';
      pulseShake(form);
      if (input) input.select();
    });
  }

  function initials(name) {
    const words = String(name || '').split(/[\s—–-]+/).filter(Boolean);
    return words.slice(0, 2).map(function (word) { return word.charAt(0).toUpperCase(); }).join('') || '?';
  }

  function mailViewHtml(mail) {
    return (
      '<button type="button" class="mail-view__back" data-action="mail-back">' + icon('arrowLeft') + ' Boîte de réception</button>' +
      '<p class="mail-view__subject">' + escapeHtml(mail.subject) + '</p>' +
      '<div class="mail-view__from">' +
        '<span class="mail-avatar" aria-hidden="true">' + escapeHtml(initials(mail.fromName)) + '</span>' +
        '<div class="mail-view__identity">' +
          '<p class="mail-view__sender">' + escapeHtml(mail.fromName) + '</p>' +
          '<p class="mail-view__address">&lt;' + escapeHtml(mail.fromAddress) + '&gt;</p>' +
        '</div>' +
        '<span class="mail-view__time">' + escapeHtml(mail.time) + '</span>' +
      '</div>' +
      '<p class="mail-view__to">À : ' + escapeHtml(mail.to) + '</p>' +
      '<div class="mail-view__body">' +
        mail.body.map(function (paragraph) { return '<p>' + escapeHtml(paragraph) + '</p>'; }).join('') +
        (mail.link ? '<p class="mail-link">' + escapeHtml(mail.link) + '</p>' : '') +
        (mail.signature ? '<p class="mail-view__signature">' + escapeHtml(mail.signature) + '</p>' : '') +
      '</div>' +
      '<div class="mail-view__actions">' +
        '<p class="form-feedback mail-feedback" id="form-feedback" role="alert" aria-live="assertive"></p>' +
        '<button type="button" class="btn btn--danger btn--small" data-action="report-mail">Signaler comme phishing</button>' +
      '</div>'
    );
  }

  function renderMailbox(puzzle, initialId) {
    const selected = puzzle.messages.find(function (mail) { return mail.id === initialId; }) || puzzle.messages[0];
    const list = puzzle.messages.map(function (mail) {
      const active = mail.id === initialId;
      return (
        '<button type="button" class="mail-item' + (active ? ' is-active' : '') + '" data-mail-id="' + escapeHtml(mail.id) + '"' + (active ? ' aria-current="true"' : '') + '>' +
          '<span class="mail-item__top"><span class="mail-item__from">' + escapeHtml(mail.fromName) + '</span><span class="mail-item__time">' + escapeHtml(mail.time) + '</span></span>' +
          '<span class="mail-item__subject">' + escapeHtml(mail.subject) + '</span>' +
          '<span class="mail-item__preview">' + escapeHtml(mail.preview) + '</span>' +
        '</button>'
      );
    }).join('');

    return (
      '<div class="mailbox' + (initialId ? ' is-reading' : '') + '">' +
        '<div class="mailbox__top">' +
          '<span>' + icon('mail') + ' Boîte de réception</span>' +
          '<span class="mailbox__account">Session de Léa · ' + escapeHtml(puzzle.display.account) + '</span>' +
        '</div>' +
        '<div class="mailbox__layout">' +
          '<div class="mail-list" aria-label="Messages reçus">' + list + '</div>' +
          '<article class="mail-view" aria-live="polite">' + mailViewHtml(selected) + '</article>' +
        '</div>' +
      '</div>'
    );
  }

  function bindEmailPuzzle(form, puzzle) {
    const mailbox = form.querySelector('.mailbox');
    const mailView = form.querySelector('.mail-view');
    let selectedId = isSmallScreen() ? null : puzzle.messages[0].id;

    function showMail(mailId) {
      const mail = puzzle.messages.find(function (item) { return item.id === mailId; });
      if (!mail) return;
      selectedId = mailId;
      mailbox.querySelectorAll('.mail-item').forEach(function (item) {
        const active = item.getAttribute('data-mail-id') === mailId;
        item.classList.toggle('is-active', active);
        item.classList.toggle('is-wrong', false);
        if (active) item.setAttribute('aria-current', 'true');
        else item.removeAttribute('aria-current');
      });
      mailView.innerHTML = mailViewHtml(mail);
      mailbox.classList.add('is-reading');
      const viewport = mailView.closest('.modal__content');
      if (viewport) viewport.scrollTop = 0;
      // Sur mobile, la liste est masquée : le focus passe sur le bouton retour du message.
      if (isSmallScreen()) {
        const backButton = mailView.querySelector('[data-action="mail-back"]');
        if (backButton) backButton.focus({ preventScroll: true });
      }
    }

    mailbox.addEventListener('click', function (event) {
      const item = event.target.closest('.mail-item');
      if (item) {
        showMail(item.getAttribute('data-mail-id'));
        return;
      }
      const back = event.target.closest('[data-action="mail-back"]');
      if (back) {
        mailbox.classList.remove('is-reading');
        // Le bouton retour disparaît avec la vue : le focus revient sur le message ouvert.
        if (selectedId) {
          const previousItem = Array.prototype.slice.call(mailbox.querySelectorAll('.mail-item')).find(function (item) {
            return item.getAttribute('data-mail-id') === selectedId;
          });
          if (previousItem) previousItem.focus();
        }
        return;
      }
      const report = event.target.closest('[data-action="report-mail"]');
      if (report) {
        if (!selectedId) return;
        if (selectedId === puzzle.answer) {
          const result = ctx.onSolvePuzzle(puzzle.id);
          renderPuzzleSolved(puzzle, Boolean(result && result.credited), result && result.points);
          return;
        }
        const penalty = ctx.onWrongAnswer();
        if (!penalty || penalty.timedOut) return;
        const feedback = mailView.querySelector('#form-feedback');
        if (feedback) feedback.textContent = 'Ce message n’est pas un phishing. −' + penalty.penaltySeconds + ' s sur le chrono.';
        const activeItem = mailbox.querySelector('.mail-item.is-active');
        if (activeItem) activeItem.classList.add('is-wrong');
        pulseShake(mailView);
      }
    });
  }

  function renderPuzzleSolved(puzzle, justSolved, awardedPoints) {
    const access = findAccess(puzzle.access);
    const points = typeof awardedPoints === 'number' && awardedPoints > 0 ? awardedPoints : puzzle.points;
    const backLabel = access.kind === 'door' ? 'Retour à la porte' : 'Retour au terminal';

    ui.content.innerHTML =
      '<div class="result-view">' +
        '<div class="result-view__badge" aria-hidden="true">' + icon('check') + '</div>' +
        '<p class="result-view__kicker">' + (justSolved ? '+' + points + ' pts · Énigme résolue' : 'Énigme déjà résolue') + '</p>' +
        '<h3 class="result-view__title">' + (justSolved ? 'Verrou débloqué' : 'Verrou déjà débloqué') + '</h3>' +
        '<p class="result-view__lead">' + escapeHtml(puzzle.explanation) + '</p>' +
        '<div class="takeaway">' +
          '<span class="takeaway__label">À retenir</span>' +
          '<p>' + escapeHtml(puzzle.takeaway) + '</p>' +
        '</div>' +
        '<div class="action-row action-row--end">' +
          '<button type="button" class="btn btn--secondary" data-action="back-hub">' + icon('arrowLeft') + ' ' + backLabel + '</button>' +
          '<button type="button" class="btn btn--primary" data-action="close">Continuer l’audit ' + icon('arrowRight') + '</button>' +
        '</div>' +
      '</div>';

    const backButton = ui.content.querySelector('[data-action="back-hub"]');
    if (backButton) {
      backButton.addEventListener('click', function () { openHub(access.id); });
    }
    const closeButton = ui.content.querySelector('[data-action="close"]');
    if (closeButton) closeButton.addEventListener('click', close);
    focusContent();
  }

  /* ------------------------------------------------------------------ */
  /* Initialisation                                                      */
  /* ------------------------------------------------------------------ */
  function init(options) {
    data = options.data;
    ctx = options.callbacks;
    dialog = document.getElementById('game-dialog');
    ui = {
      eyebrow: document.getElementById('modal-eyebrow'),
      title: document.getElementById('modal-title'),
      content: document.getElementById('modal-content'),
      back: document.getElementById('modal-back'),
      closeButton: document.getElementById('modal-close')
    };

    ui.closeButton.addEventListener('click', close);
    ui.back.addEventListener('click', function () {
      if (!view) return;
      if (view.type === 'puzzle') {
        openHub(view.puzzle.access);
      } else {
        close();
      }
    });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) close();
    });
    dialog.addEventListener('close', function () {
      view = null;
    });
  }

  PORT22.Puzzles = {
    init: init,
    openFlaw: openFlaw,
    openHub: openHub,
    openPuzzle: openPuzzle,
    close: close,
    isOpen: function () { return Boolean(dialog && dialog.open); }
  };
})();
