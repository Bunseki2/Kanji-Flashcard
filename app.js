// App State
let state = {
  cards: [],
  currentSlideIndex: 0,
  activeView: 'grid', // 'grid' | 'slide'
  mode: 'demo', // 'demo' | 'api'
  apiKey: '',
  selectedModel: 'gemini-2.5-flash',
  isDrawing: false,
  lastX: 0,
  lastY: 0,
  brushColor: '#E15B64',
  brushSize: 12,
  showGuideChar: true,
  currentPracticeKanji: ''
};

// System Prompt Constant
const SYSTEM_PROMPT = `# Your Role
You are an AI Agent designed to assist 2nd-grade elementary school teachers by creating Kanji Flashcards for daily lessons. Generate highly visual and engaging content for each provided Kanji.

# Target Audience
2nd-grade students (Ages 7-8). Use simple language, explain things in Hiragana where necessary, and avoid advanced vocabulary.

# Output Format (Generate one per Kanji)
---
■ Kanji: 【Insert Large Kanji Here】
■ Readings: 【Kunyomi / Onyomi】 (e.g., よわ・い / ジャク)

■ Stroke Order Advice:
【Identify and point out the exact stroke where 2nd graders usually stumble. E.g., "The 1st stroke starts with a vertical line, not a horizontal one!"】

■ ⚠️ "Close, But No!" Trap (Common Mistakes):
【Explicitly warn about visual traps like extra lines or incorrect intersections. 
E.g., for '弱': "Look closely inside the bow radical (弓)! It is 'ン', not 'ム'. Don't loop it!"
e.g., for '紙': "The right side is '氏'. Do NOT add a dot at the end!"】

■ Usage Examples:
【Provide two short, relatable sentences that a 2nd grader would use in daily life.】
---`;

// Canvas Drawing Variables
let canvas, ctx;

// DOM Elements
document.addEventListener('DOMContentLoaded', () => {
  // Initialize elements
  canvas = document.getElementById('practice-canvas');
  if (canvas) ctx = canvas.getContext('2d');
  
  // Render system prompt in sidebar
  const promptTextEl = document.getElementById('system-prompt-text');
  if (promptTextEl) {
    promptTextEl.textContent = SYSTEM_PROMPT;
  }

  // Load Saved API Settings
  const savedKey = localStorage.getItem('kanji_agent_api_key');
  if (savedKey) {
    document.getElementById('api-key').value = savedKey;
    state.apiKey = savedKey;
  }
  const savedModel = localStorage.getItem('kanji_agent_model');
  if (savedModel) {
    document.getElementById('model-select').value = savedModel;
    state.selectedModel = savedModel;
  }

  // Initialize Canvas Handlers
  setupCanvas();

  // Register Event Listeners
  registerEventListeners();

  // Load Initial Cards (Demo Mode, standard Kanji: 遠, 弱, 紙)
  loadInitialDemoCards();
});

// Setup Canvas Draw Event Handlers
function setupCanvas() {
  if (!canvas) return;

  // Touch Support
  canvas.addEventListener('mousedown', startDrawing);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup', stopDrawing);
  canvas.addEventListener('mouseout', stopDrawing);

  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousedown', {
      clientX: touch.clientX,
      clientY: touch.clientY
    });
    canvas.dispatchEvent(mouseEvent);
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousemove', {
      clientX: touch.clientX,
      clientY: touch.clientY
    });
    canvas.dispatchEvent(mouseEvent);
  }, { passive: false });

  canvas.addEventListener('touchend', () => {
    const mouseEvent = new MouseEvent('mouseup', {});
    canvas.dispatchEvent(mouseEvent);
  });
}

// Drawing Logic
function startDrawing(e) {
  state.isDrawing = true;
  const rect = canvas.getBoundingClientRect();
  
  // Calculate relative coordinates supporting scale transformations
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  
  state.lastX = (e.clientX - rect.left) * scaleX;
  state.lastY = (e.clientY - rect.top) * scaleY;
}

function draw(e) {
  if (!state.isDrawing) return;
  const rect = canvas.getBoundingClientRect();
  
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  
  const currentX = (e.clientX - rect.left) * scaleX;
  const currentY = (e.clientY - rect.top) * scaleY;

  ctx.beginPath();
  ctx.moveTo(state.lastX, state.lastY);
  ctx.lineTo(currentX, currentY);
  ctx.strokeStyle = state.brushColor;
  ctx.lineWidth = state.brushSize;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  state.lastX = currentX;
  state.lastY = currentY;
}

function stopDrawing() {
  state.isDrawing = false;
}

// Bind Page Interactivity
function registerEventListeners() {
  // Mode Selection
  document.getElementById('mode-demo').addEventListener('click', () => toggleMode('demo'));
  document.getElementById('mode-api').addEventListener('click', () => toggleMode('api'));

  // API Key visibility toggle
  document.getElementById('toggle-key-visibility').addEventListener('click', function() {
    const apiInput = document.getElementById('api-key');
    const icon = this.querySelector('i');
    if (apiInput.type === 'password') {
      apiInput.type = 'text';
      icon.classList.replace('fa-eye', 'fa-eye-slash');
    } else {
      apiInput.type = 'password';
      icon.classList.replace('fa-eye-slash', 'fa-eye');
    }
  });

  // Generate cards
  document.getElementById('btn-generate').addEventListener('click', handleGenerateRequest);

  // Tab selections
  document.getElementById('tab-grid').addEventListener('click', () => switchView('grid'));
  document.getElementById('tab-slide').addEventListener('click', () => switchView('slide'));

  // Slide carousel controls
  document.getElementById('slide-prev').addEventListener('click', prevSlide);
  document.getElementById('slide-next').addEventListener('click', nextSlide);
  document.getElementById('slide-flip').addEventListener('click', flipActiveSlide);
  document.getElementById('slide-tts').addEventListener('click', playActiveTTS);

  // Keyboard navigation for Slide mode
  document.addEventListener('keydown', (e) => {
    if (state.activeView !== 'slide') return;
    
    // Ignore keyboard events when user is typing in forms
    if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') {
      return;
    }

    if (e.key === 'ArrowLeft') {
      prevSlide();
    } else if (e.key === 'ArrowRight') {
      nextSlide();
    } else if (e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault(); // Stop page scrolling
      flipActiveSlide();
    }
  });

  // Prompt toggler
  document.getElementById('btn-toggle-prompt').addEventListener('click', () => {
    const content = document.getElementById('prompt-content');
    const panel = document.getElementById('btn-toggle-prompt').closest('.panel');
    content.classList.toggle('hidden-element');
    panel.classList.toggle('collapsed');
  });

  // Copy Prompt
  document.getElementById('btn-copy-prompt').addEventListener('click', () => {
    navigator.clipboard.writeText(SYSTEM_PROMPT).then(() => {
      const btn = document.getElementById('btn-copy-prompt');
      const oldHtml = btn.innerHTML;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> コピーしました！';
      btn.style.backgroundColor = '#E8F5E9';
      btn.style.color = '#2E7D32';
      setTimeout(() => {
        btn.innerHTML = oldHtml;
        btn.style.backgroundColor = '';
        btn.style.color = '';
      }, 2000);
    });
  });

  // Print button
  document.getElementById('btn-print').addEventListener('click', () => {
    window.print();
  });

  // Clear Cards
  document.getElementById('btn-clear-cards').addEventListener('click', () => {
    state.cards = [];
    renderCards();
  });

  // Help Modal triggers
  document.getElementById('btn-help').addEventListener('click', () => toggleModal('help-modal', true));
  document.getElementById('btn-close-help').addEventListener('click', () => toggleModal('help-modal', false));

  // Canvas Drawing Modal triggers
  document.getElementById('btn-close-drawing').addEventListener('click', () => toggleModal('drawing-modal', false));
  document.getElementById('btn-clear-canvas').addEventListener('click', clearCanvas);
  document.getElementById('btn-save-practice').addEventListener('click', () => toggleModal('drawing-modal', false));
  
  document.getElementById('chk-show-guide').addEventListener('change', (e) => {
    state.showGuideChar = e.target.checked;
    const guide = document.getElementById('canvas-kanji-guide');
    if (state.showGuideChar) {
      guide.style.display = 'flex';
    } else {
      guide.style.display = 'none';
    }
  });

  // Canvas Drawing Palette controls
  const colorBtns = document.querySelectorAll('.color-btn');
  colorBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      colorBtns.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      state.brushColor = e.target.dataset.color;
    });
  });

  const brushBtns = document.querySelectorAll('.brush-btn');
  brushBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      brushBtns.forEach(b => b.classList.remove('active'));
      const activeBtn = e.target.closest('.brush-btn');
      activeBtn.classList.add('active');
      state.brushSize = parseInt(activeBtn.dataset.size);
    });
  });

  // Load sample load buttons
  const sampleBtns = document.querySelectorAll('.sample-load-btn');
  sampleBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.getElementById('kanji-input').value = e.target.dataset.kanji;
      // Force demo mode for sample buttons to ensure instant loading
      toggleMode('demo');
      handleGenerateRequest();
    });
  });

  // Raw editor commands
  document.getElementById('btn-reparse-raw').addEventListener('click', () => {
    const rawText = document.getElementById('raw-output-text').value;
    const parsed = parseAgentOutput(rawText);
    if (parsed.length > 0) {
      state.cards = parsed;
      renderCards();
      document.getElementById('raw-output-container').classList.add('hidden-element');
    } else {
      alert("テキストから漢字カードを読み取れませんでした。フォーマットを確認してください。");
    }
  });

  document.getElementById('btn-close-raw').addEventListener('click', () => {
    document.getElementById('raw-output-container').classList.add('hidden-element');
  });
}

// Toggle Demo / API modes
function toggleMode(mode) {
  state.mode = mode;
  const demoBtn = document.getElementById('mode-demo');
  const apiBtn = document.getElementById('mode-api');
  const apiSettings = document.getElementById('api-settings');

  if (mode === 'demo') {
    demoBtn.classList.add('active');
    apiBtn.classList.remove('active');
    apiSettings.classList.add('hidden-element');
  } else {
    demoBtn.classList.remove('active');
    apiBtn.classList.add('active');
    apiSettings.classList.remove('hidden-element');
  }
}

// Toggle modals
function toggleModal(modalId, show) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  
  if (show) {
    modal.classList.remove('hidden-element');
  } else {
    modal.classList.add('hidden-element');
  }
}

// Toggle Grid or Slide View Tabs
function switchView(view) {
  state.activeView = view;
  const tabGrid = document.getElementById('tab-grid');
  const tabSlide = document.getElementById('tab-slide');
  const gridView = document.getElementById('grid-view');
  const slideView = document.getElementById('slide-view');

  if (view === 'grid') {
    tabGrid.classList.add('active');
    tabSlide.classList.remove('active');
    gridView.classList.add('active');
    slideView.classList.add('hidden-element');
  } else {
    tabGrid.classList.remove('active');
    tabSlide.classList.add('active');
    gridView.classList.remove('active');
    slideView.classList.remove('hidden-element');
    
    // Reset slide index
    state.currentSlideIndex = 0;
    updateSlideView();
  }
}

// Load default 3 Kanji
function loadInitialDemoCards() {
  const defaultKanji = ["遠", "弱", "紙"];
  state.cards = defaultKanji.map(k => getOfflineKanji(k)).filter(item => item !== null);
  renderCards();
}

// Render cards to UI (grid & slide)
function renderCards() {
  const gridContainer = document.getElementById('cards-grid-container');
  const cardsCount = document.getElementById('cards-count').querySelector('span');
  
  cardsCount.textContent = state.cards.length;

  if (state.cards.length === 0) {
    gridContainer.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i class="fa-solid fa-magnifying-glass"></i></div>
        <h3>漢字カードがありません</h3>
        <p>左側の入力欄に漢字を入力して「カードを作成する」ボタンを押すか、サンプルを読み込んでください。</p>
      </div>
    `;
    document.getElementById('slide-stage-container').innerHTML = '';
    return;
  }

  // Render Grid View
  gridContainer.innerHTML = '';
  state.cards.forEach((card, index) => {
    gridContainer.appendChild(createCardElement(card, index));
  });

  // If in slide view, refresh the active slide
  if (state.activeView === 'slide') {
    updateSlideView();
  }
}

// Helper to construct Card DOM Node (Flippable)
function createCardElement(card, index) {
  const cardDiv = document.createElement('div');
  cardDiv.className = 'flashcard';
  cardDiv.id = `card-${index}`;
  
  // Create flip event on clicking body but not buttons
  cardDiv.addEventListener('click', (e) => {
    if (e.target.closest('button') || e.target.closest('.canvas-container')) {
      return; // Ignore clicking actions/canvas
    }
    cardDiv.classList.toggle('flipped');
  });

  // Readings Parser for readable clean speech
  const readRaw = card.readings.split('/');
  const kunRead = readRaw[0] ? readRaw[0].trim() : '';
  const onRead = readRaw[1] ? readRaw[1].trim() : '';

  // Render front of card
  const frontHtml = `
    <div class="card-front">
      <div class="card-header">
        <span>小学校２年生の漢字</span>
        <span class="card-grade-badge">小２</span>
      </div>
      <div class="card-main-kanji">${card.kanji}</div>
      <div class="card-readings">
        ${kunRead ? `
          <div class="reading-row reading-kun">
            <span class="reading-label">くんよみ</span>
            <span class="reading-text">${kunRead}</span>
          </div>
        ` : ''}
        ${onRead ? `
          <div class="reading-row reading-on">
            <span class="reading-label">おんよみ</span>
            <span class="reading-text">${onRead}</span>
          </div>
        ` : ''}
      </div>
      <div class="card-front-footer">
        <button class="btn-card-action btn-tts-front" title="読みあげ"><i class="fa-solid fa-volume-high"></i> 音声</button>
        <span>クリックで裏面へ <i class="fa-solid fa-rotate"></i></span>
      </div>
    </div>
  `;

  // Render back of card
  let examplesHtml = '';
  if (card.examples && card.examples.length > 0) {
    examplesHtml = `
      <div class="info-section">
        <div class="info-section-title"><i class="fa-solid fa-comment-dots"></i> つかい方のれい：</div>
        <div class="sentence-list">
          ${card.examples.map(ex => `
            <div class="sentence-item">
              ${ex}
              <button class="btn-tts-sentence btn-icon-inline" title="読みあげ" data-text="${ex.replace(/（.*?）/g, '')}"><i class="fa-solid fa-volume-high"></i></button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  const backHtml = `
    <div class="card-back">
      <div class="card-back-header">
        <div class="mini-kanji-title">
          <span class="mini-kanji-char">${card.kanji}</span>
          <span class="mini-kanji-reading">${kunRead || onRead}</span>
        </div>
        <button class="btn-card-action btn-practice-draw" data-kanji="${card.kanji}"><i class="fa-solid fa-pencil"></i> なぞり書き</button>
      </div>
      
      <div class="card-back-scrollable">
        <div class="info-section">
          <div class="info-section-title"><i class="fa-solid fa-pen-fancy"></i> かきじゅんアドバイス：</div>
          <div class="info-section-body">${card.strokeAdvice}</div>
        </div>
        
        <div class="info-section trap-section">
          <div class="info-section-title"><i class="fa-solid fa-triangle-exclamation"></i> ⚠️ おっと！ちがうよ！（まちがいやすい点）</div>
          <div class="info-section-body">${card.trap}</div>
        </div>
        
        ${examplesHtml}
      </div>

      <div class="card-back-footer">
        <span>クリックで表面へ <i class="fa-solid fa-rotate"></i></span>
        <span>小２国語</span>
      </div>
    </div>
  `;

  cardDiv.innerHTML = `
    <div class="card-inner">
      ${frontHtml}
      ${backHtml}
    </div>
  `;

  // Bind audio speak buttons specifically inside this element
  cardDiv.querySelector('.btn-tts-front').addEventListener('click', (e) => {
    e.stopPropagation();
    speakText(`${card.kanji}。くんよみ、${kunRead}。おんよみ、${onRead}。`);
  });

  const sentencesTts = cardDiv.querySelectorAll('.btn-tts-sentence');
  sentencesTts.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      speakText(btn.dataset.text);
    });
  });

  // Bind Practice Draw
  cardDiv.querySelector('.btn-practice-draw').addEventListener('click', (e) => {
    e.stopPropagation();
    openDrawingPractice(card.kanji);
  });

  return cardDiv;
}

// Offline Database Handler
function getOfflineKanji(char) {
  const normChar = char.trim();
  if (window.LOCAL_KANJI_DB && window.LOCAL_KANJI_DB[normChar]) {
    return window.LOCAL_KANJI_DB[normChar];
  }
  
  // Simple heuristic fallback if not found in db
  return {
    kanji: normChar,
    readings: "よみ・かた / ホン",
    strokeAdvice: "画数に気をつけて、一画ずつ丁寧に書きましょう！",
    trap: "線を突き抜けたり、点をつけるのを忘れないように注意してね！",
    examples: [
      `これは「${normChar}」を使った、かんたんな文（れい）です。`,
      `みんなで「${normChar}」の書き方を れんしゅうしましょう。`
    ]
  };
}

// Generate Cards Button Request Handler
function handleGenerateRequest() {
  const inputEl = document.getElementById('kanji-input');
  const rawInput = inputEl.value.trim();
  if (!rawInput) {
    alert("漢字を入力してください。");
    return;
  }

  // Parse Kanji list (separating by commas, spaces, or raw letters)
  // Extract kanji characters (excluding commas, punctuation)
  const kanjiList = rawInput.split(/[,，、\s]+/).map(k => k.trim()).filter(k => k.length > 0).join('').split('');
  
  if (kanjiList.length === 0) {
    alert("有効な漢字が見つかりませんでした。");
    return;
  }

  if (state.mode === 'demo') {
    // Demo mode: load locally
    state.cards = kanjiList.map(k => getOfflineKanji(k));
    renderCards();
    switchView('grid');
  } else {
    // API Mode: Call Gemini
    const apiKey = document.getElementById('api-key').value.trim();
    if (!apiKey) {
      alert("Gemini API キーを入力してください。");
      return;
    }
    state.apiKey = apiKey;
    localStorage.setItem('kanji_agent_api_key', apiKey);

    const modelSelect = document.getElementById('model-select');
    state.selectedModel = modelSelect.value;
    localStorage.setItem('kanji_agent_model', state.selectedModel);

    callGeminiAgent(kanjiList);
  }
}

// Call Gemini API to execute the system prompt agent
function callGeminiAgent(kanjiList) {
  const generateBtn = document.getElementById('btn-generate');
  const spinner = generateBtn.querySelector('.spinner');
  const btnText = generateBtn.querySelector('.btn-text');

  // Show Loading
  generateBtn.disabled = true;
  spinner.classList.remove('hidden');
  btnText.textContent = "AI生成中...";

  const targetKanjiString = kanjiList.join(', ');
  const userPrompt = `Today’s Kanji: ${targetKanjiString}`;

  const requestBody = {
    contents: [
      {
        parts: [
          { text: SYSTEM_PROMPT + "\n\nUser Input:\n" + userPrompt }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.2
    }
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${state.selectedModel}:generateContent?key=${state.apiKey}`;

  fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody)
  })
  .then(response => {
    if (!response.ok) {
      throw new Error(`API Error: Status ${response.status}`);
    }
    return response.json();
  })
  .then(data => {
    if (!data.candidates || data.candidates.length === 0 || !data.candidates[0].content) {
      throw new Error("APIから空の応答が返されました。");
    }

    const outputText = data.candidates[0].content.parts[0].text;
    
    // Display raw text in editor box
    const rawBox = document.getElementById('raw-output-container');
    const rawTextArea = document.getElementById('raw-output-text');
    rawTextArea.value = outputText;
    rawBox.classList.remove('hidden-element');

    // Parse output text
    const parsedCards = parseAgentOutput(outputText);
    if (parsedCards.length > 0) {
      state.cards = parsedCards;
      renderCards();
      switchView('grid');
    } else {
      throw new Error("AIのテキスト応答を正しく解析できませんでした。生テキストを確認してください。");
    }
  })
  .catch(error => {
    console.error(error);
    alert(`エラーが発生しました：\n${error.message}\n\n※APIキーが正しいか、ネットワーク接続を確認してください。また、デモモードを切り替えることでオフラインでお試しいただけます。`);
  })
  .finally(() => {
    // Reset Loading State
    generateBtn.disabled = false;
    spinner.classList.add('hidden');
    btnText.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> カードを作成する';
  });
}

// Custom Markdown Output Parser
function parseAgentOutput(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  const blocks = normalized.split(/---+/);
  const cards = [];

  for (let block of blocks) {
    block = block.trim();
    if (!block) continue;

    const card = {
      kanji: '',
      readings: '',
      strokeAdvice: '',
      trap: '',
      examples: []
    };

    // 1. Extract Kanji
    // Accepts "■ Kanji: 【遠】" or "■ Kanji: 遠"
    const kanjiMatch = block.match(/■\s*Kanji:\s*(?:【)?([^】\n]+)(?:】)?/i);
    if (kanjiMatch) {
      card.kanji = kanjiMatch[1].trim();
    }

    // 2. Extract Readings
    const readingsMatch = block.match(/■\s*Readings:\s*([^\n]+)/i);
    if (readingsMatch) {
      card.readings = readingsMatch[1].trim();
    }

    // 3. Extract Stroke Order Advice
    const strokeMatch = block.match(/■\s*Stroke\s*Order\s*Advice:\s*\n?([\s\S]*?)(?=\n■|\n---|$)/i);
    if (strokeMatch) {
      card.strokeAdvice = strokeMatch[1].trim();
    }

    // 4. Extract Trap
    const trapMatch = block.match(/■\s*⚠️\s*"Close,\s*But\s*No!"\s*Trap[^:\n]*:\s*\n?([\s\S]*?)(?=\n■|\n---|$)/i);
    if (trapMatch) {
      card.trap = trapMatch[1].trim();
    } else {
      const trapMatchAlt = block.match(/■\s*"Close,\s*But\s*No!"\s*Trap[^:\n]*:\s*\n?([\s\S]*?)(?=\n■|\n---|$)/i);
      if (trapMatchAlt) {
        card.trap = trapMatchAlt[1].trim();
      }
    }

    // 5. Extract Usage Examples
    const examplesMatch = block.match(/■\s*Usage\s*Examples:\s*\n?([\s\S]*?)(?=\n■|\n---|$)/i);
    if (examplesMatch) {
      const lines = examplesMatch[1].split('\n').map(l => l.trim()).filter(l => l.length > 0);
      card.examples = lines.map(line => {
        // Remove markdown list numbers or bullet points
        return line.replace(/^[-*•\d+.\s]+/g, '').trim();
      });
    }

    // Double check we have at least Kanji
    if (card.kanji) {
      cards.push(card);
    }
  }

  return cards;
}

// Update Slide View Elements
function updateSlideView() {
  const container = document.getElementById('slide-stage-container');
  const indicator = document.getElementById('slide-indicator-text');
  
  if (state.cards.length === 0) {
    container.innerHTML = '';
    indicator.textContent = '0 / 0';
    return;
  }

  // Boundary check
  if (state.currentSlideIndex < 0) state.currentSlideIndex = 0;
  if (state.currentSlideIndex >= state.cards.length) state.currentSlideIndex = state.cards.length - 1;

  // Render card element
  const card = state.cards[state.currentSlideIndex];
  container.innerHTML = '';
  
  const el = createCardElement(card, state.currentSlideIndex);
  container.appendChild(el);

  // Set visual indicator
  indicator.textContent = `${state.currentSlideIndex + 1} / ${state.cards.length}`;
}

// Slide Navigation
function prevSlide() {
  if (state.cards.length === 0) return;
  state.currentSlideIndex--;
  if (state.currentSlideIndex < 0) {
    state.currentSlideIndex = state.cards.length - 1; // Wrap around
  }
  updateSlideView();
}

function nextSlide() {
  if (state.cards.length === 0) return;
  state.currentSlideIndex++;
  if (state.currentSlideIndex >= state.cards.length) {
    state.currentSlideIndex = 0; // Wrap around
  }
  updateSlideView();
}

function flipActiveSlide() {
  const activeCard = document.querySelector('#slide-stage-container .flashcard');
  if (activeCard) {
    activeCard.classList.toggle('flipped');
  }
}

// Play TTS for active slide
function playActiveTTS() {
  if (state.cards.length === 0) return;
  const card = state.cards[state.currentSlideIndex];
  const readRaw = card.readings.split('/');
  const kunRead = readRaw[0] ? readRaw[0].trim() : '';
  const onRead = readRaw[1] ? readRaw[1].trim() : '';
  speakText(`${card.kanji}。くんよみ、${kunRead}。おんよみ、${onRead}。`);
}

// Text-to-Speech Implementation
function speakText(text) {
  if ('speechSynthesis' in window) {
    // Cancel currently speaking voices
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ja-JP';
    utterance.rate = 0.85; // Slower speed for 2nd graders
    utterance.pitch = 1.1; // Friendly higher pitch
    
    // Choose appropriate Japanese voice if possible
    const voices = window.speechSynthesis.getVoices();
    const jaVoice = voices.find(voice => voice.lang.includes('ja'));
    if (jaVoice) {
      utterance.voice = jaVoice;
    }
    
    window.speechSynthesis.speak(utterance);
  } else {
    alert("このブラウザは音声読み上げに対応していません。");
  }
}

// Open Practice Modal
function openDrawingPractice(kanjiChar) {
  state.currentPracticeKanji = kanjiChar;
  
  // Set guides
  document.getElementById('practice-kanji-char').textContent = kanjiChar;
  document.getElementById('canvas-kanji-guide').textContent = kanjiChar;
  
  // Toggle Guide visibility state
  const guideCheckbox = document.getElementById('chk-show-guide');
  state.showGuideChar = guideCheckbox.checked;
  const guide = document.getElementById('canvas-kanji-guide');
  guide.style.display = state.showGuideChar ? 'flex' : 'none';

  // Toggle modal
  toggleModal('drawing-modal', true);
  
  // Clear and resize canvas
  setTimeout(() => {
    clearCanvas();
  }, 100);
}

function clearCanvas() {
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

// Fetch all available speech voices (async workaround for Chrome)
if ('speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
}
