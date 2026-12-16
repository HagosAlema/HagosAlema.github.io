// Android Simulator (Playroom) Actions

document.addEventListener('DOMContentLoaded', () => {
  initPhoneClock();
  initPhoneNavigation();
  initGitHubApp();
  initComposeSandbox();
  initChatBot();
});

// 1. Live status bar clock
function initPhoneClock() {
  const timeDisplay = document.getElementById('status-time');
  const dateDisplay = document.getElementById('phone-date');

  function updateClock() {
    const now = new Date();
    let hours = now.getHours();
    let minutes = now.getMinutes();
    
    // Formatting
    hours = hours < 10 ? '0' + hours : hours;
    minutes = minutes < 10 ? '0' + minutes : minutes;
    
    timeDisplay.textContent = `${hours}:${minutes}`;

    // Update Date on Home screen
    if (dateDisplay) {
      const options = { weekday: 'long', month: 'short', day: 'numeric' };
      dateDisplay.textContent = now.toLocaleDateString(document.documentElement.lang === 'ko' ? 'ko-KR' : 'en-US', options);
    }
  }

  updateClock();
  setInterval(updateClock, 60000); // update every minute
}

// 2. Multi-App Navigation System
let navigationHistory = ['home'];

function initPhoneNavigation() {
  const appButtons = document.querySelectorAll('.app-icon-wrapper');
  const backBtn = document.getElementById('phone-back');
  const homeBtn = document.getElementById('phone-home-btn');
  const homeScreen = document.getElementById('phone-home');
  const appWindows = document.querySelectorAll('.phone-app-window');

  // Open App
  appButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const appName = btn.getAttribute('data-app');
      openApp(appName);
    });
  });

  // Back Button
  backBtn.addEventListener('click', () => {
    goBack();
  });

  // Home Button
  homeBtn.addEventListener('click', () => {
    goHome();
  });

  // Header "Ask AI" button (and index.html#chat): bring the phone into view with the chat open
  const phoneFrame = document.querySelector('.phone-frame');
  function openChatFromPage(smooth = true) {
    if (!phoneFrame) return;
    if (navigationHistory[navigationHistory.length - 1] !== 'chat') openApp('chat');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    phoneFrame.scrollIntoView({ behavior: smooth && !reduceMotion ? 'smooth' : 'auto', block: 'center' });
    // Put the cursor in the question field, but not on touch screens, where the keyboard would cover the phone
    const input = document.getElementById('chat-input');
    if (input && window.matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-open-chat]').forEach(btn => btn.addEventListener('click', () => openChatFromPage()));
  // Arriving at #chat: wait until images and fonts have settled the layout, then jump straight there
  if (location.hash === '#chat') {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const jump = () => setTimeout(() => openChatFromPage(false), 0);
    if (document.readyState === 'complete') jump();
    else window.addEventListener('load', jump, { once: true });
  }

  function openApp(appName) {
    const targetApp = document.getElementById(`app-${appName}`);
    if (targetApp) {
      // Hide other app windows first
      appWindows.forEach(win => win.classList.remove('active'));
      homeScreen.classList.remove('active');
      
      // Show target
      targetApp.classList.add('active');
      
      // Update history stack
      navigationHistory.push(appName);
    }
  }

  function goBack() {
    if (navigationHistory.length > 1) {
      const currentApp = navigationHistory.pop();
      const previousApp = navigationHistory[navigationHistory.length - 1];

      // Hide current
      const currentWindow = document.getElementById(`app-${currentApp}`);
      if (currentWindow) currentWindow.classList.remove('active');

      // Show previous
      if (previousApp === 'home') {
        homeScreen.classList.add('active');
      } else {
        const prevWindow = document.getElementById(`app-${previousApp}`);
        if (prevWindow) prevWindow.classList.add('active');
      }
    }
  }

  function goHome() {
    if (navigationHistory[navigationHistory.length - 1] !== 'home') {
      // Hide all windows
      appWindows.forEach(win => win.classList.remove('active'));
      homeScreen.classList.add('active');
      
      // Reset stack
      navigationHistory = ['home'];
    }
  }
}

// 3. GitHub Feed App Simulator
function initGitHubApp() {
  const commitsList = document.getElementById('commits-list');
  const mockCommits = [
    { message: "release: v0.1.0 LazyCanvas 2D virtualization engine", repo: "LazyCanvas", date: "Aug 10" },
    { message: "release: v0.1.0 habesha-names-android (names-core & names-compose)", repo: "habesha-names-android", date: "Aug 6" },
    { message: "feat: add viewport gesture transformation matrix & 2D culling", repo: "LazyCanvas", date: "Aug 6" },
    { message: "release: v0.2.0 per-row height virtualization & 48dp touch targets", repo: "compose-grid", date: "Aug 1" },
    { message: "feat: DataGrid joint row & column virtualization on custom LazyLayout", repo: "compose-grid", date: "Aug 1" },
    { message: "feat: Fidel script transliteration & patronymic fuzzy matching", repo: "habesha-names-android", date: "Aug 1" }
  ];

  if (commitsList) {
    commitsList.innerHTML = mockCommits.map(commit => `
      <li class="commit-item">
        <div class="commit-message">${commit.message}</div>
        <div class="commit-meta">HagosAlema/<strong>${commit.repo}</strong> • ${commit.date}</div>
      </li>
    `).join('');
  }
}

// 4. Jetpack Compose Sandbox Simulator
function initComposeSandbox() {
  const optionButtons = document.querySelectorAll('.compose-option-btn');
  const codeTarget = document.getElementById('compose-code');
  const renderTarget = document.getElementById('compose-render');

  const templates = {
    button: {
      code: `Button(\n  onClick = { /* clicked */ },\n  colors = ButtonDefaults.buttonColors()\n) {\n  Text("Click Me")\n}`,
      html: `<button class="simulated-android-btn">Click Me</button>`
    },
    profile: {
      code: `Card(\n  modifier = Modifier.padding(8.dp),\n  elevation = CardDefaults.cardElevation(4.dp)\n) {\n  Row(verticalAlignment = Alignment.CenterVertically) {\n    Avatar(initials = "HA")\n    Column {\n      Text("Hagos Alema", style = Bold)\n      Text("Android Specialist")\n    }\n  }\n}`,
      html: `
        <div class="simulated-profile-card">
          <div class="simulated-profile-avatar" style="display: flex; align-items: center; justify-content: center; color: white; font-size: 0.75rem; font-weight: 700;">HA</div>
          <div class="simulated-profile-info">
            <h6>Hagos Alema</h6>
            <p>Android Specialist</p>
          </div>
        </div>
      `
    },
    counter: {
      code: `var count by remember { mutableStateOf(0) }\nButton(onClick = { count++ }) {\n  Text("Count: $count")\n}`,
      html: `
        <div class="simulated-counter-container">
          <div class="simulated-counter-value" id="simulated-count-val">0</div>
          <button class="simulated-counter-btn" id="simulated-inc-btn">Increment</button>
        </div>
      `
    }
  };

  optionButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      optionButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const templateKey = btn.getAttribute('data-template');
      if (templates[templateKey]) {
        codeTarget.textContent = templates[templateKey].code;
        renderTarget.innerHTML = templates[templateKey].html;

        if (templateKey === 'counter') {
          bindCounterApp();
        }
      }
    });
  });

  // Bind local count increments
  function bindCounterApp() {
    const incBtn = document.getElementById('simulated-inc-btn');
    const valDisplay = document.getElementById('simulated-count-val');
    let currentVal = 0;

    if (incBtn && valDisplay) {
      incBtn.addEventListener('click', () => {
        currentVal++;
        valDisplay.textContent = currentVal;
      });
    }
  }
}

// 5. Bot Recruiter Chat bot
function initChatBot() {
  const queryButtons = document.querySelectorAll('.chat-query-btn');
  const chatMessages = document.getElementById('chat-messages');

  const KO = document.documentElement.lang === 'ko';
  const botResponses = KO ? {
    stack: "네이티브 Android와 크로스플랫폼(Kotlin, Kotlin Multiplatform, Jetpack Compose, JNI C/C++, Gemini Nano와 LiteRT를 활용한 엣지 AI)과 블록체인·백엔드(Solidity, Rust, Node.js, Express, PostgreSQL, MongoDB, AWS)를 전문으로 합니다. 보안을 최우선으로 하는 멀티 모듈 구조에 집중합니다.",
    availability: "네, 새로운 도전과 기회에 열려 있습니다. 시니어 Android 엔지니어, Web3 풀스택 포지션, 컨설팅 제안 모두 환영합니다. 아래 양식으로 메시지를 남겨 주세요!",
    projects: "대표 앱은 UniWaffle과 Ledgerly입니다. UniWaffle은 Google Play에 출시된 시드 구문 없는 멀티체인 암호화폐 지갑으로, 각 키를 비밀키 조각으로 나눠 패스코드(PIN), 얼굴, 기기, 서버에 묶어 둡니다. 19개 모듈 아키텍처를 설계하고 서명, 지갑 복구, 얼굴 라이브니스 검사를 구현했습니다. Ledgerly는 비공개 알파 중인 오프라인 우선, 다중 통화 가계부 앱입니다. 결제 알림이 거래 내역이 되어 탭 한 번으로 확인하고, 영수증 OCR과 제로 기반 예산을 갖췄으며, Android와 iOS를 하나의 Kotlin Multiplatform 코드베이스로 만듭니다.",
    opensource: "Kotlin과 Jetpack Compose 라이브러리를 만들어 공개하고 있습니다. Maven Central에는 2D 행·열 가상화와 Paging 3를 지원하는 Compose 데이터 테이블 'compose-grid', 끝없이 이동·확대할 수 있는 2D 캔버스 엔진 'LazyCanvas', Fidel 음역으로 에티오피아·에리트레아 이름을 매칭하는 'habesha-names-android'를 배포했습니다. 멀티 모듈 Android 앱용 라우터 'modular-navigation'도 있습니다. 모두 GitHub @HagosAlema에서 볼 수 있습니다."
  } : {
    stack: "I specialize in native Android and cross-platform apps (Kotlin, Kotlin Multiplatform, Jetpack Compose, JNI C/C++, Edge AI with Gemini Nano & LiteRT) and Blockchain/Backend (Solidity, Rust, Node.js, Express, PostgreSQL, MongoDB, AWS). I focus on security-first, multi-module patterns.",
    availability: "Yes, I am open to new challenges and opportunities: senior Android engineering, Web3 full stack positions and consulting work. Drop me a message in the form below!",
    projects: "My best apps are UniWaffle and Ledgerly. UniWaffle is a multi-chain crypto wallet on Google Play with no seed phrase: each key is split into secret shares bound to PIN, face, device and server. I designed its 19-module architecture and built signing, recovery and face liveness. Ledgerly is an offline-first, multi-currency money manager in closed alpha: payment alerts become transactions you confirm with one tap, with receipt OCR and zero-based budgeting, from one Kotlin Multiplatform codebase for Android and iOS.",
    opensource: "I publish libraries for Kotlin and Jetpack Compose. On Maven Central: 'compose-grid', a Compose data table with 2D row and column virtualization and Paging 3; 'LazyCanvas', a 2D canvas engine you can pan and zoom without limit; and 'habesha-names-android', Ethiopian and Eritrean name matching with Fidel transliteration. Also 'modular-navigation', a router for multi-module Android apps. All on GitHub @HagosAlema."
  };

  const askForm = document.getElementById('chat-ask');
  const suggestToggle = document.querySelector('.chat-suggest-toggle');
  const suggestions = document.getElementById('chat-options');

  // The ready-made questions start folded away; the toggle opens and closes them
  function setSuggestionsOpen(open) {
    if (!suggestToggle || !suggestions) return;
    suggestToggle.setAttribute('aria-expanded', String(open));
    suggestions.hidden = !open;
  }
  if (suggestToggle) {
    suggestToggle.addEventListener('click', () => {
      setSuggestionsOpen(suggestToggle.getAttribute('aria-expanded') !== 'true');
    });
  }
  const askInput = document.getElementById('chat-input');
  // The Cloudflare Worker in chat-worker/ (it also accepts http://localhost:8102 for local testing)
  const chatEndpoint = askForm && askForm.dataset.endpoint;
  const UI = KO ? {
    thinking: '답변을 작성하고 있습니다…',
    failed: '지금은 답변할 수 없습니다. 아래 연락 양식으로 Hagos에게 메시지를 보내 주세요.',
    unavailable: '자유 질문은 곧 제공됩니다. 위의 질문을 선택하거나 아래 연락 양식을 이용해 주세요.'
  } : {
    thinking: 'Writing an answer…',
    failed: "I can't answer right now. Please send Hagos a message with the contact form below.",
    unavailable: 'Free-form questions are coming soon. Pick a question above or use the contact form below.'
  };
  // The last few typed exchanges, sent along so follow-up questions make sense.
  const aiHistory = [];
  let busy = false;

  queryButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      if (busy) return;
      const queryType = btn.getAttribute('data-query');
      const userText = btn.textContent;
      const botReply = botResponses[queryType] || UI.failed;

      setSuggestionsOpen(false);
      appendMessage(userText, 'user');
      setBusy(true);

      // Canned answers keep a short typing delay so they read like a reply
      setTimeout(() => {
        appendMessage(botReply, 'bot');
        setBusy(false);
      }, 1000);
    });
  });

  if (askForm) {
    askForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const question = askInput.value.trim();
      if (!question || busy) return;
      askInput.value = '';
      setSuggestionsOpen(false);
      appendMessage(question, 'user');

      if (!chatEndpoint) {
        appendMessage(UI.unavailable, 'bot');
        return;
      }

      setBusy(true);
      const bubble = appendMessage(UI.thinking, 'bot');
      bubble.classList.add('is-waiting');
      const messages = [...aiHistory, { role: 'user', content: question }];

      let answer = '';
      try {
        const response = await fetch(chatEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lang: KO ? 'ko' : 'en', messages })
        });
        if (!response.ok || !response.body) {
          // The Worker explains rate limits and outages in plain text
          const text = response.status === 429 || response.status === 503 ? await response.text() : '';
          throw new Error(text || UI.failed);
        }
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        bubble.classList.remove('is-waiting');
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          answer += decoder.decode(value, { stream: true });
          bubble.textContent = answer;
        }
        answer = answer.trim();
        if (!answer) throw new Error(UI.failed);
        bubble.textContent = answer;
        aiHistory.push({ role: 'user', content: question }, { role: 'assistant', content: answer.slice(0, 2000) });
        aiHistory.splice(0, Math.max(0, aiHistory.length - 6));
      } catch (error) {
        bubble.classList.remove('is-waiting');
        bubble.textContent = answer || (error && error.message) || UI.failed;
      } finally {
        setBusy(false);
        askInput.focus();
      }
    });
  }

  // Text only, never HTML: typed questions and AI answers come from outside the page
  function appendMessage(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${sender}`;
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.textContent = text;
    messageDiv.appendChild(bubble);
    chatMessages.appendChild(messageDiv);

    // Scroll so a bot reply starts at the top of the chat; long answers then read from their first line
    const top = sender === 'bot'
      ? chatMessages.scrollTop + messageDiv.getBoundingClientRect().top - chatMessages.getBoundingClientRect().top - 8
      : chatMessages.scrollHeight;
    chatMessages.scrollTo({ top, behavior: 'smooth' });
    return bubble;
  }

  function setBusy(state) {
    busy = state;
    queryButtons.forEach(btn => {
      btn.disabled = state;
      btn.style.opacity = state ? '0.6' : '1';
    });
    if (askForm) {
      askInput.disabled = state;
      askForm.querySelector('button').disabled = state;
    }
  }
}
