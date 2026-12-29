# Hermes

Una pestaña de VS Code que se llena sola mientras hablas con Claude Code. Sirve para que el programador tenga siempre criterio propio sobre lo que se hace, en lugar de aceptar todo sin mirar.

Es una primera versión, para probar la idea. La charla de la que salió está en [conversacion.md](conversacion.md).

## Qué muestra

- **Objetivo de la tarea:** qué se quiere, para quién y cómo se sabe que está listo.
- **Vibecodeo:** sube cuando se aceptan o se piden cosas sin explicar nada.
- **Criterio:** sube cuando se pregunta, se decide con un motivo o se corrige a la IA.
- **Por qué se movieron las barras:** cada mensaje, con la frase que lo demuestra.

## Cómo probarlo

Hace falta Windows, Node 22, VS Code y la extensión oficial Claude Code (2.1.330 o más nueva) con la sesión iniciada.

1. Abre `Probar Hermes.bat`. Se abre otra ventana de VS Code con una carpeta de prueba.
2. Aprieta **abrir el chat**. Es el chat oficial de Claude Code.
3. Escribe qué quieres hacer, para quién es y cuándo está listo.
4. Mira cómo se llenan el objetivo y las barras.

No se instala nada en tu VS Code. Por ahora funciona solo en esa carpeta de prueba.

## Cómo se calculan las barras

Claude solo elige de qué clase es cada mensaje, dentro de una lista cerrada, y copia una frase textual como prueba. Los números los pone Hermes. Si la frase no está en el mensaje, se rechaza.

Las dos barras arrancan en 0 y ningún mensaje mueve más de 10 puntos.

| Clase de mensaje | Vibecodeo | Criterio |
|---|---|---|
| Corrigió a la IA | −10 | +10 |
| Decidió con un motivo | −8 | +8 |
| Lo explicó con sus palabras | −8 | +8 |
| Definió la tarea | −6 | +6 |
| Preguntó | −4 | +4 |
| Pidió sin explicar | +5 | 0 |
| Aceptó sin mirar | +10 | −5 |
| Otra cosa, o fuera de la tarea | 0 | 0 |

Si un mensaje entra en dos clases, vale la que está más arriba. Los pesos se cambian en `reglas.js`.

## Qué conviene saber

- **Permisos:** la carpeta de prueba aprueba de antemano las dos herramientas de Hermes, que solo escriben sus propias notas. En modo plan, Claude Code pide permiso igual, en cada mensaje.
- **Privacidad:** tus mensajes quedan guardados en tu computadora, en `prueba/.hermes/estado.json`. Esa carpeta no se sube al repositorio.
- **Consumo:** clasificar cada mensaje gasta un poco de tu cuenta de Claude.
- **El chat es el de verdad:** según el modo que elijas, puede modificar archivos.

## Qué hay en cada archivo

| Archivo | Para qué |
|---|---|
| `reglas.js` | Las clases de mensaje, los pesos y los controles |
| `guardado.js` | Lee y guarda el estado |
| `claude/mcp.js` | Las dos herramientas que usa Claude para anotar |
| `claude/aviso.js` | Le recuerda a Claude que anote cada mensaje |
| `extension.js` y `panel/` | La pestaña de VS Code |
| `preparar.js` | Arma la carpeta de prueba |
| `pruebas.js` | Las pruebas: `node --test pruebas.js` |

Las letras Inter y Fira Code se usan con sus licencias, incluidas en `panel/fuentes/`.
