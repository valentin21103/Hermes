// Deja lista la carpeta «prueba» para que Claude Code encuentre a Hermes. No toca nada fuera de ahí.
const fs = require('node:fs');
const path = require('node:path');

const aca = (...p) => path.join(__dirname, ...p).replace(/\\/g, '/');
const escribir = (archivo, datos) => { fs.mkdirSync(path.dirname(archivo), { recursive: true }); fs.writeFileSync(archivo, `${JSON.stringify(datos, null, 2)}\n`); };

const preparar = (carpeta = aca('prueba')) => {
  const aviso = [{ hooks: [{ type: 'command', command: `node "${aca('claude/aviso.js')}"` }] }];
  escribir(path.join(carpeta, '.mcp.json'), { mcpServers: { hermes: { command: 'node', args: [aca('claude/mcp.js')], env: { HERMES_CARPETA: carpeta } } } });
  escribir(path.join(carpeta, '.claude/settings.json'), {
    hooks: { UserPromptSubmit: aviso, Stop: aviso },
    permissions: { allow: ['mcp__hermes__anotar_mensaje', 'mcp__hermes__llenar_objetivo'] },
  });
  escribir(path.join(carpeta, '.vscode/settings.json'), { 'hermes.abrirAlEmpezar': true });
};

module.exports = { preparar };
if (require.main === module) preparar();
