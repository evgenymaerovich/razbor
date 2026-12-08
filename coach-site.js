const mastheadToggle = document.querySelector('.masthead-toggle');
const mastheadNav = document.getElementById('masthead-nav');

function setMastheadOpen(open) {
  mastheadToggle.setAttribute('aria-expanded', String(open));
}

mastheadToggle.addEventListener('click', () => {
  setMastheadOpen(mastheadToggle.getAttribute('aria-expanded') !== 'true');
});
mastheadNav.addEventListener('click', event => {
  if (event.target.closest('a')) setMastheadOpen(false);
});
document.addEventListener('click', event => {
  if (!event.target.closest('.masthead')) setMastheadOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || mastheadToggle.getAttribute('aria-expanded') !== 'true') return;
  setMastheadOpen(false);
  mastheadToggle.focus();
});

const track = document.querySelector('.em-track');
const slides = [...track.querySelectorAll('.em-slide')];
const arrows = [...document.querySelectorAll('.em-arrow')];
const dialog = document.querySelector('#emLb');
const dialogImage = dialog.querySelector('img');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function syncArrows() {
  arrows[0].disabled = track.scrollLeft < 2;
  arrows[1].disabled = track.scrollWidth - track.clientWidth - track.scrollLeft < 2;
}

arrows.forEach(arrow => {
  arrow.addEventListener('click', () => {
    const step = slides[1].offsetLeft - slides[0].offsetLeft;
    track.scrollBy({
      left: step * Number(arrow.dataset.dir),
      behavior: reducedMotion.matches ? 'instant' : 'smooth'
    });
  });
});
track.addEventListener('scroll', syncArrows, { passive: true });
new ResizeObserver(syncArrows).observe(track);
syncArrows();

slides.forEach((slide, index) => {
  slide.setAttribute('aria-label', 'Увеличить отзыв ' + (index + 1));
  slide.addEventListener('click', () => {
    dialogImage.src = slide.querySelector('img').src;
    dialog.showModal();
  });
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

const questionnaire = document.getElementById('anketa');
const application = questionnaire.querySelector('form');
const questionSteps = [...application.querySelectorAll('.em-q__step')];
const questionnaireBody = application.querySelector('.em-q__body');
const questionBack = application.querySelector('#emBack');
const questionNext = application.querySelector('#emNext');
const questionName = application.querySelector('#emStepName');
const deliveryError = application.querySelector('.em-delivery-error');
const applicationEndpoint = application.dataset.applicationEndpoint;
let sendingApplication = false;
let submissionId;
let currentQuestionStep = 0;

if (applicationEndpoint) {
  application.querySelector('#emQTitle').textContent = 'Запись на диагностику';
  application.querySelector('.em-done__t').textContent = 'Заявка отправлена';
  application.querySelector('.em-done__p').textContent = 'Спасибо! Я напишу тебе в выбранный мессенджер и предложу время для встречи.';
}

function showQuestionStep(index) {
  currentQuestionStep = index;
  questionSteps.forEach((step, i) => { step.hidden = i !== index; });
  questionName.textContent = questionSteps[index].dataset.name;
  application.querySelector('#emStepNum').textContent = `Шаг ${index + 1} из ${questionSteps.length}`;
  application.querySelector('#emFill').style.width = `${100 * (index + 1) / questionSteps.length}%`;
  questionBack.hidden = index === 0;
  questionNext.textContent = index === questionSteps.length - 1 && applicationEndpoint ? 'Отправить заявку' : 'Далее';
  if (index === questionSteps.length - 1 && !applicationEndpoint) questionNext.textContent = 'Завершить проверку';
  deliveryError.hidden = true;
  questionnaireBody.scrollTop = 0;
  if (questionnaire.classList.contains('is-page-form')) {
    window.scrollTo({top: 0, behavior: 'instant'});
    questionName.focus({preventScroll: true});
  } else {
    questionName.focus();
  }
}

function markQuestionError(field, invalid) {
  field.classList.toggle('is-bad', invalid);
  for (const input of field.querySelectorAll('input, textarea')) {
    if (invalid) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
}

function validateQuestionStep(step) {
  let firstInvalid;
  const answers = new FormData(application);
  for (const field of step.querySelectorAll('[data-req]')) {
    const control = field.querySelector('input, textarea');
    const value = String(answers.get(control.name) ?? '').trim();
    let valid = Boolean(value);
    if (field.dataset.check === 'phone') valid = /^\+?[\d\s().-]+$/.test(value) && /^\d{10,15}$/.test(value.replace(/\D/g, ''));
    if (control.name === 'request') valid = value.length >= 10;
    markQuestionError(field, !valid);
    if (!valid && !firstInvalid) firstInvalid = control;
  }
  if (firstInvalid) {
    firstInvalid.closest('.em-f').scrollIntoView({block: 'nearest'});
    firstInvalid.focus({preventScroll: true});
  }
  return !firstInvalid;
}

const compactQuestionnaire = window.matchMedia('(max-width: 639px), (pointer: coarse)');
let questionnaireTrigger;
let landingScroll = 0;

const phoneInput = document.getElementById('emPhone');
const phoneViewport = window.visualViewport;

function revealPhoneInput() {
  if (document.activeElement !== phoneInput || !questionnaire.classList.contains('is-page-form')) return;
  const coveredHeight = Math.max(0, document.documentElement.clientHeight - (phoneViewport?.height ?? window.innerHeight));
  questionnaire.style.setProperty('--phone-keyboard-space', `${coveredHeight + 112}px`);

  const visibleTop = phoneViewport?.offsetTop ?? 0;
  const field = phoneInput.closest('.em-f').getBoundingClientRect();
  const safeBottom = visibleTop + (phoneViewport?.height ?? window.innerHeight) - 96;
  if (field.bottom > safeBottom) {
    window.scrollBy({top: Math.max(0, field.top - visibleTop - 48), behavior: 'instant'});
  }
}

phoneInput.addEventListener('focus', () => requestAnimationFrame(revealPhoneInput));
phoneInput.addEventListener('blur', () => questionnaire.style.removeProperty('--phone-keyboard-space'));
phoneViewport?.addEventListener('resize', revealPhoneInput);

questionnaire.addEventListener('close', () => {
  if (!questionnaire.classList.contains('is-page-form')) return;
  questionnaire.classList.remove('is-page-form');
  window.scrollTo({top: landingScroll, behavior: 'instant'});
  questionnaireTrigger?.focus({preventScroll: true});
});

for (const link of document.querySelectorAll('[data-questionnaire]')) {
  link.addEventListener('click', event => {
    event.preventDefault();
    if (compactQuestionnaire.matches) {
      landingScroll = window.scrollY;
      questionnaireTrigger = link;
      questionnaire.classList.add('is-page-form');
      questionnaire.show();
    } else {
      questionnaire.showModal();
    }
    if (application.classList.contains('is-done')) {
      application.reset();
      application.classList.remove('is-done');
      showQuestionStep(0);
      return;
    }
    showQuestionStep(currentQuestionStep);
  });
}

for (const button of questionnaire.querySelectorAll('[data-em-close]')) {
  button.addEventListener('click', () => { if (!sendingApplication) questionnaire.close(); });
}
questionnaire.addEventListener('click', event => {
  if (event.target === questionnaire && !sendingApplication) questionnaire.close();
});
application.addEventListener('input', event => {
  const field = event.target.closest('.em-f.is-bad');
  if (field) markQuestionError(field, false);
});
questionBack.addEventListener('click', () => showQuestionStep(currentQuestionStep - 1));

application.addEventListener('submit', async event => {
  event.preventDefault();
  if (sendingApplication || !validateQuestionStep(questionSteps[currentQuestionStep])) return;
  if (currentQuestionStep < questionSteps.length - 1) {
    showQuestionStep(currentQuestionStep + 1);
    return;
  }
  if (applicationEndpoint && !(await deliverApplication())) return;
  submissionId = undefined;
  application.classList.add('is-done');
  application.querySelector('.em-done__t').focus();
});

questionnaire.addEventListener('cancel', event => {
  if (sendingApplication) event.preventDefault();
});

async function deliverApplication() {
  const fields = new FormData(application);
  const payload = Object.fromEntries(fields);
  payload.submissionId = submissionId ??= crypto.randomUUID();
  payload.formVersion = 'coaching-v1';
  payload.consent = fields.get('consent') === 'yes';
  deliveryError.hidden = true;
  sendingApplication = true;
  questionNext.disabled = true;
  questionBack.disabled = true;
  questionNext.textContent = 'Отправляем…';
  application.setAttribute('aria-busy', 'true');

  try {
    const response = await fetch(applicationEndpoint, {
      method: 'POST',
      credentials: 'omit',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000),
    });
    if (response.ok && (await response.json()).ok === true) return true;
  } catch { /* The form stays filled so the visitor can retry. */ }
  finally {
    sendingApplication = false;
    questionNext.disabled = false;
    questionBack.disabled = false;
    questionNext.textContent = 'Отправить заявку';
    application.removeAttribute('aria-busy');
  }
  deliveryError.textContent = 'Не удалось подтвердить отправку заявки. Проверь подключение и попробуй ещё раз.';
  deliveryError.hidden = false;
  if (questionnaire.classList.contains('is-page-form')) deliveryError.scrollIntoView({block: 'center'});
  else questionnaireBody.scrollTop = 0;
  return false;
}
