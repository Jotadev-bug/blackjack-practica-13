let baraja = {
  PICA: ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"],
  CORAZON: ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"],
  TREBOL: ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"],
  DIAMANTE: ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"],
};

const palosBaraja = ["PICA", "CORAZON", "TREBOL", "DIAMANTE"];

const sacarCartaButton = document.getElementById("sacarCarta");
sacarCartaButton.addEventListener("click", () => {
  let randomPaloBaraja = Math.floor(Math.random() * 4);
  const paloRandom = palosBaraja[randomPaloBaraja];

  let randomNumeroBaraja = Math.floor(Math.random() * baraja[paloRandom].length);

  const carta = baraja[paloRandom].splice(randomNumeroBaraja, 1)[0];
  console.log(`Te salio el ${carta} de ${paloRandom}`);

  // Parte visual: pone la carta sobre la mesa
  ponerCartaEnMesa(carta, paloRandom);
});

// =====================================================================
// PARTE VISUAL (solo dibuja y anima; no cambia la lógica de arriba)
// =====================================================================

const SIMBOLOS = { PICA: "♠\uFE0E", CORAZON: "♥\uFE0E", TREBOL: "♣\uFE0E", DIAMANTE: "♦\uFE0E" };
const NOMBRES_PALO = { PICA: "picas", CORAZON: "corazones", TREBOL: "tréboles", DIAMANTE: "diamantes" };
const NOMBRES_VALOR = { A: "As", J: "Jota", Q: "Reina", K: "Rey" };

// Posición de los símbolos centrales de cada carta: [x%, y%, invertido]
const PIPS = {
  2: [[50, 0], [50, 100, 1]],
  3: [[50, 0], [50, 50], [50, 100, 1]],
  4: [[0, 0], [100, 0], [0, 100, 1], [100, 100, 1]],
  5: [[0, 0], [100, 0], [50, 50], [0, 100, 1], [100, 100, 1]],
  6: [[0, 0], [100, 0], [0, 50], [100, 50], [0, 100, 1], [100, 100, 1]],
  7: [[0, 0], [100, 0], [50, 25], [0, 50], [100, 50], [0, 100, 1], [100, 100, 1]],
  8: [[0, 0], [100, 0], [50, 25], [0, 50], [100, 50], [50, 75, 1], [0, 100, 1], [100, 100, 1]],
  9: [[0, 0], [100, 0], [0, 33.3], [100, 33.3], [50, 50], [0, 66.7, 1], [100, 66.7, 1], [0, 100, 1], [100, 100, 1]],
  10: [[0, 0], [100, 0], [50, 16.7], [0, 33.3], [100, 33.3], [0, 66.7, 1], [100, 66.7, 1], [50, 83.3, 1], [0, 100, 1], [100, 100, 1]],
};

const zonaMano = document.getElementById("mano");
const zapato = document.getElementById("zapato");
const bocaZapato = document.getElementById("boca");
const contador = document.getElementById("contador");
const anuncio = document.getElementById("anuncio");
const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const cartasEnMesa = [];

const aleatorio = (min, max) => Math.random() * (max - min) + min;
const transformar = (x, y, giro, escala) => `translate(${x}px, ${y}px) rotate(${giro}deg) scale(${escala})`;
const sombra = (altura) => `drop-shadow(0 ${altura}px ${Math.round(altura * 1.3) + 2}px rgba(0, 0, 0, 0.45))`;

function ponerCartaEnMesa(carta, palo) {
  actualizarContador();

  // Si el palo ya no tiene cartas, "carta" llega como undefined
  if (carta === undefined) {
    agitarZapato();
    anuncio.textContent = `No quedan cartas de ${NOMBRES_PALO[palo]}`;
    return;
  }

  repartir(carta, palo);
  anuncio.textContent = `Has sacado: ${NOMBRES_VALOR[carta] || carta} de ${NOMBRES_PALO[palo]}`;
}

// ----- Construcción de la carta -----
function crearElemento(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto) el.textContent = texto;
  return el;
}

function crearIndice(valor, simbolo, posicion) {
  const indice = crearElemento("span", `indice ${posicion}`);
  indice.append(crearElemento("b", "", valor), crearElemento("i", "", simbolo));
  return indice;
}

function crearCarta(valor, palo) {
  const simbolo = SIMBOLOS[palo];
  const el = crearElemento("div", "carta");
  if (palo === "CORAZON" || palo === "DIAMANTE") el.classList.add("roja");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", `${NOMBRES_VALOR[valor] || valor} de ${NOMBRES_PALO[palo]}`);

  const interior = crearElemento("div", "carta-interior");
  const frente = crearElemento("div", "cara frente");
  const dorso = crearElemento("div", "cara dorso");

  let centro;
  if (valor === "A") {
    centro = crearElemento("div", "as", simbolo);
  } else if (["J", "Q", "K"].includes(valor)) {
    centro = crearElemento("div", "figura");
    centro.append(crearElemento("b", "", valor), crearElemento("i", "", simbolo));
  } else {
    centro = crearElemento("div", "pips");
    PIPS[valor].forEach(([x, y, invertido]) => {
      const pip = crearElemento("span", invertido ? "invertido" : "", simbolo);
      pip.style.left = `${x}%`;
      pip.style.top = `${y}%`;
      centro.appendChild(pip);
    });
  }

  frente.append(crearIndice(valor, simbolo, "arriba"), centro, crearIndice(valor, simbolo, "abajo"));
  interior.append(frente, dorso);
  el.appendChild(interior);
  return el;
}

// ----- Colocación en cascada, como en el blackjack real -----
function posicionEnMesa(i, datos) {
  const w = datos.el.offsetWidth;
  const h = datos.el.offsetHeight;
  const ancho = zonaMano.clientWidth;
  const pasoX = w * 0.32;
  const pasoY = h * 0.36;
  const porFila = Math.max(1, Math.min(13, Math.floor((ancho - w) / pasoX) + 1));
  const anchoFila = w + (porFila - 1) * pasoX;

  // Las primeras cartas quedan centradas sin que la fila se salga del tapete
  const inicio = Math.max(0, Math.min((ancho - (w + 3 * pasoX)) / 2, ancho - anchoFila));

  return {
    x: inicio + (i % porFila) * pasoX + datos.dx,
    y: Math.floor(i / porFila) * pasoY + datos.dy,
  };
}

function recolocarCartas() {
  cartasEnMesa.forEach((datos, i) => {
    const p = posicionEnMesa(i, datos);
    datos.el.style.transform = transformar(p.x, p.y, datos.giro, 1);
  });
}

// ----- Animación: sale del zapato, vuela, se voltea y cae -----
function repartir(valor, palo) {
  const el = crearCarta(valor, palo);
  const interior = el.firstChild;
  const datos = { el, giro: aleatorio(-4, 4), dx: aleatorio(-3, 3), dy: aleatorio(-3, 3) };
  cartasEnMesa.push(datos);
  zonaMano.appendChild(el);

  const fin = posicionEnMesa(cartasEnMesa.length - 1, datos);
  el.style.transform = transformar(fin.x, fin.y, datos.giro, 1);

  if (movimientoReducido) {
    sonido(0.06, 1500, 0.6);
    return;
  }

  const rMano = zonaMano.getBoundingClientRect();
  const rBoca = bocaZapato.getBoundingClientRect();
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const x0 = rBoca.left + rBoca.width / 2 - rMano.left - w / 2;
  const y0 = rBoca.top + rBoca.height / 2 - rMano.top - h / 2;
  const xMedio = (x0 + fin.x) / 2;
  const yMedio = (y0 + fin.y) / 2 - h * 0.25;
  const duracion = 800;

  el.animate(
    [
      { transform: transformar(x0, y0, -20, 0.9), filter: sombra(1), offset: 0 },
      { transform: transformar(x0 - w * 0.35, y0 + h * 0.12, -16, 0.95), filter: sombra(3), offset: 0.18 },
      { transform: transformar(xMedio, yMedio, -6, 1.12), filter: sombra(18), offset: 0.6 },
      { transform: transformar(fin.x, fin.y, datos.giro, 1), filter: sombra(0), offset: 1 },
    ],
    { duration: duracion, easing: "cubic-bezier(0.3, 0.6, 0.25, 1)" }
  );

  // Boca abajo al salir del zapato, boca arriba al caer en la mesa
  interior.animate(
    [
      { transform: "perspective(800px) rotateY(180deg)" },
      { transform: "perspective(800px) rotateY(180deg)", offset: 0.3 },
      { transform: "perspective(800px) rotateY(0deg)" },
    ],
    { duration: duracion, easing: "ease-in-out" }
  );

  sonido(0.22, 3000, 0.25, 0, true); // roce al deslizar del zapato
  sonido(0.06, 1500, 0.6, (duracion * 0.97) / 1000); // golpe contra el tapete
}

function agitarZapato() {
  zapato.animate(
    [{ translate: "0 0" }, { translate: "-5px 0" }, { translate: "5px 0" }, { translate: "-3px 0" }, { translate: "0 0" }],
    { duration: 350 }
  );
}

function actualizarContador() {
  const restantes = palosBaraja.reduce((total, palo) => total + baraja[palo].length, 0);
  contador.textContent = restantes;
  zapato.classList.toggle("vacio", restantes === 0);
}

// ----- Sonido de carta sintetizado (sin archivos de audio) -----
let audio = null;
function sonido(duracion, frecuencia, volumen, retraso = 0, suave = false) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const muestras = Math.floor(audio.sampleRate * duracion);
    const buffer = audio.createBuffer(1, muestras, audio.sampleRate);
    const datos = buffer.getChannelData(0);
    for (let i = 0; i < muestras; i++) {
      const t = i / muestras;
      const envolvente = suave ? Math.sin(Math.PI * t) : Math.pow(1 - t, 3);
      datos[i] = (Math.random() * 2 - 1) * envolvente;
    }
    const fuente = audio.createBufferSource();
    fuente.buffer = buffer;
    const filtro = audio.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = frecuencia;
    filtro.Q.value = 0.8;
    const ganancia = audio.createGain();
    ganancia.gain.value = volumen;
    fuente.connect(filtro).connect(ganancia).connect(audio.destination);
    fuente.start(audio.currentTime + retraso);
  } catch (e) {
    // Sin soporte de audio: el juego sigue funcionando igual
  }
}

window.addEventListener("resize", recolocarCartas);
