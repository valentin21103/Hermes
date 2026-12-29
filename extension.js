// La pestaña de Hermes. No le habla a Claude: abre su chat y muestra lo que Claude fue llenando.
const vscode = require('vscode');
const crypto = require('node:crypto');
const fs = require('node:fs');
const reglas = require('./reglas.js');
const guardado = require('./guardado.js');

const activate = (contexto) => {
  let panel = null;
  const carpeta = () => vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  const recurso = (...partes) => vscode.Uri.joinPath(contexto.extensionUri, 'panel', ...partes);

  const mostrar = () => panel?.webview.postMessage(reglas.vista(guardado.leer(carpeta())));

  // Con un texto, el chat de Claude abre siempre una charla nueva. Eso sirve solo para empezar la tarea;
  // si ya empezó, alcanza con mostrar el chat que está abierto.
  const abrirChat = async () => {
    const empezada = guardado.leer(carpeta()).mensajes.length > 0;
    try {
      if (empezada) await vscode.commands.executeCommand('claudeVSCodeSidebarSecondary.focus');
      else await vscode.commands.executeCommand('claude-vscode.sidebar.open', { prompt: 'Quiero empezar una tarea: ' });
    } catch {
      vscode.window.showErrorMessage('Hermes no pudo abrir el chat. Hace falta la extensión Claude Code, versión 2.1.330 o más nueva.');
    }
  };

  const reiniciar = async () => {
    if (!carpeta()) return;
    const si = 'Empezar otra';
    if (await vscode.window.showWarningMessage('Se borran el objetivo y las barras de esta tarea. El chat no se toca.', { modal: true }, si) !== si) return;
    guardado.guardar(carpeta(), reglas.vacio());
    mostrar();
  };

  const abrir = () => {
    if (!carpeta()) { vscode.window.showInformationMessage('Hermes necesita una carpeta abierta.'); return; }
    if (panel) { panel.reveal(); return; }
    panel = vscode.window.createWebviewPanel('hermes', 'Hermes', vscode.ViewColumn.One, {
      enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [recurso()],
    });
    const pase = crypto.randomBytes(16).toString('hex');
    const { cspSource } = panel.webview;
    const direccion = (archivo) => panel.webview.asWebviewUri(recurso(archivo));
    panel.webview.html = fs.readFileSync(recurso('panel.html').fsPath, 'utf8')
      .replace('{{csp}}', `default-src 'none'; style-src ${cspSource}; font-src ${cspSource}; script-src 'nonce-${pase}'`)
      .replace('{{estilos}}', direccion('panel.css')).replace('{{programa}}', direccion('panel.js')).replace('{{pase}}', pase);
    panel.webview.onDidReceiveMessage(({ hacer }) => ({ listo: mostrar, chat: abrirChat, reiniciar })[hacer]?.());
    panel.onDidDispose(() => { panel = null; });
  };

  // Mirar el archivo cada tanto es lo más simple, y anda aunque la carpeta .hermes todavía no exista.
  const mirado = carpeta() && guardado.archivo(carpeta());
  if (mirado) {
    fs.watchFile(mirado, { interval: 400 }, mostrar);
    contexto.subscriptions.push({ dispose: () => fs.unwatchFile(mirado, mostrar) });
  }
  contexto.subscriptions.push(
    vscode.commands.registerCommand('hermes.abrir', abrir),
    vscode.commands.registerCommand('hermes.reiniciar', reiniciar),
  );
  if (vscode.workspace.getConfiguration('hermes').get('abrirAlEmpezar')) abrir();
};

module.exports = { activate };
