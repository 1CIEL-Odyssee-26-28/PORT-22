/* PORT 22 — chargement et validation des données du jeu. */
(function () {
  'use strict';

  const PORT22 = (window.PORT22 = window.PORT22 || {});

  function fail(message) {
    throw new Error('Données invalides : ' + message);
  }

  function isText(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }

  function requireBox(box, label) {
    if (!box || typeof box !== 'object') fail(label + ' : hitbox manquante.');
    ['x', 'y', 'w', 'h'].forEach(function (key) {
      if (typeof box[key] !== 'number' || !Number.isFinite(box[key])) {
        fail(label + ' : hitbox.' + key + ' doit être un nombre.');
      }
    });
  }

  /* Les identifiants servent aussi de sélecteurs CSS dans room.js. */
  function requireId(value, label) {
    if (!isText(value) || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(value)) {
      fail(label + ' : identifiant invalide (lettres, chiffres, - ou _ uniquement).');
    }
  }

  function requireUniqueIds(list, label, idKey) {
    const seen = new Set();
    list.forEach(function (item) {
      const value = item ? item[idKey] : null;
      requireId(value, label);
      if (seen.has(value)) fail(label + ' « ' + value + ' » est dupliqué.');
      seen.add(value);
    });
  }

  /* Vérifie la structure pour donner un message clair après une modification du JSON. */
  function validate(data) {
    if (!data || typeof data !== 'object') fail('objet racine absent.');
    const meta = data.meta;
    if (!meta || typeof meta !== 'object') fail('bloc meta absent.');
    ['durationSeconds', 'wrongPenaltySeconds', 'timeBonusPerSecond', 'leaderboardLimit'].forEach(function (key) {
      if (typeof meta[key] !== 'number' || meta[key] <= 0) fail('meta.' + key + ' doit être un nombre positif.');
    });
    if (!isText(meta.leaderboardKey)) fail('meta.leaderboardKey manquant.');
    if (!Array.isArray(data.accessPoints)) fail('accessPoints doit être une liste.');
    if (!Array.isArray(data.flaws) || !data.flaws.length) fail('flaws doit contenir au moins une faille.');
    if (!Array.isArray(data.puzzles) || !data.puzzles.length) fail('puzzles doit contenir au moins une énigme.');

    const accessIds = new Set();
    data.accessPoints.forEach(function (access) {
      requireId(access.id, 'point d’accès');
      if (accessIds.has(access.id)) fail('identifiant de point d’accès dupliqué (« ' + access.id + ' »).');
      accessIds.add(access.id);
      if (access.kind !== 'pc' && access.kind !== 'door') {
        fail('accessPoint ' + access.id + ' : kind doit valoir « pc » ou « door ».');
      }
      if (!isText(access.label) || !isText(access.shortLabel) || !isText(access.description)) {
        fail('accessPoint ' + access.id + ' : label, shortLabel ou description manquant.');
      }
      requireBox(access.hitbox, 'accessPoint ' + access.id);
      (access.aliases || []).forEach(function (alias, index) {
        requireBox(alias.hitbox, 'accessPoint ' + access.id + ' alias ' + index);
      });
    });

    const flawIds = new Set();
    data.flaws.forEach(function (flaw) {
      requireId(flaw.id, 'faille');
      if (flawIds.has(flaw.id)) fail('identifiant de faille dupliqué (« ' + flaw.id + ' »).');
      flawIds.add(flaw.id);
      if (!isText(flaw.label) || !isText(flaw.shortLabel) || !isText(flaw.title) || !isText(flaw.question) ||
          !isText(flaw.explanation) || !isText(flaw.practice)) {
        fail('faille ' + flaw.id + ' : libellé, titre, question, explication ou bonne pratique manquant.');
      }
      if (typeof flaw.points !== 'number' || flaw.points <= 0) fail('faille ' + flaw.id + ' : points invalides.');
      requireBox(flaw.hitbox, 'faille ' + flaw.id);
      if (!Array.isArray(flaw.options) || !flaw.options.length ||
          !flaw.options.every(function (option) { return option && isText(option.text); })) {
        fail('faille ' + flaw.id + ' : options invalides.');
      }
      requireUniqueIds(flaw.options, 'faille ' + flaw.id + ' option', 'id');
      if (!flaw.options.some(function (option) { return option.id === flaw.answer; })) {
        fail('faille ' + flaw.id + ' : answer ne correspond à aucune option.');
      }
    });

    const puzzleIds = new Set();
    data.puzzles.forEach(function (puzzle) {
      requireId(puzzle.id, 'énigme');
      if (puzzleIds.has(puzzle.id)) fail('identifiant d’énigme dupliqué (« ' + puzzle.id + ' »).');
      puzzleIds.add(puzzle.id);
      if (!accessIds.has(puzzle.access)) fail('énigme ' + puzzle.id + ' : access inconnu (« ' + puzzle.access + ' »).');
      if (!isText(puzzle.category) || !isText(puzzle.title) || !isText(puzzle.question) ||
          !isText(puzzle.explanation) || !isText(puzzle.takeaway)) {
        fail('énigme ' + puzzle.id + ' : catégorie, titre, question, explication ou résumé manquant.');
      }
      if (typeof puzzle.points !== 'number' || puzzle.points <= 0) fail('énigme ' + puzzle.id + ' : points invalides.');
      if (!Array.isArray(puzzle.hints)) fail('énigme ' + puzzle.id + ' : hints doit être une liste.');
      puzzle.hints.forEach(function (hint, index) {
        if (!hint || !isText(hint.text) || typeof hint.cost !== 'number' || hint.cost <= 0) {
          fail('énigme ' + puzzle.id + ' : indice ' + (index + 1) + ' invalide.');
        }
      });

      if (puzzle.display !== undefined) {
        const display = puzzle.display;
        if (!display || typeof display !== 'object') fail('énigme ' + puzzle.id + ' : display invalide.');
        if (display.kind === 'code') {
          if (!isText(display.label) || !isText(display.value)) fail('énigme ' + puzzle.id + ' : display code incomplet (label et value).');
        } else if (display.kind === 'email') {
          if (!isText(display.account)) fail('énigme ' + puzzle.id + ' : display.email incomplet (account).');
        } else {
          fail('énigme ' + puzzle.id + ' : display.kind inconnu (« ' + display.kind + ' »).');
        }
      }

      if (puzzle.type === 'text') {
        if (!Array.isArray(puzzle.answers) || !puzzle.answers.length || !puzzle.answers.every(isText)) {
          fail('énigme ' + puzzle.id + ' : answers invalides.');
        }
      } else if (puzzle.type === 'choice') {
        if (!Array.isArray(puzzle.options) || !puzzle.options.length ||
            !puzzle.options.every(function (option) { return option && isText(option.text); })) {
          fail('énigme ' + puzzle.id + ' : options invalides.');
        }
        requireUniqueIds(puzzle.options, 'énigme ' + puzzle.id + ' option', 'id');
        if (!puzzle.options.some(function (option) { return option.id === puzzle.answer; })) {
          fail('énigme ' + puzzle.id + ' : answer ne correspond à aucune option.');
        }
      } else if (puzzle.type === 'email') {
        if (!puzzle.display || puzzle.display.kind !== 'email') {
          fail('énigme ' + puzzle.id + ' : display.email est obligatoire pour une boîte mail.');
        }
        if (!Array.isArray(puzzle.messages) || !puzzle.messages.length) fail('énigme ' + puzzle.id + ' : messages manquants.');
        const mailOk = puzzle.messages.every(function (mail) {
          return mail && isText(mail.fromName) && isText(mail.fromAddress) && isText(mail.to) &&
            isText(mail.subject) && isText(mail.preview) && isText(mail.time) &&
            Array.isArray(mail.body) && mail.body.every(isText);
        });
        if (!mailOk) fail('énigme ' + puzzle.id + ' : un message est incomplet.');
        requireUniqueIds(puzzle.messages, 'énigme ' + puzzle.id + ' message', 'id');
        if (!puzzle.messages.some(function (mail) { return mail.id === puzzle.answer; })) {
          fail('énigme ' + puzzle.id + ' : answer ne correspond à aucun message.');
        }
      } else {
        fail('énigme ' + puzzle.id + ' : type inconnu (« ' + puzzle.type + ' »).');
      }
    });

    if (accessIds.size < 1) fail('aucun point d’accès.');
    return data;
  }

  /**
   * En http(s), la source est data/game-data.json.
   * En file://, fetch() est bloqué par le navigateur : on utilise le miroir data/game-data.js.
   */
  async function load() {
    let data = null;
    let source = 'bundle';

    if (window.location.protocol !== 'file:') {
      let response = null;
      try {
        response = await fetch('data/game-data.json', { cache: 'no-store' });
      } catch (error) {
        console.warn('Lecture de data/game-data.json impossible, utilisation du miroir hors ligne.', error);
      }
      if (response && response.ok) {
        try {
          data = await response.json();
          source = 'json';
        } catch (error) {
          // Un fichier présent mais mal formé ne doit pas être masqué par un miroir périmé.
          throw new Error('Le fichier data/game-data.json contient une erreur de syntaxe JSON (' + error.message + ').');
        }
      }
    }

    if (!data) {
      if (!window.PORT22_DATA) {
        throw new Error('Données du jeu introuvables. Vérifie le dossier data/.');
      }
      data = window.PORT22_DATA;
    }

    validate(data);
    PORT22.dataSource = source;
    return data;
  }

  PORT22.loadData = load;
  PORT22.validateData = validate;
})();
