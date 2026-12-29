// Dibuja lo que manda la extensión. Todo entra como texto: nada de lo que escriba Claude se ejecuta.
const vscode = acquireVsCodeApi();
const $ = (id) => document.getElementById(id);
const nodo = (etiqueta, clase, ...hijos) => {
  const n = document.createElement(etiqueta);
  if (clase) n.className = clase;
  n.append(...hijos);
  return n;
};

const barra = ({ nombre, valor, zona, texto }) => {
  const medidor = nodo('div', 'medidor', nodo('i'));
  medidor.firstChild.style.width = `${valor}%`;
  medidor.setAttribute('role', 'img');
  medidor.setAttribute('aria-label', `${nombre}: ${valor} de 100`);
  return nodo('div', `cuadro barra ${zona}`, nodo('small', '', nombre), nodo('b', '', `${valor}%, ${texto}`), medidor);
};

const signo = (n) => (n > 0 ? `+${n}` : `${n}`);
const movio = (h) => ['vibecodeo', 'criterio'].filter((b) => h[b]).map((b) => `${b} ${signo(h[b])}`).join(', ') || 'no movió nada';

const pintarObjetivo = (o) => {
  $('resumen-objetivo').textContent = o ? `Para: ${o.paraQuien}` : 'Todavía vacío';
  $('objetivo').replaceChildren(...(o ? [
    nodo('p', 'grande', o.que),
    nodo('h3', '', 'Está listo cuando'),
    nodo('ul', '', ...o.listoCuando.map((x) => nodo('li', '', x))),
    nodo('p', 'tenue', `Sale de lo que escribiste: «${o.frase}»`),
  ] : [nodo('p', 'tenue', 'Se llena solo cuando le cuentas a Claude qué quieres, para quién y cómo se sabe que está listo.')]));
};

const pintarHistoria = (historia) => {
  $('resumen-historia').textContent = historia.length ? `${historia.length} ${historia.length === 1 ? 'mensaje' : 'mensajes'}, el último arriba` : 'Todavía no hay mensajes';
  $('historia').replaceChildren(...(historia.length ? historia.map((h) => nodo('li', '',
    nodo('div', 'linea', nodo('b', '', h.nombre), nodo('span', '', movio(h))),
    nodo('q', '', h.frase), nodo('p', 'tenue', h.porque))) : [nodo('li', 'tenue', 'Cada mensaje tuyo aparece acá, con la frase que lo explica.')]));
};

window.addEventListener('message', ({ data }) => {
  $('barras').replaceChildren(...data.barras.map(barra));
  pintarObjetivo(data.objetivo);
  pintarHistoria(data.historia);
});
for (const id of ['chat', 'reiniciar']) $(id).addEventListener('click', () => vscode.postMessage({ hacer: id }));
vscode.postMessage({ hacer: 'listo' });
