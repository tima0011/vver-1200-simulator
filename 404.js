(function () {
  var pathEl = document.getElementById('requestedPath');
  var fullPath = (window.location.pathname || '/') + (window.location.search || '') + (window.location.hash || '');
  if (pathEl) pathEl.textContent = fullPath;

  // При вложенном несуществующем пути на HTTP-хостинге корректируем переход на корень сайта
  if (window.location.protocol !== 'file:' && !/\/404\.html$/i.test(window.location.pathname || '')) {
    var rootIndex = '/index.html';
    var brandLink = document.getElementById('brandHomeLink');
    var homeLink = document.getElementById('btnGoHome');
    var simLink = document.getElementById('btnGoSim');
    if (brandLink) brandLink.setAttribute('href', rootIndex);
    if (homeLink) homeLink.setAttribute('href', rootIndex);
    if (simLink) simLink.setAttribute('href', rootIndex + '#systems');
  }
})();
