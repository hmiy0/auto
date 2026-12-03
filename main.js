'use strict';

// Google Apps Script: deploy as web app and supply the public /exec URL.
// Google Forms: use a prefilled viewform URL with CAR, WINDOW, PURPOSE and REQUEST_ID
// placeholders in the respective entry.<id> parameter values; %7B…%7D also works.
const FORM_URL = 'https://script.google.com/macros/s/AKfycbyLaAdAHH09S-gtBqb-v_EaDqok06_BPuishODt4wPgKV3gTE-a8Ll2PB3GD3q4PS5v/exec';

const menuToggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('primary-nav');
const filters = [...document.querySelectorAll('.filter')];
const catalogCards = [...document.querySelectorAll('.card')];
const count = document.getElementById('catalog-count');
const form = document.getElementById('visit-form');
const feedback = document.getElementById('form-feedback');

function setMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menuToggle.focus();
  }
});
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(other => {
    other.setAttribute('aria-pressed', String(other === button));
    other.classList.toggle('active', other === button);
  });
  const active = button.dataset.filter;
  catalogCards.forEach(card => { card.hidden = active !== 'all' && active !== card.dataset.body; });
  count.textContent = 'Показано: ' + catalogCards.filter(card => !card.hidden).length + ' из ' + catalogCards.length;
}));
document.querySelectorAll('[data-car]').forEach(link => link.addEventListener('click', () => {
  form.elements.car.value = link.dataset.car;
  form.elements.purpose.value = 'Осмотр автомобиля';
  feedback.hidden = true;
}));
function requestId() {
  const values = crypto.getRandomValues(new Uint8Array(4));
  return 'MA-' + Array.from(values, b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}
function show(message) {
  feedback.textContent = message;
  feedback.hidden = false;
}
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  if (FORM_URL === 'GOOGLE_FORM_URL_PENDING') {
    show('Заявка не отправлена: адрес приёма ещё не подключён.');
    return;
  }
  let url;
  try { url = new URL(FORM_URL); }
  catch { show('Заявка не отправлена: неверный адрес приёма.'); return; }
  if (url.protocol !== 'https:') { show('Заявка не отправлена: требуется защищённый адрес формы.'); return; }
  if (!form.elements.request_id.value) form.elements.request_id.value = requestId();
  if (url.hostname === 'docs.google.com' && url.pathname.includes('/forms/') && url.pathname.endsWith('/viewform')) {
    const values = {CAR: form.elements.car.value, WINDOW: form.elements.window.value, PURPOSE: form.elements.purpose.value, REQUEST_ID: form.elements.request_id.value};
    for (const [k,v] of url.searchParams.entries()) {
      const match = v.match(/^\{?(CAR|WINDOW|PURPOSE|REQUEST_ID)\}?$/);
      if (match) url.searchParams.set(k, values[match[1]]);
    }
    show('Открываю Google Форму. Чтобы записать заявку, нажмите «Отправить» в ней.');
    window.location.assign(url.href);
  } else {
    form.action = url.href;
    form.method = 'POST';
    show('Отправляю. Результат покажет страница приёма.');
    HTMLFormElement.prototype.submit.call(form);
  }
});
