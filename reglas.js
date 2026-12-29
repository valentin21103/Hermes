// Las reglas de Hermes, sin pantalla ni archivos. Claude clasifica; los números salen de acá.
// Las dos arrancan en 0: sin mensajes no hay nada que juzgar.
const ARRANQUE = { vibecodeo: 0, criterio: 0 };
const MENSAJES_GUARDADOS = 30;

// Cuánto mueve cada clase de mensaje. Es lo único que hay que tocar para cambiar los pesos.
// Ninguno pasa de 10, para que las barras se muevan de a poco.
// El orden importa: si un mensaje entra en dos, vale la que está primero.
const TIPOS = {
  'corrige-a-la-ia': { nombre: 'Corrigió a la IA', vibecodeo: -10, criterio: 10, ayuda: 'Marca un error de la IA o le cambia el rumbo' },
  'decide-con-motivo': { nombre: 'Decidió con un motivo', vibecodeo: -8, criterio: 8, ayuda: 'Elige o pide algo y dice por qué' },
  'explica-con-sus-palabras': { nombre: 'Lo explicó con sus palabras', vibecodeo: -8, criterio: 8, ayuda: 'Cuenta cómo entiende que funciona' },
  'define-la-tarea': { nombre: 'Definió la tarea', vibecodeo: -6, criterio: 6, ayuda: 'Dice qué quiere y además le pone límites o cómo se sabe que está listo' },
  pregunta: { nombre: 'Preguntó', vibecodeo: -4, criterio: 4, ayuda: 'Pregunta para entender o para comparar' },
  'pide-sin-explicar': { nombre: 'Pidió sin explicar', vibecodeo: 5, criterio: 0, ayuda: 'Pide que se haga algo, sin decir para qué, con qué límites ni cuándo está listo' },
  'acepta-sin-mirar': { nombre: 'Aceptó sin mirar', vibecodeo: 10, criterio: -5, ayuda: 'Aprueba o delega sin decir nada propio: «dale», «sí a todo», «como tú digas»' },
  otro: { nombre: 'Otra cosa', vibecodeo: 0, criterio: 0, ayuda: 'Saludos y todo lo que no entra en las demás' },
};

// ── Lo que se le pide a Claude (JSON Schema). La misma descripción sirve para controlar ──
const texto = (description, maxLength, minLength = 1) => ({ type: 'string', minLength, maxLength, description });
const FRASE = texto('Copia textual, sin cambiar nada, de lo que escribió la persona y lo demuestra', 400);
const objeto = (properties) => ({ type: 'object', additionalProperties: false, properties, required: Object.keys(properties) });
const MENSAJE = objeto({
  tipo: { type: 'string', enum: Object.keys(TIPOS), description: `Si entra en dos, gana la que está primero. ${Object.entries(TIPOS).map(([id, t]) => `${id}: ${t.ayuda}`).join('. ')}` },
  deLaTarea: { type: 'boolean', description: 'false si el mensaje no trata de la tarea que se está hablando' },
  frase: FRASE,
  porque: texto('Por qué es de esa clase, en una frase', 120),
});
const OBJETIVO = objeto({
  que: texto('Qué se quiere lograr, en una frase simple', 160, 15),
  paraQuien: texto('Para quién es, en pocas palabras', 40),
  listoCuando: { type: 'array', minItems: 1, maxItems: 3, items: texto('Algo que se pueda comprobar', 120), description: 'Cómo se sabe que está listo' },
  frase: FRASE,
});

const controlar = (esquema, valor, donde) => {
  const no = (motivo) => { throw new Error(`RECHAZADO: «${donde}» ${motivo}`); };
  if (esquema.type === 'boolean' && typeof valor !== 'boolean') no('tiene que ser true o false');
  if (esquema.type === 'string') {
    if (typeof valor !== 'string' || !valor.trim()) no('está vacío');
    if (esquema.enum && !esquema.enum.includes(valor)) no(`no es una opción. Las que hay: ${esquema.enum.join(', ')}`);
    if (valor.trim().length < esquema.minLength || valor.length > esquema.maxLength) no(`va de ${esquema.minLength} a ${esquema.maxLength} letras y tiene ${valor.length}`);
  }
  if (esquema.type === 'array') {
    if (!Array.isArray(valor) || valor.length < esquema.minItems || valor.length > esquema.maxItems) no(`es una lista de ${esquema.minItems} a ${esquema.maxItems} elementos`);
    valor.forEach((v, i) => controlar(esquema.items, v, `${donde}[${i}]`));
  }
  if (esquema.type === 'object') {
    if (!valor || typeof valor !== 'object' || Array.isArray(valor)) no('tiene que ser un objeto');
    Object.keys(valor).forEach((k) => { if (!Object.hasOwn(esquema.properties, k)) throw new Error(`RECHAZADO: «${k}» sobra`); });
    Object.entries(esquema.properties).forEach(([k, e]) => controlar(e, valor[k], k));
  }
};

const juntarEspacios = (t) => t.replace(/\s+/g, ' ').trim();
const dijo = (mensajes, frase) => mensajes.some((m) => juntarEspacios(m).includes(juntarEspacios(frase)));
const exigirFrase = (mensajes, frase) => {
  if (!dijo(mensajes, frase)) throw new Error('RECHAZADO: «frase» tiene que estar copiada tal cual de lo que escribió la persona');
};

// ── El estado ──────────────────────────────────────────────────────────────
const vacio = () => ({ ...ARRANQUE, objetivo: null, historia: [], mensajes: [], falta: false });

const sirve = (esquema, valor) => { try { controlar(esquema, valor, 'dato'); return true; } catch { return false; } };
// El archivo se puede haber roto o cambiado a mano: lo que no sirve se descarta.
const leer = (g) => {
  const limpio = vacio();
  if (!g || typeof g !== 'object') return limpio;
  for (const barra of Object.keys(ARRANQUE)) if (Number.isFinite(g[barra]) && g[barra] >= 0 && g[barra] <= 100) limpio[barra] = g[barra];
  if (sirve(OBJETIVO, g.objetivo)) limpio.objetivo = g.objetivo;
  if (Array.isArray(g.historia)) limpio.historia = g.historia.filter((h) => h && Object.hasOwn(TIPOS, h.tipo) && [h.frase, h.porque].every((t) => typeof t === 'string') && [h.vibecodeo, h.criterio].every(Number.isFinite));
  if (Array.isArray(g.mensajes)) limpio.mensajes = g.mensajes.filter((m) => typeof m === 'string');
  limpio.falta = g.falta === true;
  return limpio;
};

// Claude Code también manda mensajes solo (avisos de tareas terminadas, «continúa» al reabrir). Esos no los escribió nadie.
const esDePersona = (m) => typeof m === 'string' && m.trim() !== '' && !/^\s*(<task-notification>|\[SYSTEM NOTIFICATION|\/|Continue from where you left off\.\s*$)/.test(m);

const recibir = (e, mensaje) => (esDePersona(mensaje)
  ? { ...e, mensajes: [...e.mensajes, mensaje].slice(-MENSAJES_GUARDADOS), falta: true } : e);

const tope = (n) => Math.max(0, Math.min(100, n));

const anotar = (e, datos) => {
  controlar(MENSAJE, datos, 'mensaje');
  if (!e.falta) throw new Error('RECHAZADO: este mensaje ya está clasificado');
  exigirFrase(e.mensajes.slice(-1), datos.frase);
  const peso = datos.deLaTarea ? TIPOS[datos.tipo] : TIPOS.otro;
  const vibecodeo = tope(e.vibecodeo + peso.vibecodeo);
  const criterio = tope(e.criterio + peso.criterio);
  return {
    ...e, falta: false, vibecodeo, criterio,
    historia: [...e.historia, { ...datos, vibecodeo: vibecodeo - e.vibecodeo, criterio: criterio - e.criterio }],
  };
};

const llenarObjetivo = (e, datos) => {
  controlar(OBJETIVO, datos, 'objetivo');
  exigirFrase(e.mensajes, datos.frase);
  return { ...e, objetivo: datos };
};

// ── Lo que muestra la pantalla ─────────────────────────────────────────────
const vista = (e) => {
  // Cada escalón: hasta qué valor llega, de qué color es y qué dice.
  const escalones = {
    vibecodeo: [[33, 'bien', 'bajo'], [66, 'medio', 'a medias'], [100, 'mal', 'vibecodeando']],
    criterio: [[33, 'medio', 'todavía poco'], [66, 'medio', 'va creciendo'], [100, 'bien', 'tuyo']],
  };
  const barra = (id, nombre) => {
    const [, zona, texto] = e.historia.length ? escalones[id].find(([hasta]) => e[id] <= hasta) : [0, 'nada', 'todavía no hay mensajes'];
    return { id, nombre, valor: e[id], zona, texto };
  };
  return {
    objetivo: e.objetivo,
    barras: [barra('vibecodeo', 'Vibecodeo'), barra('criterio', 'Criterio')],
    historia: e.historia.map((h) => ({ ...h, nombre: h.deLaTarea ? TIPOS[h.tipo].nombre : 'No era de la tarea' })).reverse(),
  };
};

module.exports = { TIPOS, MENSAJE, OBJETIVO, vacio, leer, esDePersona, recibir, anotar, llenarObjetivo, vista };
