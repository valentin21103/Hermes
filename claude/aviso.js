// Claude Code lo corre solo en dos momentos: cuando la persona manda un mensaje y cuando Claude va a terminar.
const reglas = require('../reglas.js');
const guardado = require('../guardado.js');

const contesta = (o) => process.stdout.write(JSON.stringify(o));

let entrada = '';
process.stdin.on('data', (d) => { entrada += d; });
process.stdin.on('end', () => {
  const e = JSON.parse(entrada);
  const carpeta = process.env.CLAUDE_PROJECT_DIR || e.cwd;
  const antes = guardado.leer(carpeta);

  if (e.hook_event_name === 'UserPromptSubmit' && reglas.esDePersona(e.prompt)) {
    guardado.guardar(carpeta, reglas.recibir(antes, e.prompt));
    contesta({ hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext: `Hermes: antes de contestar, llama una vez a anotar_mensaje para clasificar este mensaje. ${antes.objetivo
        ? `Objetivo anotado: «${antes.objetivo.que}». Si la persona lo cambia, vuelve a llamar a llenar_objetivo.`
        : 'El objetivo está vacío. Cuando la persona haya dicho qué quiere, para quién y cómo se sabe que está listo, llama a llenar_objetivo. Si falta algo de eso, pregúntaselo: no lo inventes.'} No menciones a Hermes en la respuesta.`,
    } });
  }
  // Una sola vez: con stop_hook_active Claude ya está respondiendo a este mismo pedido.
  if (e.hook_event_name === 'Stop' && antes.falta && !e.stop_hook_active) {
    contesta({ decision: 'block', reason: 'Hermes: falta clasificar el último mensaje. Llama a anotar_mensaje y termina, sin escribir nada más.' });
  }
});
