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
