// Tabla oficial de animalitos y números
const TABLA_ANIMALES = {
  "ballena": { numero: "00", slug: "ballena" },
  "delfín": { numero: "0", slug: "delfin" },
  "delfin": { numero: "0", slug: "delfin" },
  "carnero": { numero: "01", slug: "carnero" },
  "toro": { numero: "02", slug: "toro" },
  "ciempiés": { numero: "03", slug: "ciempies" },
  "ciempies": { numero: "03", slug: "ciempies" },
  "alacrán": { numero: "04", slug: "alacran" },
  "alacran": { numero: "04", slug: "alacran" },
  "león": { numero: "05", slug: "leon" },
  "leon": { numero: "05", slug: "leon" },
  "rana": { numero: "06", slug: "rana" },
  "perico": { numero: "07", slug: "perico" },
  "ratón": { numero: "08", slug: "raton" },
  "raton": { numero: "08", slug: "raton" },
  "águila": { numero: "09", slug: "aguila" },
  "aguila": { numero: "09", slug: "aguila" },
  "tigre": { numero: "10", slug: "tigre" },
  "gato": { numero: "11", slug: "gato" },
  "caballo": { numero: "12", slug: "caballo" },
  "mono": { numero: "13", slug: "mono" },
  "paloma": { numero: "14", slug: "paloma" },
  "zorro": { numero: "15", slug: "zorro" },
  "oso": { numero: "16", slug: "oso" },
  "pavo": { numero: "17", slug: "pavo" },
  "burro": { numero: "18", slug: "burro" },
  "chivo": { numero: "19", slug: "chivo" },
  "cochino": { numero: "20", slug: "cochino" },
  "gallo": { numero: "21", slug: "gallo" },
  "camello": { numero: "22", slug: "camello" },
  "cebra": { numero: "23", slug: "cebra" },
  "iguana": { numero: "24", slug: "iguana" },
  "gallina": { numero: "25", slug: "gallina" },
  "vaca": { numero: "26", slug: "vaca" },
  "perro": { numero: "27", slug: "perro" },
  "zamuro": { numero: "28", slug: "zamuro" },
  "elefante": { numero: "29", slug: "elefante" },
  "caimán": { numero: "30", slug: "caiman" },
  "caiman": { numero: "30", slug: "caiman" },
  "lapa": { numero: "31", slug: "lapa" },
  "ardilla": { numero: "32", slug: "ardilla" },
  "pescado": { numero: "33", slug: "pescado" },
  "venado": { numero: "34", slug: "venado" },
  "jirafa": { numero: "35", slug: "jirafa" },
  "culebra": { numero: "36", slug: "culebra" }
};

const RANGOS_DIAS = [7, 15, 30, 45, 60];
const LOTERIAS = ["Lotto Activo", "Granjita", "Ruleta Activa"];

// Convierte "YYYY-MM-DD" a milisegundos UTC sin desfase de zona horaria
function parseFechaUTC(fechaStr) {
  if (!fechaStr) return NaN;
  const partes = fechaStr.trim().split("-");
  if (partes.length !== 3) return NaN;
  const anio = Number(partes[0]);
  const mes = Number(partes[1]) - 1;
  const dia = Number(partes[2]);
  return Date.UTC(anio, mes, dia);
}

// Normaliza nombre del animal y extrae número si viene entre paréntesis
function obtenerInfoAnimal(animalRaw) {
  const texto = String(animalRaw || "").trim();
  const matchParen = texto.match(/^(.*?)\s*\((\d+)\)$/);
  const nombreLimpio = matchParen ? matchParen[1].trim() : texto;
  const numeroExtraido = matchParen ? matchParen[2].trim() : null;
  const clave = nombreLimpio.toLowerCase();

  const meta = TABLA_ANIMALES[clave];
  if (meta) {
    return {
      nombre: nombreLimpio,
      numero: numeroExtraido || meta.numero,
      imagen: `img/${meta.slug}.png`
    };
  }

  return {
    nombre: nombreLimpio || "Desconocido",
    numero: numeroExtraido || "--",
    imagen: `img/${clave.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-")}.png`
  };
}

// Calcula el Top 3 incluyendo empates en la 3ra posición (o en cualquiera de los puestos)
function calcularTop3(registros, loteriaNombre, dias, fechaReferenciaMs) {
  const unDiaMs = 24 * 60 * 60 * 1000;
  // Ventana inclusiva de N días hacia atrás desde la fecha más reciente
  const limiteInferiorMs = fechaReferenciaMs - (dias - 1) * unDiaMs;

  const conteo = new Map();

  for (const item of registros) {
    if (!item || item.loteria !== loteriaNombre) continue;
    const fMs = parseFechaUTC(item.fecha);
    if (Number.isNaN(fMs)) continue;
    if (fMs >= limiteInferiorMs && fMs <= fechaReferenciaMs) {
      const info = obtenerInfoAnimal(item.animal);
      const llave = `${info.numero}|${info.nombre.toLowerCase()}`;
      const actual = conteo.get(llave);
      if (actual) {
        actual.salidas += 1;
      } else {
        conteo.set(llave, {
          nombre: info.nombre,
          numero: info.numero,
          imagen: info.imagen,
          salidas: 1
        });
      }
    }
  }

  const ordenados = Array.from(conteo.values()).sort((a, b) => {
    if (b.salidas !== a.salidas) return b.salidas - a.salidas;
    return Number(a.numero) - Number(b.numero);
  });

  if (ordenados.length <= 3) return ordenados;

  // Conserva todos los elementos cuya cantidad de salidas sea >= al 3er lugar (incluye empates)
  const umbralTercerLugar = ordenados[2].salidas;
  return ordenados.filter((entry) => entry.salidas >= umbralTercerLugar);
}

function crearTarjetaAnimal(animalObj) {
  const col = document.createElement("div");
  col.className = "animal-col";

  const nombreEl = document.createElement("div");
  nombreEl.className = "animal-nombre";
  nombreEl.textContent = animalObj.nombre;

  const numeroEl = document.createElement("div");
  numeroEl.className = "animal-numero";
  numeroEl.textContent = animalObj.numero;

  const imgEl = document.createElement("img");
  imgEl.className = "animal-img";
  imgEl.src = animalObj.imagen;
  imgEl.alt = `${animalObj.nombre} (${animalObj.numero})`;
  imgEl.loading = "lazy";
  imgEl.onerror = function () {
    this.style.display = "none";
  };

  const salidasEl = document.createElement("div");
  salidasEl.className = "animal-salidas";
  salidasEl.textContent = `SALIDAS: ${animalObj.salidas}`;

  col.append(nombreEl, numeroEl, imgEl, salidasEl);
  return col;
}

function renderizarDashboard() {
  const contenedor = document.getElementById("bloques-container");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  const listaResultados = typeof resultados !== "undefined" && Array.isArray(resultados) ? resultados : [];
  if (listaResultados.length === 0) {
    contenedor.innerHTML = `<p class="vacio-msg">No hay datos cargados en <code>resultados</code>.</p>`;
    return;
  }

  let fechaMaxMs = -Infinity;
  for (const r of listaResultados) {
    const ms = parseFechaUTC(r.fecha);
    if (!Number.isNaN(ms) && ms > fechaMaxMs) {
      fechaMaxMs = ms;
    }
  }

  for (const dias of RANGOS_DIAS) {
    const bloque = document.createElement("section");
    bloque.className = "bloque-rango";

    const tituloBloque = document.createElement("h2");
    tituloBloque.className = "bloque-titulo";
    tituloBloque.textContent = `ÚLTIMOS ${dias} DÍAS`;
    bloque.appendChild(tituloBloque);

    const gridLoteria = document.createElement("div");
    gridLoteria.className = "loterias-grid";

    for (const loteria of LOTERIAS) {
      const cardLoteria = document.createElement("div");
      cardLoteria.className = "loteria-card";

      const subtitulo = document.createElement("h3");
      subtitulo.className = "loteria-titulo";
      subtitulo.textContent = loteria;
      cardLoteria.appendChild(subtitulo);

      const top3Grid = document.createElement("div");
      top3Grid.className = "top3-columnas";

      const topAnimals = calcularTop3(listaResultados, loteria, dias, fechaMaxMs);
      if (topAnimals.length === 0) {
        const sinDatos = document.createElement("div");
        sinDatos.className = "sin-datos";
        sinDatos.textContent = "Sin salidas en este rango";
        top3Grid.appendChild(sinDatos);
      } else {
        for (const animal of topAnimals) {
          top3Grid.appendChild(crearTarjetaAnimal(animal));
        }
      }

      cardLoteria.appendChild(top3Grid);
      gridLoteria.appendChild(cardLoteria);
    }

    bloque.appendChild(gridLoteria);
    contenedor.appendChild(bloque);
  }
}

document.addEventListener("DOMContentLoaded", renderizarDashboard);
