const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

const PORT = process.env.PORT || 3000;

const SPYMASTER_TIME = 90;
const OPERATIVE_TIME = 120;
const DISCONNECT_GRACE_MS = 180000; // 3 minutes grace period for phone screen locks / backgrounding
let turnTimerInterval = null;

app.use(express.static(__dirname));

const WORD_BANK = [
  'AFRICA', 'AGENT', 'AIR', 'ALIEN', 'ALPS', 'AMAZON', 'AMBULANCE', 'AMERICA', 'ANGEL', 'ANTARCTICA',
  'APPLE', 'ARM', 'ATLANTIS', 'AUSTRALIA', 'AZTEC', 'BACK', 'BALL', 'BAND', 'BANK', 'BAR',
  'BARK', 'BAT', 'BATTERY', 'BEACH', 'BEAR', 'BEAT', 'BED', 'BEIJING', 'BELL', 'BELT',
  'BERLIN', 'BERMUDA', 'BERRY', 'BILL', 'BLOCK', 'BOARD', 'BOLT', 'BOMB', 'BOND', 'BOOM',
  'BOOT', 'BOTTLE', 'BOW', 'BOX', 'BRIDGE', 'BRUSH', 'BUCK', 'BUFFALO', 'BUG', 'BUGLE',
  'BUTTON', 'CALF', 'CANADA', 'CAP', 'CAPITAL', 'CAR', 'CARD', 'CARROT', 'CASINO', 'CAST',
  'CAT', 'CELL', 'CENTAUR', 'CENTER', 'CHAIR', 'CHANGE', 'CHARGE', 'CHECK', 'CHEST', 'CHICK',
  'CHINA', 'CHOCOLATE', 'CHURCH', 'CIRCLE', 'CLIFF', 'CLOAK', 'CLUB', 'CODE', 'COLD', 'COMIC',
  'COMPOUND', 'CONCERT', 'CONDUCTOR', 'CONTRACT', 'COOK', 'COPPER', 'COTTON', 'COURT', 'COVER', 'CRANE',
  'CRASH', 'CRICKET', 'CROSS', 'CROWN', 'CYCLE', 'CZECH', 'DANCE', 'DATE', 'DAY', 'DEATH',
  'DECK', 'DEGREE', 'DIAMOND', 'DICE', 'DINOSAUR', 'DISEASE', 'DOCTOR', 'DOG', 'DRAFT', 'DRAGON',
  'DRESS', 'DRILL', 'DROP', 'DUCK', 'DWARF', 'EAGLE', 'EGYPT', 'EMBASSY', 'ENGINE', 'ENGLAND',
  'EUROPE', 'EYE', 'FACE', 'FAIR', 'FALL', 'FAN', 'FENCE', 'FIELD', 'FIGHTER', 'FIGURE',
  'FILE', 'FILM', 'FIRE', 'FISH', 'FLUTE', 'FLY', 'FOOT', 'FORCE', 'FOREST', 'FORK',
  'FRANCE', 'GAME', 'GAS', 'GENIUS', 'GERMANY', 'GHOST', 'GIANT', 'GLASS', 'GLOVE', 'GOLD',
  'GRACE', 'GRASS', 'GREECE', 'GREEN', 'GROUND', 'HAM', 'HAND', 'HAWK', 'HEAD', 'HEART',
  'HELICOPTER', 'HIMALAYAS', 'HOLE', 'HOLLYWOOD', 'HONEY', 'HOOD', 'HOOK', 'HORN', 'HORSE', 'HORSESHOE',
  'HOSPITAL', 'HOTEL', 'ICE', 'ICE CREAM', 'INDIA', 'IRON', 'IVORY', 'JACK', 'JAM', 'JET',
  'JUPITER', 'KANGAROO', 'KETCHUP', 'KEY', 'KID', 'KING', 'KIWI', 'KNIFE', 'KNIGHT', 'LAB',
  'LAP', 'LASER', 'LAWYER', 'LEAD', 'LEMON', 'LEPRECHAUN', 'LIFE', 'LIGHT', 'LIMOUSINE', 'LINE',
  'LINK', 'LION', 'LITTER', 'LOCH NESS', 'LOCK', 'LOG', 'LONDON', 'LUCK', 'MAIL', 'MAMMOTH',
  'MAPLE', 'MARBLE', 'MARCH', 'MASS', 'MATCH', 'MERCURY', 'MEXICO', 'MICROSCOPE', 'MILLIONAIRE', 'MINE',
  'MINT', 'MISSILE', 'MODEL', 'MOLE', 'MOON', 'MOSCOW', 'MOUNT', 'MOUSE', 'MOUTH', 'MUG',
  'NAIL', 'NEEDLE', 'NET', 'NEW YORK', 'NIGHT', 'NINJA', 'NOTE', 'NOVEL', 'NURSE', 'NUT',
  'OCTOPUS', 'OIL', 'OLIVE', 'OLYMPUS', 'OPERA', 'ORANGE', 'ORGAN', 'PALM', 'PAN', 'PANTS',
  'PAPER', 'PARACHUTE', 'PARK', 'PART', 'PASS', 'PASTE', 'PENGUIN', 'PHOENIX', 'PIANO', 'PIE',
  'PILOT', 'PIN', 'PIPE', 'PIRATE', 'PISTOL', 'PIT', 'PITCH', 'PLANE', 'PLASTIC', 'PLATE',
  'PLATYPUS', 'PLAY', 'PLOT', 'POINT', 'POISON', 'POLE', 'POLICE', 'POOL', 'PORT', 'POST',
  'POUND', 'PRESS', 'PRINCESS', 'PUMPKIN', 'PUPIL', 'PYRAMID', 'QUEEN', 'RABBIT', 'RACKET', 'RAY',
  'REVOLUTION', 'RING', 'ROBIN', 'ROBOT', 'ROCK', 'ROME', 'ROOT', 'ROSE', 'ROULETTE', 'ROUND',
  'ROW', 'RULER', 'SATELLITE', 'SATURN', 'SCALE', 'SCHOOL', 'SCIENTIST', 'SCORPION', 'SCREEN', 'SCUBA DIVER',
  'SEAL', 'SERVER', 'SHADOW', 'SHAKESPEARE', 'SHARK', 'SHIP', 'SHOE', 'SHOP', 'SHOT', 'SINK',
  'SKYSCRAPER', 'SLIP', 'SLUG', 'SMUGGLER', 'SNOW', 'SNOWMAN', 'SOCK', 'SOLDIER', 'SOUL', 'SOUND',
  'SPACE', 'SPELL', 'SPIDER', 'SPIKE', 'SPINE', 'SPOT', 'SPRING', 'SPY', 'SQUARE', 'STADIUM',
  'STAFF', 'STAR', 'STATE', 'STICK', 'STOCK', 'STRAW', 'STREAM', 'STRIKE', 'STRING', 'SUB',
  'SUIT', 'SUPERHERO', 'SWING', 'SWITCH', 'TABLE', 'TABLET', 'TAG', 'TAIL', 'TAP', 'TEACHER',
  'TELESCOPE', 'TEMPLE', 'THEATER', 'THIEF', 'THUMB', 'TICK', 'TIE', 'TIME', 'TOKYO', 'TOOTH',
  'TORCH', 'TOWER', 'TRACK', 'TRAIN', 'TRIANGLE', 'TRIP', 'TRUNK', 'TUBE', 'TURKEY', 'UNDERTAKER',
  'UNICORN', 'VACUUM', 'VAN', 'VET', 'WAKE', 'WALL', 'WAR', 'WASHER', 'WASHINGTON', 'WATCH',
  'WATER', 'WAVE', 'WEB', 'WELL', 'WHALE', 'WHIP', 'WIND', 'WITCH', 'WORM', 'YARD'
];

// Session match history & running totals
let matchHistory = [];
let redWinsTotal = 0;
let blueWinsTotal = 0;

// Hold disconnected player seats temporarily so phone screen-locks don't drop players or change their teams
const disconnectTimers = {};

let gameState = {
  players: {},
  words: [],
  revealed: [],
  redTeam: [],
  blueTeam: [],
  redSpymaster: null,
  blueSpymaster: null,
  currentTeam: 'red',
  currentClue: null,
  guessesRemaining: 0,
  redScore: 0,
  blueScore: 0,
  redTotal: 9,
  blueTotal: 8,
  gameStarted: false,
  gameOver: false,
  winner: null,
  winReason: null,
  pendingGuesses: {},
  timeRemaining: SPYMASTER_TIME,
  turnPhase: 'spymaster'
};

app.get('/api/history', (req, res) => {
  res.json({
    matchHistory,
    redWinsTotal,
    blueWinsTotal
  });
});

function stopTurnTimer() {
  if (turnTimerInterval) {
    clearInterval(turnTimerInterval);
    turnTimerInterval = null;
  }
}

function startTurnTimer(phase) {
  stopTurnTimer();
  if (!gameState.gameStarted || gameState.gameOver) return;

  gameState.turnPhase = phase;
  gameState.timeRemaining = phase === 'spymaster' ? SPYMASTER_TIME : OPERATIVE_TIME;

  io.emit('timerTick', {
    timeRemaining: gameState.timeRemaining,
    turnPhase: gameState.turnPhase,
    currentTeam: gameState.currentTeam
  });

  turnTimerInterval = setInterval(() => {
    if (!gameState.gameStarted || gameState.gameOver) {
      stopTurnTimer();
      return;
    }

    gameState.timeRemaining--;

    if (gameState.timeRemaining <= 0) {
      stopTurnTimer();
      const timedOutTeam = gameState.currentTeam;
      gameState.currentTeam = gameState.currentTeam === 'red' ? 'blue' : 'red';
      gameState.guessesRemaining = 0;
      gameState.currentClue = null;
      gameState.pendingGuesses = {};

      io.emit('turnTimeout', {
        timedOutTeam,
        nextTeam: gameState.currentTeam
      });

      startTurnTimer('spymaster');

      Object.keys(gameState.players).forEach(playerId => {
        io.to(playerId).emit('gameState', getPublicGameState(playerId));
      });
    } else {
      io.emit('timerTick', {
        timeRemaining: gameState.timeRemaining,
        turnPhase: gameState.turnPhase,
        currentTeam: gameState.currentTeam
      });
    }
  }, 1000);
}

function shuffle(array) {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

function recordMatchResult(winner, reason) {
  if (winner === 'red') redWinsTotal++;
  if (winner === 'blue') blueWinsTotal++;

  const winningSpyId = winner === 'red' ? gameState.redSpymaster : gameState.blueSpymaster;
  const winningSpyName = winningSpyId && gameState.players[winningSpyId]
    ? gameState.players[winningSpyId].name
    : 'None';

  matchHistory.push({
    round: matchHistory.length + 1,
    winner,
    reason,
    spymaster: winningSpyName
  });
}

function clearAllLobbyReadyFlags() {
  Object.values(gameState.players).forEach(p => {
    p.readyToPlay = false;
  });
}

function resetToLobby() {
  stopTurnTimer();
  gameState.words = [];
  gameState.revealed = [];
  gameState.currentTeam = 'red';
  gameState.currentClue = null;
  gameState.guessesRemaining = 0;
  gameState.redScore = 0;
  gameState.blueScore = 0;
  gameState.gameStarted = false;
  gameState.gameOver = false;
  gameState.winner = null;
  gameState.winReason = null;
  gameState.pendingGuesses = {};
  gameState.timeRemaining = SPYMASTER_TIME;
  gameState.turnPhase = 'spymaster';

  gameState.redSpymaster = null;
  gameState.blueSpymaster = null;
  Object.values(gameState.players).forEach(p => {
    p.spymaster = false;
    p.readyNewGame = false;
    p.readyToPlay = false;
  });
}

function initializeGame() {
  const selectedWords = shuffle(WORD_BANK).slice(0, 25);
  const wordTypes = shuffle([
    ...Array(9).fill('red'),
    ...Array(8).fill('blue'),
    ...Array(7).fill('neutral'),
    'assassin'
  ]);

  gameState.words = selectedWords.map((word, index) => ({
    word,
    type: wordTypes[index],
    revealed: false
  }));

  gameState.revealed = Array(25).fill(false);
  gameState.currentTeam = 'red';
  gameState.currentClue = null;
  gameState.guessesRemaining = 0;
  gameState.redScore = 0;
  gameState.blueScore = 0;
  gameState.redTotal = 9;
  gameState.blueTotal = 8;
  gameState.gameStarted = true;
  gameState.gameOver = false;
  gameState.winner = null;
  gameState.winReason = null;
  gameState.pendingGuesses = {};

  startTurnTimer('spymaster');
}

function getPublicGameState(socketId) {
  const player = gameState.players[socketId];
  const isSpymaster = player && player.spymaster;

  const pendingConfirmations = {};
  Object.keys(gameState.pendingGuesses).forEach(k => {
    const ids = gameState.pendingGuesses[k] || [];
    pendingConfirmations[k] = ids.map(id => (gameState.players[id] ? gameState.players[id].name : 'Unknown'));
  });

  return {
    players: Object.values(gameState.players),
    words: gameState.words.map((w, idx) => ({
      word: w.word,
      type: (isSpymaster || w.revealed) ? w.type : 'hidden',
      revealed: w.revealed,
      pendingConfirmations: pendingConfirmations[idx] || []
    })),
    redTeam: gameState.redTeam,
    blueTeam: gameState.blueTeam,
    redSpymaster: gameState.redSpymaster,
    blueSpymaster: gameState.blueSpymaster,
    currentTeam: gameState.currentTeam,
    currentClue: gameState.currentClue,
    guessesRemaining: gameState.guessesRemaining,
    redScore: gameState.redScore,
    blueScore: gameState.blueScore,
    redTotal: gameState.redTotal,
    blueTotal: gameState.blueTotal,
    gameStarted: gameState.gameStarted,
    gameOver: gameState.gameOver,
    winner: gameState.winner,
    winReason: gameState.winReason,
    timeRemaining: gameState.timeRemaining,
    turnPhase: gameState.turnPhase,
    matchHistory,
    redWinsTotal,
    blueWinsTotal
  };
}

function autoAssignTeamForNewPlayer() {
  const redCount = gameState.redTeam.length;
  const blueCount = gameState.blueTeam.length;
  return redCount <= blueCount ? 'red' : 'blue';
}

function addToTeamArray(socketId, team) {
  if (team === 'red') {
    if (!gameState.redTeam.includes(socketId)) gameState.redTeam.push(socketId);
  } else if (team === 'blue') {
    if (!gameState.blueTeam.includes(socketId)) gameState.blueTeam.push(socketId);
  }
}

function removeFromTeamArray(socketId, team) {
  if (team === 'red') {
    gameState.redTeam = gameState.redTeam.filter(id => id !== socketId);
  } else if (team === 'blue') {
    gameState.blueTeam = gameState.blueTeam.filter(id => id !== socketId);
  }
}

function removePendingForPlayer(socketId) {
  Object.keys(gameState.pendingGuesses).forEach(k => {
    gameState.pendingGuesses[k] = (gameState.pendingGuesses[k] || []).filter(id => id !== socketId);
  });
}

function broadcastStateToAll() {
  io.emit('playerUpdate', Object.values(gameState.players));
  Object.keys(gameState.players).forEach(playerId => {
    io.to(playerId).emit('gameState', getPublicGameState(playerId));
  });
}

function switchTurnToOtherTeam(reason) {
  gameState.currentTeam = gameState.currentTeam === 'red' ? 'blue' : 'red';
  gameState.guessesRemaining = 0;
  gameState.currentClue = null;
  gameState.pendingGuesses = {};
  startTurnTimer('spymaster');

  io.emit('turnChange', {
    nextTeam: gameState.currentTeam,
    reason
  });
}

function resolveGuess(wordIndex) {
  const word = gameState.words[wordIndex];
  if (!word || word.revealed) return;

  word.revealed = true;
  gameState.revealed[wordIndex] = true;

  if (word.type === 'red') {
    gameState.redScore++;
  } else if (word.type === 'blue') {
    gameState.blueScore++;
  } else if (word.type === 'assassin') {
    gameState.gameOver = true;
    gameState.winner = gameState.currentTeam === 'red' ? 'blue' : 'red';
    gameState.winReason = 'assassin';
    stopTurnTimer();
    recordMatchResult(gameState.winner, gameState.winReason);
  }

  if (!gameState.gameOver) {
    if (gameState.redScore === gameState.redTotal) {
      gameState.gameOver = true;
      gameState.winner = 'red';
      gameState.winReason = 'foundAll';
      stopTurnTimer();
      recordMatchResult(gameState.winner, gameState.winReason);
    } else if (gameState.blueScore === gameState.blueTotal) {
      gameState.gameOver = true;
      gameState.winner = 'blue';
      gameState.winReason = 'foundAll';
      stopTurnTimer();
      recordMatchResult(gameState.winner, gameState.winReason);
    }
  }

  if (!gameState.gameOver) {
    if (word.type !== gameState.currentTeam) {
      switchTurnToOtherTeam('wrongGuess');
    } else {
      gameState.guessesRemaining--;
      delete gameState.pendingGuesses[wordIndex];

      if (gameState.guessesRemaining <= 0) {
        switchTurnToOtherTeam('outOfGuesses');
      }
    }
  } else {
    gameState.pendingGuesses = {};
  }
}

function tryStartGameIfAllReady() {
  const allPlayers = Object.values(gameState.players);
  if (allPlayers.length === 0) return false;

  const canStart =
    gameState.redTeam.length > 0 &&
    gameState.blueTeam.length > 0 &&
    Boolean(gameState.redSpymaster) &&
    Boolean(gameState.blueSpymaster) &&
    allPlayers.every(p => p.readyToPlay);

  if (canStart) {
    allPlayers.forEach(p => {
      p.readyNewGame = false;
      p.readyToPlay = false;
    });
    initializeGame();
    broadcastStateToAll();
    io.emit('turnChange', {
      nextTeam: gameState.currentTeam,
      reason: 'gameStart'
    });
    return true;
  }
  return false;
}

function purgeDisconnectedPlayer(oldSocketId) {
  const player = gameState.players[oldSocketId];
  if (!player) return;

  removeFromTeamArray(oldSocketId, player.team);
  removePendingForPlayer(oldSocketId);

  if (gameState.redSpymaster === oldSocketId) {
    gameState.redSpymaster = null;
  }
  if (gameState.blueSpymaster === oldSocketId) {
    gameState.blueSpymaster = null;
  }

  delete gameState.players[oldSocketId];
  delete disconnectTimers[oldSocketId];

  if (!gameState.gameStarted) {
    clearAllLobbyReadyFlags();
  }
  broadcastStateToAll();
}

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Player joins game (or seamlessly reclaims their seat after a mobile screen-lock reconnect)
  socket.on('join', (payload) => {
    const rawName = typeof payload === 'string' ? payload : (payload && payload.name) || 'Player';
    const playerName = rawName.trim() || 'Player';
    const preferredTeam = typeof payload === 'object' && payload ? payload.team : null;
    const isNextRound = typeof payload === 'object' && payload ? Boolean(payload.nextRound) : false;

    // Look for an existing player entry with the same name (e.g., phone waking up from sleep)
    let existingEntry = null;
    let existingId = null;
    Object.keys(gameState.players).forEach(id => {
      if (gameState.players[id] && gameState.players[id].name.toLowerCase() === playerName.toLowerCase()) {
        existingEntry = gameState.players[id];
        existingId = id;
      }
    });

    if (existingEntry && existingId) {
      // Cancel any pending disconnect removal timer
      if (disconnectTimers[existingId]) {
        clearTimeout(disconnectTimers[existingId]);
        delete disconnectTimers[existingId];
      }

      if (existingId !== socket.id) {
        // Migrate socket ID while preserving team, spymaster role, and votes
        const preservedTeam = existingEntry.team;
        const preservedSpymaster = !isNextRound && existingEntry.spymaster;

        removeFromTeamArray(existingId, preservedTeam);
        addToTeamArray(socket.id, preservedTeam);

        if (gameState.redSpymaster === existingId) {
          gameState.redSpymaster = preservedSpymaster ? socket.id : null;
        }
        if (gameState.blueSpymaster === existingId) {
          gameState.blueSpymaster = preservedSpymaster ? socket.id : null;
        }

        // Migrate any pending votes to new socket ID
        Object.keys(gameState.pendingGuesses).forEach(k => {
          gameState.pendingGuesses[k] = (gameState.pendingGuesses[k] || []).map(id =>
            id === existingId ? socket.id : id
          );
        });

        delete gameState.players[existingId];

        gameState.players[socket.id] = {
          id: socket.id,
          name: existingEntry.name,
          team: preservedTeam,
          spymaster: preservedSpymaster,
          readyNewGame: existingEntry.readyNewGame || false,
          readyToPlay: isNextRound ? false : (existingEntry.readyToPlay || false),
          disconnected: false
        };
      } else {
        existingEntry.disconnected = false;
      }
    } else {
      // Brand new player joining
      const team = (preferredTeam === 'red' || preferredTeam === 'blue')
        ? preferredTeam
        : autoAssignTeamForNewPlayer();

      addToTeamArray(socket.id, team);

      gameState.players[socket.id] = {
        id: socket.id,
        name: playerName,
        team: team,
        spymaster: false,
        readyNewGame: false,
        readyToPlay: false,
        disconnected: false
      };

      // If a new player joins during lobby setup, reset ready flags so everyone confirms together
      if (!gameState.gameStarted) {
        clearAllLobbyReadyFlags();
      }
    }

    broadcastStateToAll();
  });

  // Rejoin handler used while on victory.html
  socket.on('rejoin', (payload) => {
    const { name, team } = payload || {};
    const playerName = (name || 'Player').trim();
    let assignedTeam = team;
    if (!assignedTeam || (assignedTeam !== 'red' && assignedTeam !== 'blue')) {
      assignedTeam = autoAssignTeamForNewPlayer();
    }

    Object.keys(gameState.players).forEach(existingId => {
      const p = gameState.players[existingId];
      if (p && p.name.toLowerCase() === playerName.toLowerCase() && existingId !== socket.id) {
        if (disconnectTimers[existingId]) {
          clearTimeout(disconnectTimers[existingId]);
          delete disconnectTimers[existingId];
        }
        removeFromTeamArray(existingId, p.team);
        removePendingForPlayer(existingId);
        if (gameState.redSpymaster === existingId) gameState.redSpymaster = null;
        if (gameState.blueSpymaster === existingId) gameState.blueSpymaster = null;
        delete gameState.players[existingId];
      }
    });

    addToTeamArray(socket.id, assignedTeam);

    gameState.players[socket.id] = {
      id: socket.id,
      name: playerName,
      team: assignedTeam,
      spymaster: false,
      readyNewGame: false,
      readyToPlay: false,
      disconnected: false
    };

    io.emit('playerUpdate', Object.values(gameState.players));
    socket.emit('gameState', getPublicGameState(socket.id));
  });

  // Switch teams ONLY before the game has started
  socket.on('joinTeam', (team) => {
    if (gameState.gameStarted && !gameState.gameOver) return; // Lock team changes mid-game
    const player = gameState.players[socket.id];
    if (!player || (team !== 'red' && team !== 'blue')) return;
    if (player.team === team) return;

    if (player.team) {
      removeFromTeamArray(socket.id, player.team);
      removePendingForPlayer(socket.id);
      if (gameState.redSpymaster === socket.id) {
        gameState.redSpymaster = null;
        player.spymaster = false;
      }
      if (gameState.blueSpymaster === socket.id) {
        gameState.blueSpymaster = null;
        player.spymaster = false;
      }
    }

    player.team = team;
    addToTeamArray(socket.id, team);

    // Changing teams resets lobby ready confirmations so nobody starts unexpectedly
    clearAllLobbyReadyFlags();
    broadcastStateToAll();
  });

  // Toggle Spymaster role ONLY before the game has started
  socket.on('becomeSpymaster', () => {
    if (gameState.gameStarted && !gameState.gameOver) return; // Lock Spymaster changes mid-game
    const player = gameState.players[socket.id];
    if (!player || !player.team) return;

    if (player.spymaster) {
      player.spymaster = false;
      if (player.team === 'red' && gameState.redSpymaster === socket.id) {
        gameState.redSpymaster = null;
      } else if (player.team === 'blue' && gameState.blueSpymaster === socket.id) {
        gameState.blueSpymaster = null;
      }
    } else {
      if (player.team === 'red' && !gameState.redSpymaster) {
        gameState.redSpymaster = socket.id;
        player.spymaster = true;
        removePendingForPlayer(socket.id);
      } else if (player.team === 'blue' && !gameState.blueSpymaster) {
        gameState.blueSpymaster = socket.id;
        player.spymaster = true;
        removePendingForPlayer(socket.id);
      }
    }

    clearAllLobbyReadyFlags();
    broadcastStateToAll();
  });

  // Player clicks READY TO PLAY in the lobby
  socket.on('playerReadyToPlay', () => {
    if (gameState.gameStarted && !gameState.gameOver) return;
    const player = gameState.players[socket.id];
    if (!player) return;

    // Require both Spymasters before players can lock in Ready
    if (!gameState.redSpymaster || !gameState.blueSpymaster) return;

    player.readyToPlay = !player.readyToPlay; // Allow toggling ready on/off before everyone is ready
    if (!tryStartGameIfAllReady()) {
      broadcastStateToAll();
    }
  });

  // Keep backward compatibility if anything emits startGame
  socket.on('startGame', () => {
    if (gameState.gameStarted && !gameState.gameOver) return;
    const player = gameState.players[socket.id];
    if (!player || !gameState.redSpymaster || !gameState.blueSpymaster) return;

    player.readyToPlay = true;
    if (!tryStartGameIfAllReady()) {
      broadcastStateToAll();
    }
  });

  socket.on('giveClue', ({ word, number }) => {
    const player = gameState.players[socket.id];
    if (!player || !player.spymaster || player.team !== gameState.currentTeam) return;
    if (!gameState.gameStarted || gameState.gameOver) return;

    gameState.currentClue = { word: word.toUpperCase(), number: parseInt(number) };
    gameState.guessesRemaining = parseInt(number) + 1;
    gameState.pendingGuesses = {};

    startTurnTimer('operative');
    broadcastStateToAll();
  });

  socket.on('proposeGuess', (wordIndex) => {
    const player = gameState.players[socket.id];
    if (!player || player.spymaster || player.team !== gameState.currentTeam) return;
    if (!gameState.gameStarted || gameState.gameOver || !gameState.currentClue) return;
    if (!gameState.words[wordIndex] || gameState.words[wordIndex].revealed) return;

    const teamMemberIds = player.team === 'red' ? gameState.redTeam : gameState.blueTeam;
    const teamSize = teamMemberIds.length;
    const nonSpymasterIds = teamMemberIds.filter(id => {
      const p = gameState.players[id];
      return p && !p.spymaster;
    });

    if (teamSize <= 2) {
      resolveGuess(wordIndex);
      broadcastStateToAll();
      return;
    }

    if (!gameState.pendingGuesses[wordIndex]) {
      gameState.pendingGuesses[wordIndex] = [];
    }

    const idx = gameState.pendingGuesses[wordIndex].indexOf(socket.id);
    if (idx !== -1) {
      gameState.pendingGuesses[wordIndex].splice(idx, 1);
    } else {
      let playerCurrentVotes = 0;
      Object.keys(gameState.pendingGuesses).forEach(k => {
        const wIdx = parseInt(k);
        if (gameState.words[wIdx] && !gameState.words[wIdx].revealed) {
          if ((gameState.pendingGuesses[k] || []).includes(socket.id)) {
            playerCurrentVotes++;
          }
        }
      });

      if (playerCurrentVotes >= gameState.guessesRemaining) {
        return;
      }

      gameState.pendingGuesses[wordIndex].push(socket.id);
    }

    const confirmedIds = gameState.pendingGuesses[wordIndex] || [];
    const allConfirmed = nonSpymasterIds.length > 0 && nonSpymasterIds.every(id => confirmedIds.includes(id));

    if (allConfirmed) {
      resolveGuess(wordIndex);
    }

    broadcastStateToAll();
  });

  socket.on('guess', (wordIndex) => {
    const player = gameState.players[socket.id];
    if (!player || player.spymaster || player.team !== gameState.currentTeam) return;
    if (!gameState.gameStarted || gameState.gameOver || !gameState.currentClue) return;
    if (!gameState.words[wordIndex] || gameState.words[wordIndex].revealed) return;

    resolveGuess(wordIndex);
    broadcastStateToAll();
  });

  socket.on('endTurn', () => {
    const player = gameState.players[socket.id];
    if (!player || player.spymaster || player.team !== gameState.currentTeam) return;
    if (!gameState.gameStarted || gameState.gameOver) return;

    switchTurnToOtherTeam('endTurn');
    broadcastStateToAll();
  });

  socket.on('teamMessage', (text) => {
    const player = gameState.players[socket.id];
    if (!player || !player.team || player.spymaster) return;
    if (!text || typeof text !== 'string') return;
    const trimmed = text.trim();
    if (!trimmed) return;

    const msg = {
      from: player.name,
      team: player.team,
      text: trimmed.slice(0, 500),
      time: Date.now()
    };

    const recipients = player.team === 'red' ? gameState.redTeam : gameState.blueTeam;
    recipients.forEach(id => {
      io.to(id).emit('teamMessage', msg);
    });
  });

  socket.on('playerReadyNewGame', (payload) => {
    let player = gameState.players[socket.id];

    if (!player && payload && payload.name) {
      const assignedTeam = (payload.team === 'red' || payload.team === 'blue')
        ? payload.team
        : autoAssignTeamForNewPlayer();

      Object.keys(gameState.players).forEach(existingId => {
        const p = gameState.players[existingId];
        if (p && p.name.toLowerCase() === payload.name.trim().toLowerCase() && existingId !== socket.id) {
          if (disconnectTimers[existingId]) {
            clearTimeout(disconnectTimers[existingId]);
            delete disconnectTimers[existingId];
          }
          removeFromTeamArray(existingId, p.team);
          removePendingForPlayer(existingId);
          if (gameState.redSpymaster === existingId) gameState.redSpymaster = null;
          if (gameState.blueSpymaster === existingId) gameState.blueSpymaster = null;
          delete gameState.players[existingId];
        }
      });

      addToTeamArray(socket.id, assignedTeam);
      player = {
        id: socket.id,
        name: payload.name.trim(),
        team: assignedTeam,
        spymaster: false,
        readyNewGame: false,
        readyToPlay: false,
        disconnected: false
      };
      gameState.players[socket.id] = player;
    }

    if (!player) return;

    player.readyNewGame = true;
    io.emit('playerUpdate', Object.values(gameState.players));

    const allIds = Object.keys(gameState.players);
    if (allIds.length > 0 && allIds.every(id => gameState.players[id].readyNewGame)) {
      resetToLobby();
      io.emit('returnToLobby');
      broadcastStateToAll();
    }
  });

  // Lightweight heartbeat ping from mobile browsers to keep connection active
  socket.on('heartbeat', () => {
    const player = gameState.players[socket.id];
    if (player && player.disconnected) {
      player.disconnected = false;
      broadcastStateToAll();
    }
  });

  // Graceful disconnect: hold player's team & Spymaster seat during active game so phone screen locks don't drop them
  socket.on('disconnect', () => {
    const player = gameState.players[socket.id];
    if (player) {
      player.disconnected = true;
      io.emit('playerUpdate', Object.values(gameState.players));

      // Give mobile browsers 3 minutes to wake up and reclaim their seat before purging
      disconnectTimers[socket.id] = setTimeout(() => {
        purgeDisconnectedPlayer(socket.id);
      }, DISCONNECT_GRACE_MS);
    }
    console.log('User disconnected (grace period active):', socket.id);
  });
});

http.listen(PORT, () => {
  console.log(`Codenames server running on port ${PORT}`);
});
