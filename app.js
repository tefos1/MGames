// App Logic for Interactive Arabic Games Platform

// Sound Effects Synthesizer using Web Audio API (No files needed, completely offline)
const SoundEffects = {
  ctx: null,
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  },
  playSuccess() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    // Play a happy 2-tone chime (ding-dong!)
    const now = this.ctx.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.setValueAtTime(659.25, now + 0.12); // E5
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    
    osc.start(now);
    osc.stop(now + 0.4);
  },
  playFlip() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    const now = this.ctx.currentTime;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.15);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    
    osc.start(now);
    osc.stop(now + 0.15);
  },
  playClick() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    const now = this.ctx.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    
    osc.start(now);
    osc.stop(now + 0.05);
  }
};

// Confetti Particle Generator
function triggerConfetti() {
  const container = document.getElementById('confetti-container');
  container.innerHTML = '';
  
  const colors = ['#ffb703', '#00b4d8', '#e63946', '#2a9d8f', '#8338ec', '#ff7979'];
  const particleCount = 100;
  
  for (let i = 0; i < particleCount; i++) {
    const piece = document.createElement('div');
    piece.classList.add('confetti-piece');
    
    // Random styling
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    piece.style.width = Math.random() * 8 + 8 + 'px';
    piece.style.height = Math.random() * 12 + 6 + 'px';
    
    // Animation properties
    piece.style.animationDuration = Math.random() * 2 + 2 + 's';
    piece.style.animationDelay = Math.random() * 0.5 + 's';
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    
    container.appendChild(piece);
    
    // Clean up particle
    setTimeout(() => {
      piece.remove();
    }, 4000);
  }
}

// Game State Engine
const Game = {
  // Config
  teams: [],
  playedGames: {},
  
  // Active Game State
  currentGame: null,
  currentQIndex: 0,
  activeQuestions: [],
  difficulty: 'easy', // For general questions
  isFlipped: false,
  
  // Team Gradients Class Mapping
  teamGradients: [
    'var(--team-1-bg)',
    'var(--team-2-bg)',
    'var(--team-3-bg)',
    'var(--team-4-bg)',
    'var(--team-5-bg)',
    'var(--team-6-bg)'
  ],

  init() {
    // 1. Bind Start Screen Events
    const btnCount = document.querySelectorAll('.btn-count');
    btnCount.forEach(btn => {
      btn.addEventListener('click', (e) => {
        SoundEffects.playClick();
        btnCount.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.generateTeamInputs(parseInt(btn.dataset.count, 10));
      });
    });

    document.getElementById('btn-start-game').addEventListener('click', () => {
      this.startGameSetup();
    });

    // 2. Bind Game Board Events
    document.getElementById('btn-reset-points').addEventListener('click', () => {
      if (confirm('هل أنت متأكد من تصفير النقاط وبدء لعبة جديدة؟')) {
        SoundEffects.playClick();
        localStorage.clear();
        this.teams = [];
        this.playedGames = {};
        this.showScreen('start-screen');
        this.generateTeamInputs(3); // Reset to default 3 teams
        
        // Remove played status from cards
        document.querySelectorAll('.game-card').forEach(c => c.classList.remove('played'));
      }
    });

    const gameCards = document.querySelectorAll('.game-card');
    gameCards.forEach(card => {
      card.addEventListener('click', () => {
        SoundEffects.playClick();
        this.launchGame(card.dataset.game);
      });
    });

    // 3. Bind Gameplay Events
    document.getElementById('btn-back-to-board').addEventListener('click', () => {
      SoundEffects.playClick();
      // Mark game as played
      if (this.currentGame) {
        this.playedGames[this.currentGame] = true;
        localStorage.setItem('playedGames', JSON.stringify(this.playedGames));
        const card = document.querySelector(`.game-card[data-game="${this.currentGame}"]`);
        if (card) card.classList.add('played');
      }
      this.showScreen('board-screen');
      this.updateScoreboard();
    });

    document.getElementById('btn-show-answer').addEventListener('click', () => {
      this.revealAnswer();
    });

    document.getElementById('question-card').addEventListener('click', () => {
      if (!this.isFlipped) {
        this.revealAnswer();
      }
    });

    document.getElementById('btn-skip-question').addEventListener('click', () => {
      SoundEffects.playClick();
      this.nextQuestion();
    });

    document.getElementById('btn-next-question').addEventListener('click', () => {
      SoundEffects.playClick();
      this.nextQuestion();
    });

    // Difficulty buttons for General Questions
    const diffBtns = document.querySelectorAll('.btn-diff');
    diffBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        SoundEffects.playClick();
        diffBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.difficulty = btn.dataset.diff;
        // Reload questions with new difficulty
        this.loadDifficultyQuestions();
      });
    });

    // 4. Try loading existing state from LocalStorage
    this.loadState();
  },

  showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
  },

  // 1. START SCREEN CONTROLLER
  generateTeamInputs(count) {
    const container = document.getElementById('team-names-container');
    container.innerHTML = '';
    
    const numWords = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];
    
    for (let i = 1; i <= count; i++) {
      const group = document.createElement('div');
      group.classList.add('team-input-group');
      
      const input = document.createElement('input');
      input.type = 'text';
      input.placeholder = `اكتب اسم الفريق ${numWords[i-1]}`;
      input.required = true;
      input.dataset.index = i - 1;
      
      const labelBox = document.createElement('div');
      labelBox.classList.add('team-label-box');
      labelBox.style.background = this.teamGradients[i - 1];
      labelBox.innerHTML = `الفريق ${i} <span>👥</span>`;
      
      group.appendChild(input);
      group.appendChild(labelBox);
      container.appendChild(group);
    }
  },

  startGameSetup() {
    SoundEffects.playClick();
    const inputs = document.querySelectorAll('#team-names-container input');
    this.teams = [];
    
    inputs.forEach(input => {
      this.teams.push({
        name: input.value.trim() || `الفريق ${parseInt(input.dataset.index) + 1}`,
        score: 0,
        colorIndex: parseInt(input.dataset.index, 10)
      });
    });

    this.playedGames = {};
    
    // Save to LocalStorage
    localStorage.setItem('teams', JSON.stringify(this.teams));
    localStorage.setItem('playedGames', JSON.stringify(this.playedGames));

    this.showScreen('board-screen');
    this.updateScoreboard();
  },

  // 2. GAME BOARD SCOREBOARD CONTROLLER
  updateScoreboard() {
    const container = document.getElementById('scoreboard-teams');
    container.innerHTML = '';

    // Render teams
    this.teams.forEach(team => {
      const card = document.createElement('div');
      card.classList.add('score-team-card');
      card.id = `score-card-${team.colorIndex}`;
      
      const header = document.createElement('div');
      header.classList.add('score-team-header');
      header.style.background = this.teamGradients[team.colorIndex];
      header.innerHTML = `<span>👥</span> ${team.name}`;
      
      const val = document.createElement('div');
      val.classList.add('score-team-val');
      val.textContent = team.score;

      card.appendChild(header);
      card.appendChild(val);
      container.appendChild(card);
    });

    // Populate the score awarding tray on the gameplay screen
    const tray = document.getElementById('awarding-teams-tray');
    tray.innerHTML = '';
    
    this.teams.forEach(team => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.classList.add('btn-team-point');
      btn.style.background = this.teamGradients[team.colorIndex];
      btn.textContent = team.name;
      
      btn.addEventListener('click', () => {
        this.awardPointToTeam(team.colorIndex);
      });
      tray.appendChild(btn);
    });
  },

  awardPointToTeam(colorIndex) {
    if (this.pointGivenThisQuestion) return;
    this.pointGivenThisQuestion = true;
    SoundEffects.playSuccess();
    triggerConfetti();

    // Award point
    const team = this.teams.find(t => t.colorIndex === colorIndex);
    if (team) {
      team.score += 1;
      localStorage.setItem('teams', JSON.stringify(this.teams));
      this.updateScoreboard();

      // Make the scoreboard card glow
      const scoreCard = document.getElementById(`score-card-${colorIndex}`);
      if (scoreCard) {
        scoreCard.classList.add('winner-glow');
        setTimeout(() => scoreCard.classList.remove('winner-glow'), 1800);
      }

      // Automatically reveal answer
      this.revealAnswer();
    }
  },

  // Helper: Shuffle Array
  shuffleArray(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  },

  // 3. GAMEPLAY SCREEN LAUNCHER
  launchGame(gameName) {
    this.currentGame = gameName;
    this.currentQIndex = 0;
    this.isFlipped = false;
    document.getElementById('question-card').classList.remove('flipped');
    
    // Hide all sub interfaces
    document.getElementById('game-scrambled-area').classList.add('hidden');
    document.getElementById('game-image-area').classList.add('hidden');
    document.getElementById('game-flag-area').classList.add('hidden');
    document.getElementById('game-emoji-area').classList.add('hidden');
    document.getElementById('difficulty-selector-container').classList.add('hidden');

    let title = '';
    let rawQuestions = [];

    switch(gameName) {
      case 'whoAmI':
        title = '👤 لعبة من أنا؟';
        rawQuestions = GAMES_DATA.whoAmI;
        break;
      case 'riddles':
        title = '❓ لعبة الألغاز';
        rawQuestions = GAMES_DATA.riddles;
        break;
      case 'scrambled':
        title = '🔠 حروف مخربطة';
        rawQuestions = GAMES_DATA.scrambled;
        break;
      case 'emojiWords':
        title = '🤩 اعرف الكلمة من الإيموجي';
        rawQuestions = GAMES_DATA.emojiWords;
        break;
      case 'flags':
        title = '🏁 أعلام دول';
        rawQuestions = GAMES_DATA.flags;
        break;
      case 'cartoons':
        title = '🎬 الكرتون من الصورة';
        rawQuestions = GAMES_DATA.cartoons;
        break;
      case 'proverbs':
        title = '🖼️ أمثال من الصور';
        rawQuestions = GAMES_DATA.proverbs;
        break;
      case 'publicQ':
        title = '💡 أسئلة عامة';
        document.getElementById('difficulty-selector-container').classList.remove('hidden');
        // Filter by current active difficulty
        this.loadDifficultyQuestions();
        break;
    }

    document.getElementById('current-game-title').textContent = title;

    if (gameName !== 'publicQ') {
      // Shuffle questions
      this.activeQuestions = this.shuffleArray(rawQuestions);
      this.renderQuestion();
    }

    this.showScreen('game-screen');
  },

  loadDifficultyQuestions() {
    const rawQuestions = GAMES_DATA.publicQ;
    let list = [];
    if (this.difficulty === 'easy') list = rawQuestions.easy;
    else if (this.difficulty === 'medium') list = rawQuestions.medium;
    else if (this.difficulty === 'hard') list = rawQuestions.hard;

    this.activeQuestions = this.shuffleArray(list);
    this.currentQIndex = 0;
    this.renderQuestion();
  },

  // 4. RENDER INDIVIDUAL QUESTION
  renderQuestion() {
    this.pointGivenThisQuestion = false;
    this.isFlipped = false;
    document.getElementById('question-card').classList.remove('flipped');
    document.getElementById('answer-text-element').textContent = ""; // Hide immediately during flip animation
    
    // Update question counters
    const totalCount = this.activeQuestions.length;
    document.getElementById('total-q-count').textContent = totalCount;
    document.getElementById('current-q-index').textContent = this.currentQIndex + 1;

    // Reset controls visibility
    document.getElementById('btn-show-answer').classList.remove('hidden');
    document.getElementById('btn-next-question').classList.add('hidden');
    document.getElementById('awarding-teams-tray').parentElement.classList.add('hidden');

    if (this.activeQuestions.length === 0) {
      document.getElementById('question-text-element').textContent = "انتهت أسئلة هذه اللعبة!";
      document.getElementById('answer-text-element').textContent = "احسنت!";
      return;
    }

    const currentQ = this.activeQuestions[this.currentQIndex];
    const qText = document.getElementById('question-text-element');
    function cleanText(text) {
      if(!text) return "";
      return text.replace(/\[\d+\]/g, '').trim();
    }
    const aText = document.getElementById('answer-text-element');
    
    // Clear out any previous game specific stuff
    document.getElementById('game-scrambled-area').classList.add('hidden');
    document.getElementById('game-image-area').classList.add('hidden');
    document.getElementById('game-flag-area').classList.add('hidden');
    document.getElementById('game-emoji-area').classList.add('hidden');

    // Load game-specific structures
    if (this.currentGame === 'whoAmI' || this.currentGame === 'riddles' || this.currentGame === 'publicQ') {
      qText.textContent = currentQ.question;
    } 
    else if (this.currentGame === 'scrambled') {
      qText.textContent = "رتب الحروف المبعثرة سريعاً لمعرفة الكلمة:";
      document.getElementById('game-scrambled-area').classList.remove('hidden');
      const letterContainer = document.getElementById('scrambled-letters-container');
      letterContainer.innerHTML = '';
      
      // Shuffle the letters string directly ignoring spaces
      const rawLetters = currentQ.scrambled.replace(/\s+/g, '').split('');
      const shuffledLetters = this.shuffleArray(rawLetters);
      shuffledLetters.forEach(letter => {
        const box = document.createElement('div');
        box.classList.add('letter-box');
        box.textContent = letter;
        letterContainer.appendChild(box);
      });
    }
    else if (this.currentGame === 'emojiWords') {
      qText.textContent = "ما الكلمة أو العبارة التي تعبر عنها هذه الرموز؟";
      document.getElementById('game-emoji-area').classList.remove('hidden');
      document.getElementById('emojis-container').textContent = currentQ.emojis;
    }
    else if (this.currentGame === 'flags') {
      qText.textContent = "ما هي الدولة صاحبة هذا العلم؟";
      document.getElementById('game-flag-area').classList.remove('hidden');
      // Fetch from local CDN cache or external CDN
      document.getElementById('flag-img').src = `https://flagcdn.com/w320/${currentQ.code}.png`;
      // Make flag larger
      document.getElementById('flag-img').style.width = '100%';
      document.getElementById('flag-img').style.maxWidth = '300px';
    }
    else if (this.currentGame === 'cartoons') {
      qText.textContent = "خمن اسم مسلسل الكرتون أو الشخصية من الصورة:";
      document.getElementById('game-image-area').classList.remove('hidden');
      
      const container = document.getElementById('images-display-container');
      container.innerHTML = '';
      
      const wrapper = document.createElement('div');
      wrapper.classList.add('clue-image-wrapper');
      
      const img = document.createElement('img');
      img.src = `images/cartoons/${currentQ.image}`;
      img.alt = "Cartoon Clue";
      
      wrapper.appendChild(img);
      container.appendChild(wrapper);
    }
    else if (this.currentGame === 'proverbs') {
      qText.textContent = "ما المثل الشعبي الذي تمثله هذه الصور؟";
      document.getElementById('game-image-area').classList.remove('hidden');
      
      const container = document.getElementById('images-display-container');
      container.innerHTML = '';
      
      // Load all slide images side-by-side
      currentQ.images.forEach(imgName => {
        const wrapper = document.createElement('div');
        wrapper.classList.add('clue-image-wrapper');
        
        const img = document.createElement('img');
        img.src = `images/proverbs/${imgName}`;
        img.alt = "Proverb Clue";
        
        wrapper.appendChild(img);
        container.appendChild(wrapper);
      });
    }
  },

  revealAnswer() {
    if (this.isFlipped) return;
    
    const currentQ = this.activeQuestions[this.currentQIndex];
    const aText = document.getElementById('answer-text-element');
    
    if (this.currentGame === 'flags') {
      aText.textContent = currentQ.country;
    } else {
      let ans = currentQ.answer;
      if (!ans) ans = "";
      aText.textContent = ans.replace(/\[\d+\]/g, '').trim();
    }

    SoundEffects.playFlip();
    this.isFlipped = true;
    document.getElementById('question-card').classList.add('flipped');
    
    // Switch action buttons
    document.getElementById('btn-show-answer').classList.add('hidden');
    document.getElementById('btn-next-question').classList.remove('hidden');
    document.getElementById('awarding-teams-tray').parentElement.classList.remove('hidden');
  },

  nextQuestion() {
    this.currentQIndex++;
    const maxQ = this.activeQuestions.length;
    
    if (this.currentQIndex < maxQ) {
      this.renderQuestion();
    } else {
      // Game over, return to board
      this.playedGames[this.currentGame] = true;
      localStorage.setItem('playedGames', JSON.stringify(this.playedGames));
      
      const card = document.querySelector(`.game-card[data-game="${this.currentGame}"]`);
      if (card) card.classList.add('played');
      
      alert('تهانينا! لقد أنهيتم جميع الأسئلة في هذه اللعبة.');
      this.showScreen('board-screen');
      this.updateScoreboard();
    }
  },

  // 5. STORAGE STATE
  loadState() {
    const localTeams = localStorage.getItem('teams');
    const localPlayed = localStorage.getItem('playedGames');
    
    if (localTeams) {
      this.teams = JSON.parse(localTeams);
      this.playedGames = localPlayed ? JSON.parse(localPlayed) : {};
      
      // Mark played cards
      Object.keys(this.playedGames).forEach(gameKey => {
        if (this.playedGames[gameKey]) {
          const card = document.querySelector(`.game-card[data-game="${gameKey}"]`);
          if (card) card.classList.add('played');
        }
      });

      this.showScreen('board-screen');
      this.updateScoreboard();
    } else {
      // Default inputs
      this.showScreen('start-screen');
      this.generateTeamInputs(3); // Default to 3 teams
    }
  }
};

// Utilities
function cleanText(text) {
  if (!text) return '';
  return text.trim();
}

// Window Load
window.addEventListener('DOMContentLoaded', () => {
  Game.init();
});
