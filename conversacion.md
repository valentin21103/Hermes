# Cómo nació Hermes

Charla real con Claude Code, recortada a la parte de Hermes: están los mensajes, no los comandos ni sus resultados. Los números de las primeras pruebas (70, 85, 55) son de antes de que las barras arrancaran en 0.

**Persona:**

bueno ahora como lo volvemos realidad
Estoy pensando esto como una extension de visual studio code

como se conectaria a claude para hacer los prompts ahi?

literal quiero que el chat o donde haya chats sea exactamente este

---

**Claude:**

Buena pregunta, y antes de opinar quiero comprobarla: miro cómo es por dentro la extensión de Claude que ya tenés instalada, y qué permite la documentación oficial.

---

**Claude:**

Confirmado en tu extensión instalada: existe una dirección para abrir **ese mismo chat** con un texto y una sesión. Miro sus límites.

---

**Claude:**

Ya tengo lo principal: **sí se puede usar ese mismo chat, sin copiarlo**. Tu extensión de Claude acepta que otra le abra una conversación con el texto ya escrito.

También le encontré dos límites en el código:
- No lo envía solo: el Enter lo das vos.
- Si esa conversación ya está abierta, no le puede escribir encima.

Falta que vuelva la consulta a la documentación oficial, sobre todo por dos cosas: cómo haría Claude para devolverle los pasos a Jarvis, y qué está permitido con tu cuenta. Con eso te armo el repaso de esta tarea, con las cuatro soluciones, y elegís vos.

---

**Claude:**

**Sí, se puede, y con ese mismo chat, no una copia.** Jarvis no se conectaría a Claude: le abriría el chat oficial con el texto ya escrito. Lo comprobé en tu extensión instalada y en la [documentación](https://code.claude.com/docs/en/vs-code-settings.md). Todavía no escribí código.

## Cómo sería: Marta, paso 3
1. ✅ **Vos → Jarvis:** tocás «preguntar sobre esto».
2. ✅ **Jarvis → chat de Claude:** abre esta dirección:
   `vscode://anthropic.claude-code/open?prompt=Si%20el%20PDV%20no%20responde%2C%20%C2%BFqu%C3%A9%20ve%20Marta%3F`
3. ✅ **Vos → Claude:** leés el texto y das Enter. Nunca se envía solo.
4. 🟡 **Claude → Jarvis:** le devuelve el resultado y la página se actualiza:
   `{"tarea":"marta-credito-siempre","paso":"cajas","nota":"Ve un aviso y un botón para reintentar"}`

El paso 4 usaría **MCP**, la forma oficial de darle herramientas a Claude. Es lo que hay que construir.

## Las cuatro soluciones

| Solución | Qué se hace | Ventaja | Desventaja |
|---|---|---|---|
| **Fácil** | La página queda como está y sus botones abren el chat | Muy poco código | Lo que contesta Claude no vuelve a Jarvis |
| ✅ **Senior** | Extensión propia: Jarvis en una pestaña, el chat al lado y MCP entre los dos | Es tu chat exacto y se reutiliza casi todo | El chat queda **al lado**, no adentro |
| **Sobreingeniería** | Un chat propio dentro de Jarvis | Todo en una pantalla | Se paga aparte (clave de API) y [no puede imitar el de Claude](https://code.claude.com/docs/en/agent-sdk/overview.md) |
| **Loca** | Modificar la extensión de Claude | Quedaría adentro | Se rompe con cada actualización y su licencia es cerrada |

Recomiendo la **senior**.

## Lo que hay que cuidar
- **Este chat puede cambiar archivos.** El de Jarvis hoy solo lee. Al pasarnos perdemos ese freno, así que habría que usarlo en modo plan (analiza sin tocar nada).
- **Si la conversación ya está abierta, Jarvis no puede escribirle encima.** Ahí escribís vos.

Empezaría por una prueba chica: un botón que abra el chat y una nota que vuelva. Si eso anda, pasamos el resto.

## Preguntas que me podrías hacer
1. ¿Cómo sabría Claude qué paso estoy mirando?
2. ¿Qué parte de Jarvis se reutiliza y qué se tira?
3. ¿Cómo se la paso a otro programador?
4. ¿Se puede dibujar Jarvis dentro del chat de Claude? (Hay una vía oficial, los «mods», pero no comprobé si alcanza.)

**¿Te sirve que el chat esté al lado de Jarvis, o para vos tiene que estar adentro sí o sí?**

---

**Persona:**

la idea es que cada partecita que creemos
Se rellene medidante el prompt va contestando

es como agarrar cada parte de la respuesta y rellenarla en las seccion que debe estar

debemos tener muy claras las cosas y estrictas de como se debe llenar cada cosa 
digamos

tambien consultar las barras

si se esta vibecodieando mucho
o como vamos con el criterio etc

la ia debe analizar eso cada por cada prompt y ir aumentando los porcentajes

Entonces dices que hagamos una extension?

y otra cosa

el nombre de esto quiero que se llame Hermes

---

**Claude:**

Sí: extensión. Y me gusta **Hermes**, le queda justo: es el mensajero que lleva y trae entre vos y Claude.

Antes de contestarte lo de llenar las secciones y las barras, compruebo dos cosas: qué reglas estrictas ya tiene la herramienta y si se puede obligar a Claude a llenar algo **en cada mensaje**. De paso miro dónde aparece el nombre viejo.

---

**Claude:**

Sí, hagamos una extensión. Y ya se llama **Hermes**: cambié el nombre en la herramienta y ahora se abre con `Abrir Hermes.bat`. La carpeta sigue siendo `Jarvis-flujos`.

## Cómo se llena cada parte
Claude no manda un texto largo: le entrega a Hermes **una sección por vez**. Hermes la controla y, si no cumple, la rechaza y Claude la corrige.

| Sección | Se rechaza si… | |
|---|---|---|
| De qué depende | algún punto no dice existe, propuesta o trabado | ✅ |
| Soluciones | no son las 4, o a una le falta ventaja, desventaja o costo | ✅ |
| Límites | falta qué entra, qué queda afuera o cuándo está listo | ✅ |
| Qué se rompe | no dice quién lo usa y cómo se vuelve atrás | ✅ |
| Pasos | un nombre o una frase pasa del largo permitido | ✅ |
| Orden | llegan pasos antes de que **vos** elijas la solución | ✅ |
| Llenar de a una sección | hoy se llena todo junto | 🟡 |

## Las barras, en cada mensaje
Acá te cambio una cosa: **que la IA no ponga el porcentaje**. Si lo inventa, un día te da 40 y otro 70 por lo mismo. Mejor que clasifique tu mensaje con una lista cerrada y copie tu frase como prueba. El número lo calcula Hermes.

Lo probé con Claude de verdad, con pesos que propuse yo:

| Tu mensaje | Clasificó | Vibecodeo | Criterio |
|---|---|---|---|
| (arranque) | | 70 | 0 |
| «dale, hacelo como vos digas» | acepta sin mirar | 85 | 0 |
| «¿por qué se guarda en el PDV…?» | pregunta | 75 | 10 |
| «Prefiero un aviso, porque Marta…» | decide con motivo | 55 | 30 |
| «sí a todo, metele» | acepta sin mirar | 70 | 20 |

Si Claude se olvida de clasificar, Hermes no lo deja terminar. Y si inventa una frase tuya, la rechaza. Las dos cosas funcionaron.

- **Falla que encontré:** «¿cuánto es 2 + 2?» también subió el criterio. La pregunta tendría que ser sobre una sección de la tarea para sumar.
- **Sin probar:** todo esto corrió por terminal, todavía no dentro del chat de VS Code.

## Por dónde empezaría
Con una extensión mínima: la pestaña Hermes con **el objetivo y las dos barras**, y tu chat de Claude al lado. Si se llenan solas mientras escribís, sumamos las otras secciones de a una.

## Preguntas que me podrías hacer
1. ¿Qué pasa si no estoy de acuerdo con cómo me clasificó?
2. ¿Las barras se pueden engañar?
3. ¿Qué pasa cuando escribo algo que no es de la tarea?
4. ¿Esto hace más lento el chat?

**¿Creo esa extensión mínima en una carpeta nueva, `Escritorio\Hermes`, sin publicarla y sin tocar tus repos?**

---

**Persona:**

ya podes crear una mini extension para probarla aqui?

---

**Claude:**

Sí, la creo. Va así, cortito:

- **Qué hago:** una carpeta nueva, `Escritorio\Hermes`, con la extensión mínima: el objetivo, las dos barras y tu chat de Claude al lado.
- **Cómo la probás:** con un archivo que abre **otra ventana** de VS Code con Hermes cargado. No instalo nada en la tuya y no toco tus repos.

Primero miro cómo abrir el chat al costado con un texto, y qué versión de VS Code tenés.

---

**Claude:**

Fallan, como tiene que ser: todavía no hay código. Ahora sí lo escribo.

---

**Claude:**

13 de 13. Ahora la pestaña y el lanzador.

---

**Claude:**

Anda: la pestaña abre sola y el botón abre el chat oficial con el texto puesto. Cierro la bienvenida de VS Code y mando mensajes de verdad.

---

**Claude:**

Se ve como lo pensé, con el chat oficial al lado. Agrego el tipo que falta y una regla estricta para cuando un mensaje entra en dos. Primero el test, para verlo fallar.

---

**Persona:**

porque empieza con vibecodeo al 70%?

---

**Claude:**

Buena pregunta, y la respuesta honesta es que **el 70 lo puse yo a mano, no sale de nada que hayas hecho**. La idea era que, al empezar, todavía no mostraste criterio, así que arrancás «debiendo» y lo bajás preguntando, decidiendo o corrigiendo.

Pero tiene una falla: Hermes exige una frase tuya como prueba de cada movimiento, y ese 70 no tiene ninguna. Te acusa antes de que escribas. Termino la prueba que está corriendo y al final te propongo cómo cambiarlo.

---

**Claude:**

Las barras se mueven bien en el chat real. Faltan una corrección, un mensaje fuera de tema, el segundo clic del botón, el modo plan y «empezar otra tarea».

---

**Persona:**

la idea es que vayan subiendo
a medida que vayan haciendo los prompts

pero con un prompt ya llegar al 70%? 
Es mucho

---

**Claude:**

Tenés razón, y con eso queda decidido: **las dos barras arrancan en 0 y suben de a poco, mensaje a mensaje**.

El 70 no lo provocó un prompt: ya estaba puesto antes de que escribieras. Lo arrastré de la herramienta anterior, donde una tarea «media» arrancaba en 70. Además bajo los pesos, porque hoy un solo mensaje puede mover hasta 25 puntos. **Con el cambio, ninguno mueve más de 10.**

---

**Claude:**

Los tests pasan (16 de 16), pero en modo plan los mensajes no llegaron, y además la ventana se cerró a mitad de camino (yo no la cerré). Abro de nuevo y miro una foto antes de sacar conclusiones.

---

**Claude:**

Esto encontró otro error real: al reabrir, Claude Code manda solo «Continue from where you left off.» y Hermes lo contó como si lo hubieras escrito vos. Miro en qué quedó la ventana.
