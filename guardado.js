// Un archivo por carpeta de trabajo: .hermes/estado.json. Lo escriben los programas de claude/ y lo lee la extensión.
const fs = require('node:fs');
const path = require('node:path');
const reglas = require('./reglas.js');

const archivo = (carpeta) => path.join(carpeta, '.hermes', 'estado.json');

const leer = (carpeta) => {
  try { return reglas.leer(JSON.parse(fs.readFileSync(archivo(carpeta), 'utf8'))); } catch { return reglas.vacio(); }
};

// Se escribe aparte y se reemplaza de una vez, para que nadie lea un archivo a medias.
const guardar = (carpeta, estado) => {
  fs.mkdirSync(path.dirname(archivo(carpeta)), { recursive: true });
  const nuevo = `${archivo(carpeta)}.${process.pid}`;
  fs.writeFileSync(nuevo, JSON.stringify(estado, null, 1));
  fs.renameSync(nuevo, archivo(carpeta));
};

module.exports = { archivo, leer, guardar };
