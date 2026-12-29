// node --test pruebas.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const reglas = require('./reglas.js');
const guardado = require('./guardado.js');

const nota = (cambios) => ({ tipo: 'pregunta', deLaTarea: true, frase: '¿por qué va en el PDV?', porque: 'Quiere entender', ...cambios });
const con = (...mensajes) => mensajes.reduce((e, m) => reglas.recibir(e, m), reglas.vacio());
const OBJETIVO = { que: 'Que Marta vea un aviso cuando el PDV no responde', paraQuien: 'Marta, dueña de un kiosco', listoCuando: ['Con el PDV apagado se ve el aviso'], frase: 'que Marta vea un aviso' };

// ── Reglas de las barras ──────────────────────────────────────────────────
test('las barras arrancan en 0 y suben de a poco: ningún mensaje mueve más de 10', () => {
  const { vibecodeo, criterio } = reglas.vacio();
  assert.deepEqual([vibecodeo, criterio], [0, 0]);
  for (const [id, t] of Object.entries(reglas.TIPOS)) assert.ok(Math.abs(t.vibecodeo) <= 10 && Math.abs(t.criterio) <= 10, id);
});

test('cada clase de mensaje mueve las barras siempre igual', () => {
  const uno = reglas.anotar(con('¿por qué va en el PDV?'), nota());
  assert.deepEqual([uno.vibecodeo, uno.criterio], [0, 4]);
  assert.deepEqual([uno.historia[0].vibecodeo, uno.historia[0].criterio], [0, 4], 'si la barra ya estaba en 0, no dice que bajó');
  const dos = reglas.anotar(reglas.recibir(uno, 'dale, metele'), nota({ tipo: 'acepta-sin-mirar', frase: 'dale, metele' }));
  assert.deepEqual([dos.vibecodeo, dos.criterio], [10, 0]);
  assert.equal(dos.historia.length, 2);
  assert.deepEqual([dos.historia[1].vibecodeo, dos.historia[1].criterio], [10, -4], 'guarda cuánto movió');
});

test('las barras no pasan de 0 ni de 100', () => {
  let e = reglas.vacio();
  for (let i = 0; i < 12; i += 1) e = reglas.anotar(reglas.recibir(e, 'dale'), nota({ tipo: 'acepta-sin-mirar', frase: 'dale' }));
  assert.deepEqual([e.vibecodeo, e.criterio], [100, 0]);
  for (let i = 0; i < 12; i += 1) e = reglas.anotar(reglas.recibir(e, 'no, así no'), nota({ tipo: 'corrige-a-la-ia', frase: 'así no' }));
  assert.deepEqual([e.vibecodeo, e.criterio], [0, 100]);
});

test('decir qué se quiere y cuándo está listo ya es poner criterio', () => {
  const e = reglas.anotar(con('un Excel con mis cajas, listo cuando se descarga'), nota({ tipo: 'define-la-tarea', frase: 'listo cuando se descarga' }));
  assert.deepEqual([e.vibecodeo, e.criterio], [0, 6]);
});

test('si un mensaje entra en dos clases, Claude sabe cuál gana', () => {
  const { description } = reglas.MENSAJE.properties.tipo;
  assert.match(description, /gana la que está primero/);
  const orden = Object.keys(reglas.TIPOS);
  assert.deepEqual(orden, ['corrige-a-la-ia', 'decide-con-motivo', 'explica-con-sus-palabras', 'define-la-tarea', 'pregunta', 'pide-sin-explicar', 'acepta-sin-mirar', 'otro']);
  orden.reduce((desde, id) => { const donde = description.indexOf(`${id}: `); assert.ok(donde > desde, id); return donde; }, -1);
});

test('un mensaje que no es de la tarea no mueve nada', () => {
  const e = reglas.anotar(con('¿cuánto es 2 + 2?'), nota({ frase: '¿cuánto es 2 + 2?', deLaTarea: false }));
  assert.deepEqual([e.vibecodeo, e.criterio], [0, 0]);
  assert.equal(e.falta, false);
});

test('rechaza lo que no cumple, y dice por qué', () => {
  const e = con('¿por qué va en el PDV?');
  const falla = (cambios, motivo) => assert.throws(() => reglas.anotar(e, nota(cambios)), motivo);
  falla({ frase: 'entendí todo perfecto' }, /frase.*tal cual/);
  falla({ frase: '  ' }, /frase/);
  falla({ tipo: 'genio' }, /tipo/);
  falla({ tipo: 'toString' }, /tipo/);
  falla({ porque: 'x'.repeat(121) }, /porque.*120/);
  falla({ deLaTarea: undefined }, /deLaTarea/);
  falla({ puntos: 50 }, /puntos/);
});

test('la frase vale aunque cambien los espacios o los renglones', () => {
  const e = reglas.anotar(con('Prefiero un aviso,\n  porque se entiende'), nota({ tipo: 'decide-con-motivo', frase: 'Prefiero un aviso, porque se entiende' }));
  assert.equal(e.criterio, 8);
});

test('un mensaje se clasifica una sola vez', () => {
  const e = reglas.anotar(con('¿por qué va en el PDV?'), nota());
  assert.throws(() => reglas.anotar(e, nota()), /ya está clasificado/);
});

test('los avisos automáticos y las órdenes con barra no cuentan como mensajes de la persona', () => {
  for (const m of ['<task-notification>terminó</task-notification>', '[SYSTEM NOTIFICATION - NOT USER INPUT]\nx', '/clear', '   ']) {
    assert.equal(con(m).falta, false, m);
  }
  assert.equal(con('hola').falta, true);
  assert.equal(con('hola', '/clear').falta, true, 'lo que ya faltaba sigue faltando');
});

test('el «continúa» que manda Claude Code al reabrir la ventana no lo escribió la persona', () => {
  assert.equal(reglas.esDePersona('Continue from where you left off.'), false);
  assert.equal(reglas.esDePersona('Continue from where you left off, pero sin tocar el PDV'), true);
});

test('solo guarda los últimos mensajes', () => {
  const e = con(...Array.from({ length: 50 }, (_, i) => `mensaje ${i}`));
  assert.equal(e.mensajes.length, 30);
  assert.equal(e.mensajes.at(-1), 'mensaje 49');
});

// ── Objetivo ──────────────────────────────────────────────────────────────
test('el objetivo se llena solo si está completo y sale de algo que dijo la persona', () => {
  const e = con('quiero que Marta vea un aviso si se cae', 'dale');
  const lleno = reglas.llenarObjetivo(e, OBJETIVO);
  assert.equal(lleno.objetivo.que, OBJETIVO.que);
  const falla = (cambios, motivo) => assert.throws(() => reglas.llenarObjetivo(e, { ...OBJETIVO, ...cambios }), motivo);
  falla({ que: 'corto' }, /que.*15/);
  falla({ que: 'x'.repeat(161) }, /que.*160/);
  falla({ paraQuien: '' }, /paraQuien/);
  falla({ listoCuando: [] }, /listoCuando.*1 a 3/);
  falla({ listoCuando: ['a', 'b', 'c', 'd'] }, /listoCuando.*1 a 3/);
  falla({ listoCuando: 'ya' }, /listoCuando/);
  falla({ frase: 'quiero un Excel' }, /frase.*tal cual/);
  assert.equal(e.objetivo, null, 'no toca el estado que recibe');
});

test('lo que ve la pantalla: vacío, y con datos', () => {
  const v = reglas.vista(reglas.vacio());
  assert.equal(v.objetivo, null);
  assert.deepEqual(v.barras.map((b) => [b.nombre, b.valor, b.zona]), [['Vibecodeo', 0, 'nada'], ['Criterio', 0, 'nada']]);
  const lleno = reglas.vista(reglas.anotar(con('¿por qué va en el PDV?'), nota()));
  assert.equal(lleno.historia[0].nombre, 'Preguntó');
  assert.deepEqual(lleno.barras.map((b) => [b.zona, b.texto]), [['bien', 'bajo'], ['medio', 'todavía poco']]);
  const barras = (vibecodeo, criterio) => reglas.vista({ ...reglas.anotar(con('¿por qué va en el PDV?'), nota()), vibecodeo, criterio }).barras.map((b) => [b.zona, b.texto]);
  assert.deepEqual(barras(50, 50), [['medio', 'a medias'], ['medio', 'va creciendo']]);
  assert.deepEqual(barras(80, 80), [['mal', 'vibecodeando'], ['bien', 'tuyo']]);
});

// ── Guardado y programas que usa Claude ───────────────────────────────────
const enCarpeta = async (usar) => {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'hermes-'));
  try { await usar(carpeta); } finally { fs.rmSync(carpeta, { recursive: true, force: true }); }
};
const aviso = (carpeta, datos) => {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'claude/aviso.js')], { input: JSON.stringify({ cwd: carpeta, ...datos }), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: carpeta } });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout) : null;
};
const mcp = (carpeta, pedidos) => new Promise((bien) => {
  const p = spawn(process.execPath, [path.join(__dirname, 'claude/mcp.js')], { env: { ...process.env, HERMES_CARPETA: carpeta } });
  let salida = '';
  p.stdout.on('data', (d) => { salida += d; });
  p.on('close', () => bien(salida.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))));
  p.stdin.end(pedidos.map((x) => `${JSON.stringify({ jsonrpc: '2.0', ...x })}\n`).join(''));
});
const llamar = (id, name, args) => ({ id, method: 'tools/call', params: { name, arguments: args } });

test('un archivo roto o ausente no rompe nada: arranca vacío', async () => {
  await enCarpeta((c) => {
    assert.deepEqual(guardado.leer(c), reglas.vacio());
    fs.mkdirSync(path.join(c, '.hermes')); fs.writeFileSync(guardado.archivo(c), '{roto');
    assert.deepEqual(guardado.leer(c), reglas.vacio());
    fs.writeFileSync(guardado.archivo(c), '{"vibecodeo":"mucho","historia":4,"mensajes":[1,"hola"],"objetivo":{"que":3}}');
    assert.deepEqual(guardado.leer(c), { ...reglas.vacio(), mensajes: ['hola'] });
  });
});

test('de punta a punta: llega el mensaje, Claude lo clasifica y recién ahí puede terminar', async () => {
  await enCarpeta(async (c) => {
    const entra = aviso(c, { hook_event_name: 'UserPromptSubmit', prompt: 'quiero que Marta vea un aviso si se cae' });
    assert.match(entra.hookSpecificOutput.additionalContext, /anotar_mensaje/);
    assert.match(entra.hookSpecificOutput.additionalContext, /objetivo/i);
    assert.equal(aviso(c, { hook_event_name: 'Stop' }).decision, 'block');
    assert.equal(aviso(c, { hook_event_name: 'Stop', stop_hook_active: true }), null, 'no insiste para siempre');
    const [inicio, lista, mala, buena, objetivo] = await mcp(c, [
      { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, { method: 'notifications/initialized' },
      { id: 2, method: 'tools/list' },
      llamar(3, 'anotar_mensaje', nota({ frase: 'inventada' })),
      llamar(4, 'anotar_mensaje', nota({ tipo: 'pide-sin-explicar', frase: 'quiero que Marta vea un aviso' })),
      llamar(5, 'llenar_objetivo', OBJETIVO),
    ]);
    assert.equal(inicio.result.protocolVersion, '2025-06-18');
    assert.deepEqual(lista.result.tools.map((t) => t.name), ['anotar_mensaje', 'llenar_objetivo']);
    assert.equal(mala.result.isError, true);
    assert.match(mala.result.content[0].text, /tal cual/);
    assert.ok(!buena.result.isError && !objetivo.result.isError);
    const e = guardado.leer(c);
    assert.equal(e.vibecodeo, 5);
    assert.equal(e.objetivo.paraQuien, OBJETIVO.paraQuien);
    assert.equal(aviso(c, { hook_event_name: 'Stop' }), null);
  });
});

test('un aviso automático no le pide nada a Claude', async () => {
  await enCarpeta((c) => {
    assert.equal(aviso(c, { hook_event_name: 'UserPromptSubmit', prompt: '<task-notification>x</task-notification>' }), null);
    assert.equal(aviso(c, { hook_event_name: 'Stop' }), null);
  });
});
