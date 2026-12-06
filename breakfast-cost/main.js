const cv = document.getElementById('c'), g = cv.getContext('2d');
const film = await import('./film.js');
window.DUR = film.DUR; window.EV = film.events(); window.TEXTS = () => []; window.SHOTS = film.SHOTS;
window.render = t => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; film.render(g, t); };
window.READY = true;
