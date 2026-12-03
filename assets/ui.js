(function () {
  var root = document.documentElement;
  root.classList.add('js');
  try { var t = localStorage.getItem('theme'); if (t) root.dataset.theme = t; } catch (e) {}
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    if (b.id === 'theme') {
      var n = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = n;
      try { localStorage.setItem('theme', n); } catch (e) {}
    }
    if (b.id === 'menu') b.setAttribute('aria-expanded', document.getElementById('nav').classList.toggle('open'));
    if (b.dataset.confirm && !confirm(b.dataset.confirm)) ev.preventDefault();
  });
})();
document.addEventListener('error', function (ev) {
  if (ev.target.closest && ev.target.closest('.logo')) ev.target.remove();
}, true);
// time-of-day greeting; re-applied whenever the header is redrawn
(function () {
  function greet() {
    var h = new Date().getHours();
    var text = h >= 5 && h < 12 ? '☀️ Good morning' : h >= 12 && h < 17 ? '👋 Good afternoon' : '🌙 Good evening';
    var el = document.querySelector('[data-greet]');
    if (el && el.textContent !== text) el.textContent = text;
  }
  document.addEventListener('DOMContentLoaded', function () {
    greet();
    var top = document.getElementById('top');
    if (top) new MutationObserver(greet).observe(top, { childList: true, subtree: true });
  });
})();
