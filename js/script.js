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