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

if (!SpeechRecognition) {
  micButtons.forEach(function (btn) {
    btn.style.display = 'none';
  });
} else {
  micButtons.forEach(function (btn) {
    let recognition = null;

    btn.addEventListener('click', function () {
      if (recognition) {
        recognition.stop();
        return;
      }

      const target = document.getElementById(btn.dataset.mic);
      recognition = new SpeechRecognition();
      recognition.lang = 'ru-RU';
      recognition.continuous = true;
      recognition.interimResults = false;

      recognition.onresult = function (event) {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            const text = event.results[i][0].transcript.trim();
            target.value = target.value ? target.value + ' ' + text : text;
            target.dispatchEvent(new Event('input'));
          }
        }
      };

      recognition.onerror = function (event) {
        if (event.error === 'not-allowed') {
          alert('Разреши доступ к микрофону в браузере, чтобы говорить вместо печати.');
        }
        btn.classList.remove('listening');
        recognition = null;
      };

      recognition.onend = function () {
        btn.classList.remove('listening');
        recognition = null;
      };

      btn.classList.add('listening');
      recognition.start();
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
  { key: 'reality-property', title: '🏡 Имущество' }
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
  navigator.serviceWorker.register('sw.js');
}