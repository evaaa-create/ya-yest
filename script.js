// ===== Часть 1. Сохранение =====
const fields = document.querySelectorAll('[data-save]');

fields.forEach(function (field) {
  const key = 'yaest-' + field.dataset.save;
  const saved = localStorage.getItem(key);

  if (saved !== null) {
    if (field.type === 'checkbox') {
      field.checked = saved === 'true';
    } else {
      field.value = saved;
    }
  }

  field.addEventListener('input', function () {
    if (field.type === 'checkbox') {
      localStorage.setItem(key, field.checked);
    } else {
      localStorage.setItem(key, field.value);
    }
  });
});

// ===== Часть 2. Голосовой ввод =====
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const micButtons = document.querySelectorAll('[data-mic]');

// короткое сообщение внизу экрана
function showToast(message) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(function () {
    toast.classList.remove('visible');
  }, 5000);
}

const micErrors = {
  'not-allowed': 'Нет доступа к микрофону. Нажми на значок рядом с адресом сайта, открой «Разрешения» и разреши микрофон.',
  'service-not-allowed': 'Браузер не разрешает голосовой ввод. Открой сайт в Chrome и проверь, что работает голосовой ввод Google.',
  'audio-capture': 'Микрофон не найден или занят другим приложением.',
  'network': 'Для распознавания речи нужен интернет.',
  'language-not-supported': 'Русский язык не поддерживается для голосового ввода на этом устройстве.'
};

if (!SpeechRecognition) {
  micButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      showToast('Этот браузер не умеет распознавать речь. Открой приложение в Chrome.');
    });
  });
} else {
  micButtons.forEach(function (btn) {
    let recognition = null;

    btn.addEventListener('click', function () {
      // второй клик во время записи — остановить
      if (recognition) {
        recognition.stop();
        return;
      }

      const target = document.getElementById(btn.dataset.mic);
      recognition = new SpeechRecognition();
      recognition.lang = 'ru-RU';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = function (event) {
        const text = event.results[0][0].transcript.trim();
        if (text) {
          target.value = target.value ? target.value + ' ' + text : text;
          target.dispatchEvent(new Event('input'));
        }
      };

      recognition.onerror = function (event) {
        if (event.error === 'no-speech') {
          showToast('Я ничего не услышала. Нажми на 🎤 и говори сразу.');
        } else if (event.error !== 'aborted') {
          showToast(micErrors[event.error] || 'Ошибка голосового ввода: ' + event.error);
        }
      };

      recognition.onend = function () {
        btn.classList.remove('listening');
        recognition = null;
      };

      btn.classList.add('listening');
      try {
        recognition.start();
      } catch (error) {
        btn.classList.remove('listening');
        recognition = null;
        showToast('Не удалось включить микрофон. Попробуй ещё раз.');
      }
    });
  });
}

// ===== Часть 3. Фото «Лучшая версия меня» =====
const photoInput = document.getElementById('best-photo');
const photoPreview = document.getElementById('best-photo-preview');
const photoPlaceholder = document.getElementById('best-photo-placeholder');

function showPhoto(src) {
  photoPreview.src = src;
  photoPreview.hidden = false;
  photoPlaceholder.hidden = true;
}

const savedPhoto = localStorage.getItem('yaest-best-photo');
if (savedPhoto) {
  showPhoto(savedPhoto);
}

photoInput.addEventListener('change', function () {
  const file = photoInput.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function () {
    const img = new Image();
    img.onload = function () {
      // уменьшаем фото, чтобы оно поместилось в память
      const maxSize = 600;
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);

      const data = canvas.toDataURL('image/jpeg', 0.8);
      try {
        localStorage.setItem('yaest-best-photo', data);
      } catch (error) {
        alert('Не удалось сохранить фото: не хватает места. Выбери другое фото.');
      }
      showPhoto(data);
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

// ===== Часть 4. Обязательные шаги в сферах =====
const spheres = document.querySelectorAll('.sphere');

function updateSphere(sphere) {
  const description = sphere.querySelector('textarea').value.trim();
  const stepInputs = sphere.querySelectorAll('input[type="text"]');
  const badge = sphere.querySelector('.sphere-status');

  let filledSteps = 0;
  stepInputs.forEach(function (input) {
    if (input.value.trim() !== '') filledSteps++;
  });

  sphere.classList.remove('ready', 'incomplete');

  if (description && filledSteps > 0) {
    sphere.classList.add('ready');
    badge.textContent = '✓ готово';
  } else if (description) {
    sphere.classList.add('incomplete');
    badge.textContent = 'добавь шаги!';
  } else {
    badge.textContent = '';
  }
}

spheres.forEach(function (sphere) {
  const badge = document.createElement('span');
  badge.className = 'sphere-status';
  sphere.querySelector('summary').appendChild(badge);

  sphere.querySelectorAll('textarea, input[type="text"]').forEach(function (el) {
    el.addEventListener('input', function () {
      updateSphere(sphere);
    });
  });

  updateSphere(sphere);
});

// ===== Часть 5. Практика дня и дни подряд =====
const practiceBoxes = document.querySelectorAll('[data-save^="practice-"]');
const progressEl = document.getElementById('practice-progress');
const streakEl = document.getElementById('streak');

function dateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('sv-SE'); // формат ГГГГ-ММ-ДД
}

const today = dateOffset(0);

// новый день — галочки практики сбрасываются
if (localStorage.getItem('yaest-last-day') !== today) {
  practiceBoxes.forEach(function (box) {
    box.checked = false;
    localStorage.setItem('yaest-' + box.dataset.save, false);
  });
  localStorage.setItem('yaest-last-day', today);
}

function showStreak() {
  const day = localStorage.getItem('yaest-streak-day');
  let streak = Number(localStorage.getItem('yaest-streak') || 0);

  if (day !== today && day !== dateOffset(-1)) streak = 0;

  streakEl.textContent = streak > 0
    ? '🔥 Дней практики подряд: ' + streak
    : 'Начни свой первый день практики ✦';
}

function updatePractice() {
  let done = 0;
  practiceBoxes.forEach(function (box) {
    if (box.checked) done++;
  });

  progressEl.textContent = 'Выполнено ' + done + ' из ' + practiceBoxes.length;

  if (done === practiceBoxes.length && localStorage.getItem('yaest-streak-day') !== today) {
    let streak = Number(localStorage.getItem('yaest-streak') || 0);
    streak = localStorage.getItem('yaest-streak-day') === dateOffset(-1) ? streak + 1 : 1;
    localStorage.setItem('yaest-streak', streak);
    localStorage.setItem('yaest-streak-day', today);
  }

  showStreak();
}

practiceBoxes.forEach(function (box) {
  box.addEventListener('change', updatePractice);
});

updatePractice();

// ===== Часть 6. Мой стиль: тема и свои цвета =====
const themeRadios = document.querySelectorAll('.theme-radio');
const accentInput = document.getElementById('color-accent');
const accent2Input = document.getElementById('color-accent2');
const colorReset = document.getElementById('color-reset');

const savedTheme = localStorage.getItem('yaest-theme');
if (savedTheme) {
  const radio = document.getElementById(savedTheme);
  if (radio) radio.checked = true;
}

themeRadios.forEach(function (radio) {
  radio.addEventListener('change', function () {
    localStorage.setItem('yaest-theme', radio.id);
  });
});

function applyColors(accent, accent2) {
  document.body.style.setProperty('--accent', accent);
  document.body.style.setProperty('--accent-dark', 'color-mix(in srgb, ' + accent + ' 65%, black)');
  document.body.style.setProperty('--accent-2', accent2);
}

function clearColors() {
  ['--accent', '--accent-dark', '--accent-2'].forEach(function (name) {
    document.body.style.removeProperty(name);
  });
}

const savedAccent = localStorage.getItem('yaest-accent');
const savedAccent2 = localStorage.getItem('yaest-accent2');
if (savedAccent && savedAccent2) {
  accentInput.value = savedAccent;
  accent2Input.value = savedAccent2;
  applyColors(savedAccent, savedAccent2);
}

function onColorChange() {
  applyColors(accentInput.value, accent2Input.value);
  localStorage.setItem('yaest-accent', accentInput.value);
  localStorage.setItem('yaest-accent2', accent2Input.value);
}

accentInput.addEventListener('input', onColorChange);
accent2Input.addEventListener('input', onColorChange);

colorReset.addEventListener('click', function () {
  clearColors();
  localStorage.removeItem('yaest-accent');
  localStorage.removeItem('yaest-accent2');
  accentInput.value = '#F45AA5';
  accent2Input.value = '#65D6CE';
});

// ===== Часть 7. Режим погружения =====
const immersion = document.getElementById('immersion');
const immersionBg = document.getElementById('immersion-bg');
const immersionSphere = document.getElementById('immersion-sphere');
const immersionLine = document.getElementById('immersion-line');
const immersionClose = document.getElementById('immersion-close');

const immersionSources = [
  { key: 'best-me-text', title: '✨ Лучшая версия меня' },
  { key: 'reality-money', title: '💰 Деньги' },
  { key: 'reality-career', title: '💼 Карьера' },
  { key: 'reality-travel', title: '✈️ Путешествия' },
  { key: 'reality-sport', title: '🏆 Спорт' },
  { key: 'reality-property', title: '🏡 Имущество' },
    { key: 'reality-property', title: '🏡 Имущество' },
  { key: 'reality-love', title: '💞 Любовь и отношения' },
  { key: 'reality-health', title: '🌿 Здоровье и энергия' },
  { key: 'reality-family', title: '👪 Семья' },
  { key: 'reality-growth', title: '📚 Саморазвитие' },
  { key: 'reality-creative', title: '🎨 Творчество' },
  { key: 'reality-friends', title: '🥂 Друзья и окружение' },
  { key: 'reality-peace', title: '🕊 Душевный покой' },
  { key: 'reality-custom', title: '✨ Своя сфера' }
];

let immersionLines = [];
let immersionIndex = 0;
let immersionTimer = null;

function collectLines() {
  const result = [];

  immersionSources.forEach(function (source) {
    const field = document.querySelector('[data-save="' + source.key + '"]');
    const text = field ? field.value.trim() : '';
    if (!text) return;

    text.split(/(?<=[.!?…])\s+|\n+/).forEach(function (sentence) {
      if (sentence.trim() !== '') {
        result.push({ title: source.title, text: sentence.trim() });
      }
    });
  });

  if (result.length === 0) {
    result.push({ title: '', text: 'Сначала опиши свою реальность — и я проведу тебя в неё ✦' });
  } else {
    result.push({ title: '', text: 'Я есть. Это моя реальность ✦' });
  }
  return result;
}

function showImmersionLine() {
  if (immersionIndex >= immersionLines.length) {
    closeImmersion();
    return;
  }

  const line = immersionLines[immersionIndex];
  immersionSphere.textContent = line.title;
  immersionLine.textContent = line.text;

  // перезапуск анимации появления
  immersionLine.classList.remove('show');
  void immersionLine.offsetWidth;
  immersionLine.classList.add('show');
}

function nextImmersionLine() {
  immersionIndex++;
  showImmersionLine();
}

function startTimer() {
  clearInterval(immersionTimer);
  immersionTimer = setInterval(nextImmersionLine, 6000);
}

function openImmersion() {
  immersionLines = collectLines();
  immersionIndex = 0;

  const photo = localStorage.getItem('yaest-best-photo');
  immersionBg.style.backgroundImage = photo ? 'url(' + photo + ')' : 'none';

  immersion.hidden = false;
  showImmersionLine();
  startTimer();
}

function closeImmersion() {
  clearInterval(immersionTimer);
  immersion.hidden = true;
}

document.querySelectorAll('[data-immersion-open]').forEach(function (btn) {
  btn.addEventListener('click', openImmersion);
});

immersion.addEventListener('click', function () {
  nextImmersionLine();
  startTimer();
});

immersionClose.addEventListener('click', function (event) {
  event.stopPropagation();
  closeImmersion();
});

document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape' && !immersion.hidden) closeImmersion();
});

// ===== Часть 8. Доска желаний =====
const boardEl = document.getElementById('board');
const boardInput = document.getElementById('board-input');

let board = [];
try {
  board = JSON.parse(localStorage.getItem('yaest-board') || '[]');
} catch (error) {
  board = [];
}

function saveBoard() {
  try {
    localStorage.setItem('yaest-board', JSON.stringify(board));
    return true;
  } catch (error) {
    alert('На доске закончилось место. Удали несколько картинок.');
    return false;
  }
}

function renderBoard() {
  boardEl.innerHTML = '';

  board.forEach(function (item, index) {
    const tile = document.createElement('figure');
    tile.className = 'board-tile';

    const img = document.createElement('img');
    img.src = item.src;
    img.alt = '';

    const caption = document.createElement('input');
    caption.type = 'text';
    caption.placeholder = 'Я живу в…';
    caption.value = item.caption;
    caption.addEventListener('input', function () {
      item.caption = caption.value;
      saveBoard();
    });

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'board-del';
    del.textContent = '✕';
    del.setAttribute('aria-label', 'Удалить картинку');
    del.addEventListener('click', function () {
      board.splice(index, 1);
      saveBoard();
      renderBoard();
    });

    tile.append(img, caption, del);
    boardEl.appendChild(tile);
  });
}

boardInput.addEventListener('change', function () {
  Array.from(boardInput.files).forEach(function (file) {
    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        const scale = Math.min(1, 500 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);

        board.push({ src: canvas.toDataURL('image/jpeg', 0.7), caption: '' });
        if (!saveBoard()) board.pop();
        renderBoard();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
  boardInput.value = '';
});

renderBoard();

// ===== Часть 9. Шрифт, анимации, сердечки =====
const fontButtons = document.querySelectorAll('[data-font]');
const animToggle = document.getElementById('anim-toggle');
const tapToggle = document.getElementById('tap-toggle');

function applyFont(name) {
  document.body.style.setProperty('--font-title', '"' + name + '", "Comfortaa", cursive');
}

const savedFont = localStorage.getItem('yaest-font');
if (savedFont) applyFont(savedFont);

fontButtons.forEach(function (btn) {
  btn.addEventListener('click', function () {
    applyFont(btn.dataset.font);
    localStorage.setItem('yaest-font', btn.dataset.font);
  });
});

function applyAnimSetting() {
  document.body.classList.toggle('no-anim', !animToggle.checked);
}
animToggle.addEventListener('change', applyAnimSetting);
applyAnimSetting();

document.addEventListener('pointerdown', function (event) {
  if (!tapToggle.checked) return;

  const symbols = ['♡', '✦', '★', '♥'];
  const heart = document.createElement('span');
  heart.className = 'tap-heart';
  heart.textContent = symbols[Math.floor(Math.random() * symbols.length)];
  heart.style.left = event.clientX + 'px';
  heart.style.top = event.clientY + 'px';
  document.body.appendChild(heart);

  setTimeout(function () {
    heart.remove();
  }, 900);
});

// ===== Часть 10. Установка как приложение (PWA) =====
if ('serviceWorker' in navigator) {
  // был ли уже сервис-воркер до этого (чтобы не перезагружать при самой первой установке)
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;

  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!hadController || reloading) return;
    reloading = true;

    const busy = document.querySelector('#immersion:not([hidden]), #viz:not([hidden])');
    if (busy) {
      // идёт погружение или визуализация: не прерываем, обновимся при следующем открытии
      return;
    }
    if (typeof showToast === 'function') showToast('Вышла новая версия ✨ Обновляю…');
    setTimeout(function () { location.reload(); }, 1500);
  });

  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
    .then(function (reg) {
      // проверяем обновления при каждом возвращении в приложение
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) reg.update().catch(function () {});
      });
      // и раз в час, если приложение открыто долго
      setInterval(function () { reg.update().catch(function () {}); }, 60 * 60 * 1000);
    })
    .catch(function () {});
}

// ===== Часть 11. Напоминание о практике =====
const remindTime = document.getElementById('remind-time');
const remindOn = document.getElementById('remind-on');
const reminderEl = document.getElementById('reminder');

function checkReminder() {
  if (!remindTime.value) return;

  const parts = remindTime.value.split(':');
  const dueMinutes = Number(parts[0]) * 60 + Number(parts[1]);
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  let done = 0;
  practiceBoxes.forEach(function (box) {
    if (box.checked) done++;
  });

  const allDone = done === practiceBoxes.length;
  reminderEl.hidden = !(remindOn.checked && nowMinutes >= dueMinutes && !allDone);
}

remindTime.addEventListener('input', checkReminder);
remindOn.addEventListener('change', checkReminder);
practiceBoxes.forEach(function (box) {
  box.addEventListener('change', checkReminder);
});
checkReminder();
setInterval(checkReminder, 60000);

// ===== Часть 12. Метод 3-6-9 и резервная копия =====
const t369Boxes = document.querySelectorAll('[data-save^="t369-"][type="checkbox"]');
const t369Days = document.getElementById('t369-days');

// новый день: галочки метода сбрасываются
if (localStorage.getItem('yaest-369-day') !== today) {
  t369Boxes.forEach(function (box) {
    box.checked = false;
    localStorage.setItem('yaest-' + box.dataset.save, false);
  });
  localStorage.setItem('yaest-369-day', today);
}

function updateT369() {
  let done = 0;
  t369Boxes.forEach(function (box) {
    if (box.checked) done++;
  });

  if (done === t369Boxes.length && localStorage.getItem('yaest-369-last') !== today) {
    const count = Number(localStorage.getItem('yaest-369-count') || 0) + 1;
    localStorage.setItem('yaest-369-count', count);
    localStorage.setItem('yaest-369-last', today);
  }

  const total = Number(localStorage.getItem('yaest-369-count') || 0);
  t369Days.textContent = total > 0 ? 'Дней метода: ' + total + ' из 33 ✦' : 'Отметь утро, день и вечер, чтобы засчитать день.';
}

t369Boxes.forEach(function (box) {
  box.addEventListener('change', updateT369);
});
updateT369();

// --- резервная копия данных ---
document.getElementById('backup-save').addEventListener('click', function () {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith('yaest-')) data[key] = localStorage.getItem(key);
  }

  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'ya-est-kopiya-' + today + '.json';
  link.click();
  URL.revokeObjectURL(link.href);
});

document.getElementById('backup-load').addEventListener('change', function (event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function () {
    try {
      const data = JSON.parse(reader.result);
      if (!confirm('Заменить данные на этом устройстве данными из копии?')) return;

      Object.keys(data).forEach(function (key) {
        if (key.startsWith('yaest-') && typeof data[key] === 'string') {
          localStorage.setItem(key, data[key]);
        }
      });
      location.reload();
    } catch (error) {
      alert('Не получилось прочитать файл. Выбери копию, сохранённую в приложении.');
    }
  };
  reader.readAsText(file);
});

// ===== Часть 13. Живая визуализация =====
const vizEl = document.getElementById('viz');
const vizCanvas = document.getElementById('viz-canvas');
const vizCtx = vizCanvas.getContext('2d');
const vizStepEl = document.getElementById('viz-step');
const vizTextEl = document.getElementById('viz-text');
const vizBar = document.getElementById('viz-bar');
const vizCountEl = document.getElementById('viz-count');

const scenes = {
  money:    { symbols: ['💰', '🪙', '💎', '✦'], vx: 0,   vy: 1.2 },
  career:   { symbols: ['👑', '★', '✦', '💼'],  vx: 0,   vy: -1 },
  travel:   { symbols: ['✈️', '☁️', '🌴', '✦'], vx: 1.2, vy: 0 },
  sport:    { symbols: ['⚡', '🔥', '✦', '💪'], vx: 0,   vy: -1.6 },
  property: { symbols: ['🏡', '🔑', '🌙', '✦'], vx: 0,   vy: -0.6 },
    property: { symbols: ['🏡', '🔑', '🌙', '✦'], vx: 0,   vy: -0.6 },
  love:     { symbols: ['💖', '💞', '🌹', '✦'], vx: 0,   vy: -0.8 },
  health:   { symbols: ['🌿', '🍃', '💧', '✦'], vx: 0,   vy: -0.7 },
  family:   { symbols: ['🌼', '💛', '🏠', '✦'], vx: 0,   vy: 0.7 },
  growth:   { symbols: ['📚', '💡', '🦋', '✦'], vx: 0,   vy: -1 },
  creative: { symbols: ['🎨', '🎶', '🦋', '✦'], vx: 1,   vy: 0 },
  friends:  { symbols: ['🥂', '🎀', '💫', '✦'], vx: 0,   vy: -1.1 },
  peace:    { symbols: ['🕊', '☁️', '🌙', '✦'], vx: 0.6, vy: 0 },
  custom:   { symbols: ['✦', '💖', '🌟', '🦋'], vx: 0,   vy: -0.9 }
};

const vizPhases = [
  { share: 0.15, title: 'Подыши', text: 'Сделай медленный вдох… и выдох. Ты в безопасности. Ты здесь и сейчас.' },
  { share: 0.25, title: 'Увидь', text: 'Представь, что ты уже живёшь в своей реальности. Что ты видишь вокруг? Какие цвета, какой свет?' },
  { share: 0.25, title: 'Почувствуй', text: 'Какие звуки вокруг тебя? Что чувствует тело: тепло, лёгкость, спокойствие? Побудь в этом.' },
  { share: 0.25, title: 'Твоя реальность', text: null },
  { share: 0.10, title: 'Я есть', text: 'Я есть. Я хозяйка своей жизни. Всё это уже моё.' }
];

const vizFallbackLines = [
  'Что ты делаешь прямо сейчас в своей реальности?',
  'Кто рядом с тобой и что ты чувствуешь?',
  'Как ты двигаешься и говоришь, когда всё это уже есть?'
];

let vizScene = 'money';
let vizMinutes = 5;
let vizRunning = false;
let vizFinished = false;
let vizStart = 0;
let vizDuration = 0;
let vizParticles = [];
let vizLines = [];
let vizShownKey = '';

function splitSentences(text) {
  return text.split(/(?<=[.!?…])\s+|\n+/).map(function (s) {
    return s.trim();
  }).filter(function (s) {
    return s !== '';
  });
}

function showVizCount() {
  const count = Number(localStorage.getItem('yaest-viz-count') || 0);
  vizCountEl.textContent = count > 0 ? 'Визуализаций пройдено: ' + count + ' ✦' : '';
}
showVizCount();

// выбор сцены и времени
document.querySelectorAll('[data-scene]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    vizScene = btn.dataset.scene;
    document.querySelectorAll('[data-scene]').forEach(function (b) {
      b.classList.toggle('active', b === btn);
    });
  });
});

document.querySelectorAll('[data-minutes]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    vizMinutes = Number(btn.dataset.minutes);
    document.querySelectorAll('[data-minutes]').forEach(function (b) {
      b.classList.toggle('active', b === btn);
    });
  });
});

function createParticle(initial) {
  const scene = scenes[vizScene];
  const speed = 0.6 + Math.random() * 0.8;
  const p = {
    symbol: scene.symbols[Math.floor(Math.random() * scene.symbols.length)],
    size: 16 + Math.random() * 26,
    alpha: 0.35 + Math.random() * 0.55,
    vx: scene.vx * speed,
    vy: scene.vy * speed,
    phase: Math.random() * 6.28,
    x: Math.random() * vizCanvas.width,
    y: Math.random() * vizCanvas.height
  };

  if (!initial) {
    if (scene.vy > 0) p.y = -40;
    else if (scene.vy < 0) p.y = vizCanvas.height + 40;
    else if (scene.vx > 0) p.x = -40;
  }
  return p;
}

function drawParticles(time) {
  vizCtx.clearRect(0, 0, vizCanvas.width, vizCanvas.height);

  vizParticles.forEach(function (p, i) {
    p.x += p.vx + Math.sin(time / 900 + p.phase) * 0.5;
    p.y += p.vy;

    if (p.x < -60 || p.x > vizCanvas.width + 60 || p.y < -60 || p.y > vizCanvas.height + 60) {
      vizParticles[i] = createParticle(false);
    }

    vizCtx.globalAlpha = p.alpha;
    vizCtx.font = p.size + 'px serif';
    vizCtx.fillText(p.symbol, p.x, p.y);
  });

  vizCtx.globalAlpha = 1;
}

function updateVizPhase(progress) {
  let start = 0;

  for (let i = 0; i < vizPhases.length; i++) {
    const phase = vizPhases[i];
    const end = start + phase.share;

    if (progress < end || i === vizPhases.length - 1) {
      let text = phase.text;
      let key = String(i);

      if (text === null) {
        const part = Math.min(0.999, (progress - start) / phase.share);
        const index = Math.floor(part * vizLines.length);
        text = vizLines[index];
        key = i + '-' + index;
      }

      if (key !== vizShownKey) {
        vizShownKey = key;
        vizStepEl.textContent = phase.title;
        vizTextEl.textContent = text;
        vizTextEl.classList.remove('show');
        void vizTextEl.offsetWidth;
        vizTextEl.classList.add('show');
      }
      return;
    }
    start = end;
  }
}

function vizFrame(now) {
  if (!vizRunning) return;

  const progress = Math.min(1, (now - vizStart) / vizDuration);
  vizBar.style.width = progress * 100 + '%';
  updateVizPhase(progress);
  drawParticles(now);

  if (progress >= 1 && !vizFinished) {
    vizFinished = true;
    const count = Number(localStorage.getItem('yaest-viz-count') || 0) + 1;
    localStorage.setItem('yaest-viz-count', count);
    showVizCount();
  }

  requestAnimationFrame(vizFrame);
}

function startViz() {
  vizCanvas.width = window.innerWidth;
  vizCanvas.height = window.innerHeight;

  const field = document.querySelector('[data-save="reality-' + vizScene + '"]');
  vizLines = field ? splitSentences(field.value) : [];
  if (vizLines.length === 0) vizLines = vizFallbackLines;

  const count = document.body.classList.contains('no-anim') ? 0 : 36;
  vizParticles = [];
  for (let i = 0; i < count; i++) {
    vizParticles.push(createParticle(true));
  }

  vizDuration = vizMinutes * 60 * 1000;
  vizStart = performance.now();
  vizShownKey = '';
  vizFinished = false;
  vizRunning = true;
  vizEl.hidden = false;
  requestAnimationFrame(vizFrame);
}

function stopViz() {
  vizRunning = false;
  vizEl.hidden = true;
}

document.getElementById('viz-start').addEventListener('click', startViz);
document.getElementById('viz-close').addEventListener('click', stopViz);
document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape' && !vizEl.hidden) stopViz();
});
window.addEventListener('resize', function () {
  if (vizRunning) {
    vizCanvas.width = window.innerWidth;
    vizCanvas.height = window.innerHeight;
  }
});

// ===== Часть 14. Романтизация и плейлисты =====
const ideas = [
  'Выпей чай или кофе из самой красивой чашки, как будто ты в уютном кафе.',
  'Включи мягкий свет или свечу и проведи вечер без спешки.',
  'Надень сегодня то, что тебе по-настоящему нравится, даже если ты никуда не идёшь.',
  'Сфотографируй одно красивое место на своём пути и подпиши фото.',
  'Поставь на видное место свежие цветы или красивую ветку.',
  'Собери плейлист для прогулки так, будто ты героиня фильма.',
  'Накрой стол красиво даже для обычного ужина.',
  'Напиши себе письмо из будущего: что у тебя в жизни уже есть.',
  'Прогуляйся без цели 15 минут и найди три красивые детали.',
  'Нанеси любимый аромат и скажи себе: «Я есть».',
  'Устрой себе мини-фотосессию дома в лучшем свете.',
  'Приготовь любимое блюдо и подай его как в ресторане.',
  'Выбери одну вещь в комнате и сделай её красивее: убери, поменяй, укрась.',
  'Посмотри на закат или рассвет и просто побудь там без телефона.',
  'Устрой себе долгий душ или ванну с музыкой и любимым запахом.',
  'Посиди в красивом месте с книгой или дневником.',
  'Скажи себе комплимент в зеркало вслух.',
  'Запиши одно желание в красивый блокнот и нарисуй рядом звёздочку.',
  'Съешь десерт медленно, наслаждаясь каждым кусочком.',
  'Позвони близкому человеку и скажи, за что ты ему благодарна.'
];

let lastIdea = -1;
document.getElementById('idea-btn').addEventListener('click', function () {
  let index;
  do {
    index = Math.floor(Math.random() * ideas.length);
  } while (index === lastIdea);
  lastIdea = index;
  document.getElementById('idea-text').textContent = ideas[index];
});

const services = [
  { name: 'Spotify', url: function (q) { return 'https://open.spotify.com/search/' + encodeURIComponent(q); } },
  { name: 'YouTube', url: function (q) { return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q); } },
  { name: 'Яндекс Музыка', url: function (q) { return 'https://music.yandex.ru/search?text=' + encodeURIComponent(q); } }
];

const manifPlaylists = [
  { title: 'Музыка изобилия 432 Гц', query: '432 Hz abundance manifestation music' },
  { title: 'Медитация визуализации желаний', query: 'визуализация желаний медитация' },
  { title: 'Аффирмации на деньги и изобилие', query: 'аффирмации на деньги и изобилие' },
  { title: 'Частота 528 Гц', query: '528 Hz manifestation' },
  { title: 'Бинауральные ритмы для фокуса', query: 'binaural beats manifestation' },
  { title: 'Спокойная музыка для скриптинга', query: 'ambient music for journaling' }
];

const romancePlaylists = [
  { title: 'Энергия главной героини', query: 'main character energy playlist' },
  { title: 'Романтизируй свою жизнь', query: 'romanticize your life playlist' },
  { title: 'Французское кафе и джаз', query: 'french cafe jazz' },
  { title: 'Мечтательный поп', query: 'dreamy pop playlist' },
  { title: 'Поп нулевых (Y2K)', query: '2000s pop hits playlist' },
  { title: 'Dark academia', query: 'dark academia playlist' },
  { title: 'Феи и магия (эмбиент)', query: 'fairy fantasy ambient music' }
];

function renderPlaylists(containerId, items) {
  const container = document.getElementById(containerId);

  items.forEach(function (item) {
    const row = document.createElement('div');
    row.className = 'playlist';

    const title = document.createElement('b');
    title.textContent = item.title;
    row.appendChild(title);

    const links = document.createElement('div');
    links.className = 'playlist-links';

    services.forEach(function (service) {
      const a = document.createElement('a');
      a.href = service.url(item.query);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = 'btn btn-ghost mini';
      a.textContent = service.name;
      links.appendChild(a);
    });

    row.appendChild(links);
    container.appendChild(row);
  });
}

renderPlaylists('playlists-manif', manifPlaylists);
renderPlaylists('playlists-romance', romancePlaylists);

// --- ссылки на плейлисты: превращаем в плеер внутри приложения ---
function getEmbedUrl(link) {
  let u;
  try {
    u = new URL(link);
  } catch (error) {
    return null;
  }

  const host = u.hostname.replace('www.', '');
  const safeId = /^[A-Za-z0-9_-]+$/;

  if (host === 'open.spotify.com') {
    const m = u.pathname.match(/\/(playlist|album|track|episode|show|artist)\/([A-Za-z0-9]+)/);
    if (m) return 'https://open.spotify.com/embed/' + m[1] + '/' + m[2];
  }

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
    const list = u.searchParams.get('list');
    const video = u.searchParams.get('v');
    if (list && safeId.test(list)) return 'https://www.youtube-nocookie.com/embed/videoseries?list=' + list;
    if (video && safeId.test(video)) return 'https://www.youtube-nocookie.com/embed/' + video;
  }

  if (host === 'youtu.be') {
    const id = u.pathname.slice(1);
    if (safeId.test(id)) return 'https://www.youtube-nocookie.com/embed/' + id;
  }

  return null;
}

function createPlaylistRow(title, url, onDelete) {
  const row = document.createElement('div');
  row.className = 'playlist';

  const heading = document.createElement('b');
  heading.textContent = title;
  row.appendChild(heading);

  const links = document.createElement('div');
  links.className = 'playlist-links';

  const embedUrl = getEmbedUrl(url);
  let frameBox = null;

  if (embedUrl) {
    const listen = document.createElement('button');
    listen.type = 'button';
    listen.className = 'btn mini';
    listen.textContent = '▶ Слушать здесь';
    listen.addEventListener('click', function () {
      if (frameBox) {
        frameBox.remove();
        frameBox = null;
        listen.textContent = '▶ Слушать здесь';
        return;
      }

      frameBox = document.createElement('div');
      frameBox.className = 'embed-box';

      const frame = document.createElement('iframe');
      frame.src = embedUrl;
      frame.loading = 'lazy';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.setAttribute('allowfullscreen', '');
      frame.className = embedUrl.indexOf('spotify') !== -1 ? 'embed-spotify' : 'embed-video';

      frameBox.appendChild(frame);
      row.appendChild(frameBox);
      listen.textContent = '✕ Скрыть плеер';
    });
    links.appendChild(listen);
  }

  const open = document.createElement('a');
  open.href = url;
  open.target = '_blank';
  open.rel = 'noopener noreferrer';
  open.className = 'btn btn-ghost mini';
  open.textContent = embedUrl ? 'Открыть в сервисе' : '▶ Открыть';
  links.appendChild(open);

  if (onDelete) {
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn-ghost mini';
    del.textContent = '✕';
    del.setAttribute('aria-label', 'Удалить плейлист');
    del.addEventListener('click', onDelete);
    links.appendChild(del);
  }

  row.appendChild(links);
  return row;
}

// --- подборки от разработчика: впиши свои ссылки ---
const featuredLinks = [
  // { title: 'Название подборки', url: 'https://open.spotify.com/playlist/...' },
  // { title: 'Медитация', url: 'https://www.youtube.com/playlist?list=...' }
];

const featuredCard = document.getElementById('featured-card');
const featuredEl = document.getElementById('featured-embeds');
featuredLinks.forEach(function (item) {
  featuredEl.appendChild(createPlaylistRow(item.title, item.url, null));
});
featuredCard.hidden = featuredLinks.length === 0;

// --- мои плейлисты ---
const myPlaylistsEl = document.getElementById('my-playlists');
let myPlaylists = [];
try {
  myPlaylists = JSON.parse(localStorage.getItem('yaest-my-playlists') || '[]');
} catch (error) {
  myPlaylists = [];
}

function isValidUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch (error) {
    return false;
  }
}

function renderMyPlaylists() {
  myPlaylistsEl.innerHTML = '';

  myPlaylists.forEach(function (item, index) {
    myPlaylistsEl.appendChild(createPlaylistRow(item.name, item.url, function () {
      myPlaylists.splice(index, 1);
      localStorage.setItem('yaest-my-playlists', JSON.stringify(myPlaylists));
      renderMyPlaylists();
    }));
  });
}

document.getElementById('pl-add').addEventListener('click', function () {
  const nameInput = document.getElementById('pl-name');
  const urlInput = document.getElementById('pl-url');
  const name = nameInput.value.trim();
  const url = urlInput.value.trim();

  if (!name || !isValidUrl(url)) {
    alert('Напиши название и вставь ссылку, которая начинается с https://');
    return;
  }

  myPlaylists.push({ name: name, url: url });
  localStorage.setItem('yaest-my-playlists', JSON.stringify(myPlaylists));
  nameInput.value = '';
  urlInput.value = '';
  renderMyPlaylists();
});

renderMyPlaylists();

// ===== Часть 15. Быстрые цвета и меню =====
const quickColors = [
  { name: 'Diva Pink', value: '#F45AA5' },
  { name: 'Hot Pink', value: '#FF2E93' },
  { name: 'Baby Pink', value: '#FFD1E8' },
  { name: 'Cherry', value: '#D81B60' },
  { name: 'Burgundy', value: '#8B174A' },
  { name: 'Orchid', value: '#C026D3' },
  { name: 'Lilac', value: '#C8A2FF' },
  { name: 'Violet', value: '#7137A8' },
  { name: 'Periwinkle', value: '#7C5CFF' },
  { name: 'Baby Blue', value: '#8FD3FF' },
  { name: 'Turquoise', value: '#65D6CE' },
  { name: 'Lime', value: '#B6FF3B' },
  { name: 'Gold', value: '#FFD166' },
  { name: 'Silver', value: '#D9D9E3' }
];

let paintTarget = 'main';

document.querySelectorAll('[data-paint]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    paintTarget = btn.dataset.paint;
    document.querySelectorAll('[data-paint]').forEach(function (b) {
      b.classList.toggle('active', b === btn);
    });
  });
});

const swatchesEl = document.getElementById('swatches');
quickColors.forEach(function (color) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'swatch-btn';
  btn.style.background = color.value;
  btn.title = color.name;
  btn.setAttribute('aria-label', color.name);
  btn.addEventListener('click', function () {
    const input = paintTarget === 'main' ? accentInput : accent2Input;
    input.value = color.value;
    onColorChange();
  });
  swatchesEl.appendChild(btn);
});

// меню прокручивается к активному пункту
function scrollNavToActive() {
  const id = location.hash.slice(1) || 'home';
  const link = document.querySelector('.bottom-nav a[data-nav="' + id + '"]');
  if (link) link.scrollIntoView({ inline: 'center', block: 'nearest' });
}
window.addEventListener('hashchange', scrollNavToActive);
scrollNavToActive();

// ===== Часть 16. Кнопка установки =====
let installPrompt = null;
const installBtn = document.getElementById('install-btn');

window.addEventListener('beforeinstallprompt', function (event) {
  event.preventDefault();
  installPrompt = event;
  installBtn.hidden = false;
});

installBtn.addEventListener('click', function () {
  if (!installPrompt) return;
  installPrompt.prompt();
  installPrompt.userChoice.then(function () {
    installPrompt = null;
    installBtn.hidden = true;
  });
});

window.addEventListener('appinstalled', function () {
  installBtn.hidden = true;
  showToast('Приложение установлено ✦');
});

// ===== Часть 17. Плеер со своей музыкой =====
// Свои файлы: положи mp3 в папку music и впиши сюда
const ownTracks = [
  // { title: 'Название трека', file: 'music/moy-trek.mp3' },
];

const audioEl = document.getElementById('player-audio');
const playerTitle = document.getElementById('player-title');
const trackListEl = document.getElementById('track-list');
const trackInput = document.getElementById('track-input');

let tracks = ownTracks.map(function (t) {
  return { title: t.title, src: t.file };
});
let trackIndex = -1;

function renderTracks() {
  trackListEl.innerHTML = '';

  if (tracks.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'hint';
    empty.textContent = 'Пока нет треков. Добавь свои с устройства.';
    trackListEl.appendChild(empty);
    return;
  }

  tracks.forEach(function (track, index) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'track' + (index === trackIndex ? ' active' : '');
    btn.textContent = (index === trackIndex ? '▶ ' : '♪ ') + track.title;
    btn.addEventListener('click', function () {
      playTrack(index);
    });
    trackListEl.appendChild(btn);
  });
}

function playTrack(index) {
  if (tracks.length === 0) return;
  trackIndex = (index + tracks.length) % tracks.length;
  audioEl.src = tracks[trackIndex].src;
  playerTitle.textContent = tracks[trackIndex].title;
  audioEl.play().catch(function () {});
  renderTracks();
}

audioEl.addEventListener('ended', function () {
  playTrack(trackIndex + 1);
});
document.getElementById('player-next').addEventListener('click', function () {
  playTrack(trackIndex + 1);
});
document.getElementById('player-prev').addEventListener('click', function () {
  playTrack(trackIndex - 1);
});

trackInput.addEventListener('change', function () {
  Array.from(trackInput.files).forEach(function (file) {
    tracks.push({
      title: file.name.replace(/\.[^.]+$/, ''),
      src: URL.createObjectURL(file)
    });
  });
  trackInput.value = '';
  renderTracks();
});

renderTracks();
// ===== Часть 18. Поделиться, карточка-аффирмация, поддержка =====

// Сюда впиши ссылку, где тебя можно поблагодарить (Boosty, банковская ссылка и т. д.).
// Пока строка пустая, карточка «Поддержать» скрыта.
const SUPPORT_URL = '';

const supportCard = document.getElementById('support-card');
const supportBtn = document.getElementById('support-btn');
if (isValidUrl(SUPPORT_URL)) {
  supportBtn.href = SUPPORT_URL;
  supportCard.hidden = false;
}

// --- поделиться приложением ---
document.getElementById('share-app').addEventListener('click', function () {
  const data = {
    title: 'Я есть',
    text: 'Приложение для манифестации и жизни из желаемого состояния ✦',
    url: location.href.split('#')[0]
  };

  if (navigator.share) {
    navigator.share(data).catch(function () {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(data.url).then(function () {
      showToast('Ссылка скопирована ✦');
    });
  } else {
    showToast(data.url);
  }
});

// --- карточка-аффирмация ---
const cardTextEl = document.getElementById('card-text');
const cardPreview = document.getElementById('card-preview');
const cardActions = document.getElementById('card-actions');
const cardDownload = document.getElementById('card-download');
let cardCanvas = null;

function wrapText(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';

  words.forEach(function (word) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });

  if (line) lines.push(line);
  return lines;
}

function drawCard() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');

  // цвета берём из текущей темы
  const css = getComputedStyle(document.body);
  const bg1 = css.getPropertyValue('--bg-1').trim() || '#171522';
  const bg2 = css.getPropertyValue('--bg-2').trim() || '#2a1442';
  const accent = css.getPropertyValue('--accent').trim() || '#F45AA5';
  const accent2 = css.getPropertyValue('--accent-2').trim() || '#65D6CE';
  const font = css.getPropertyValue('--font-title').trim() || 'cursive';

  const gradient = ctx.createLinearGradient(0, 0, 1080, 1920);
  gradient.addColorStop(0, bg1);
  gradient.addColorStop(1, bg2);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1080, 1920);

  // свечение
  const glow = ctx.createRadialGradient(540, 860, 50, 540, 860, 800);
  glow.addColorStop(0, accent);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1920);

  // блёстки
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 46; i++) {
    ctx.globalAlpha = 0.25 + Math.random() * 0.6;
    ctx.fillStyle = i % 3 === 0 ? accent2 : '#ffffff';
    ctx.font = (18 + Math.random() * 40) + 'px serif';
    ctx.fillText('✦', Math.random() * 1080, Math.random() * 1920);
  }
  ctx.globalAlpha = 1;

  // рамка
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.8;
  ctx.strokeRect(60, 60, 960, 1800);
  ctx.globalAlpha = 1;

  // текст: уменьшаем шрифт, пока всё не поместится
  const text = cardTextEl.value.trim() || 'Я есть';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = accent;
  ctx.shadowBlur = 30;

  let size = 130;
  let lines = [];
  while (size > 50) {
    ctx.font = size + 'px ' + font;
    lines = wrapText(ctx, text, 800);
    if (lines.length * size * 1.35 < 1000) break;
    size -= 6;
  }

  const lineHeight = size * 1.35;
  const startY = 860 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach(function (line, i) {
    ctx.fillText(line, 540, startY + i * lineHeight);
  });

  // подпись
  ctx.shadowBlur = 0;
  ctx.fillStyle = accent2;
  ctx.font = '56px ' + font;
  ctx.fillText('Я есть ✦', 540, 1740);

  return canvas;
}

document.getElementById('card-make').addEventListener('click', function () {
  const draw = function () {
    cardCanvas = drawCard();
    const url = cardCanvas.toDataURL('image/png');
    cardPreview.src = url;
    cardPreview.hidden = false;
    cardDownload.href = url;
    cardActions.hidden = false;
  };

  // ждём загрузки шрифтов, чтобы картинка была красивой
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(draw);
  } else {
    draw();
  }
});

document.getElementById('card-share').addEventListener('click', function () {
  if (!cardCanvas) return;

  cardCanvas.toBlob(function (blob) {
    const file = new File([blob], 'ya-est-affirmation.png', { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'Я есть' }).catch(function () {});
    } else {
      showToast('Нажми «Скачать», чтобы сохранить картинку ✦');
    }
  });
});

// --- подсказка по установке ---
const installHint = document.getElementById('install-hint');
const userAgent = navigator.userAgent;

if (window.matchMedia('(display-mode: standalone)').matches) {
  installHint.textContent = 'Приложение уже установлено ✦';
} else if (/Telegram|Instagram|FBAN|FBAV|; wv\)/i.test(userAgent)) {
  installHint.textContent = 'Ты открыла приложение внутри другого приложения. Скопируй ссылку и открой её в Chrome, тогда появится установка.';
} else if (/OPR\/|Opera|UCBrowser|MiuiBrowser|PHX/i.test(userAgent)) {
  installHint.textContent = 'Похоже, это не Chrome. Не все браузеры умеют устанавливать приложения: открой ссылку в Chrome.';
}

// ===== Часть 19. Ежедневный сброс и счётчики =====
// Поля с пометкой data-daily очищаются каждый новый день
if (localStorage.getItem('yaest-daily-day') !== today) {
  document.querySelectorAll('[data-daily]').forEach(function (el) {
    if (el.type === 'checkbox') {
      el.checked = false;
      localStorage.setItem('yaest-' + el.dataset.save, false);
    } else {
      el.value = '';
      localStorage.setItem('yaest-' + el.dataset.save, '');
    }
  });
  localStorage.setItem('yaest-daily-day', today);
}

// Счётчики (кнопка +1, сбрасываются каждый день)
document.querySelectorAll('[data-counter]').forEach(function (btn) {
  const name = btn.dataset.counter;
  const valueEl = document.querySelector('[data-counter-value="' + name + '"]');
  const resetBtn = document.querySelector('[data-counter-reset="' + name + '"]');
  const key = 'yaest-counter-' + name;
  const dayKey = key + '-day';

  if (localStorage.getItem(dayKey) !== today) {
    localStorage.setItem(key, 0);
    localStorage.setItem(dayKey, today);
  }

  function show() {
    valueEl.textContent = localStorage.getItem(key) || 0;
  }

  btn.addEventListener('click', function () {
    localStorage.setItem(key, Number(localStorage.getItem(key) || 0) + 1);
    show();
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      localStorage.setItem(key, 0);
      show();
    });
  }

  show();
});

// ===== Часть 20. Журнал денежных радостей =====
const mlogInput = document.getElementById('mlog-text');
const mlogList = document.getElementById('mlog-list');
let moneyLog = [];
try {
  moneyLog = JSON.parse(localStorage.getItem('yaest-money-log') || '[]');
} catch (error) {
  moneyLog = [];
}

function saveMoneyLog() {
  localStorage.setItem('yaest-money-log', JSON.stringify(moneyLog));
}

function renderMoneyLog() {
  mlogList.innerHTML = '';

  moneyLog.forEach(function (item, index) {
    const li = document.createElement('li');

    const date = document.createElement('small');
    date.textContent = item.date;

    const text = document.createElement('span');
    text.textContent = item.text;

    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = '✕';
    del.setAttribute('aria-label', 'Удалить запись');
    del.addEventListener('click', function () {
      moneyLog.splice(index, 1);
      saveMoneyLog();
      renderMoneyLog();
    });

    li.append(date, text, del);
    mlogList.appendChild(li);
  });
}

document.getElementById('mlog-add').addEventListener('click', function () {
  const text = mlogInput.value.trim();
  if (!text) return;

  moneyLog.unshift({ date: today, text: text });
  moneyLog = moneyLog.slice(0, 100);
  saveMoneyLog();
  mlogInput.value = '';
  renderMoneyLog();
});

renderMoneyLog();