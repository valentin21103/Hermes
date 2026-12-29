// Las dos herramientas que Hermes le da a Claude, por MCP: un JSON por renglón, por entrada y salida estándar.
const readline = require('node:readline');
const reglas = require('../reglas.js');
const guardado = require('../guardado.js');

const carpeta = process.env.HERMES_CARPETA || process.cwd();
const HERRAMIENTAS = {
  anotar_mensaje: {
    descripcion: 'Clasifica el último mensaje de la persona según cuánto criterio propio muestra. Una vez por mensaje, antes de contestar.',
    esquema: reglas.MENSAJE, aplicar: reglas.anotar, listo: 'Anotado.',
  },
  llenar_objetivo: {
    descripcion: 'Llena la sección Objetivo con lo que dijo la persona. Si falta algún dato, primero hay que preguntárselo.',
    esquema: reglas.OBJETIVO, aplicar: reglas.llenarObjetivo, listo: 'Objetivo guardado.',
  },
};

const usar = ({ name, arguments: datos } = {}) => {
  try {
    if (!Object.hasOwn(HERRAMIENTAS, name)) throw new Error(`No existe ${name}`);
    const { aplicar, listo } = HERRAMIENTAS[name];
    guardado.guardar(carpeta, aplicar(guardado.leer(carpeta), datos));
    return { content: [{ type: 'text', text: listo }] };
  } catch (e) { return { isError: true, content: [{ type: 'text', text: e.message }] }; }
};

const ATIENDE = {
  initialize: (p) => ({ protocolVersion: p.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'hermes', version: '0.1.0' } }),
  'tools/list': () => ({ tools: Object.entries(HERRAMIENTAS).map(([name, h]) => ({ name, description: h.descripcion, inputSchema: h.esquema })) }),
  'tools/call': usar,
  ping: () => ({}),
};

readline.createInterface({ input: process.stdin }).on('line', (renglon) => {
  let m;
  try { m = JSON.parse(renglon); } catch { return; }
  if (m.id === undefined) return; // los avisos no se contestan
  const respuesta = Object.hasOwn(ATIENDE, m.method)
    ? { result: ATIENDE[m.method](m.params) } : { error: { code: -32601, message: 'No existe' } };
  process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: m.id, ...respuesta })}\n`);
});
