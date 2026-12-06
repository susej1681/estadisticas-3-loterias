// Tabla oficial de animalitos y números
const TABLA_ANIMALES = {
  "ballena": { numero: "00", slug: "ballena" }, "delfín": { numero: "0", slug: "delfin" }, "delfin": { numero: "0", slug: "delfin" },
  "carnero": { numero: "01", slug: "carnero" }, "toro": { numero: "02", slug: "toro" }, "ciempiés": { numero: "03", slug: "ciempies" },
  "ciempies": { numero: "03", slug: "ciempies" }, "alacrán": { numero: "04", slug: "alacran" }, "alacran": { numero: "04", slug: "alacran" },
  "león": { numero: "05", slug: "leon" }, "leon": { numero: "05", slug: "leon" }, "rana": { numero: "06", slug: "rana" },
  "perico": { numero: "07", slug: "perico" }, "ratón": { numero: "08", slug: "raton" }, "raton": { numero: "08", slug: "raton" },
  "águila": { numero: "09", slug: "aguila" }, "aguila": { numero: "09", slug: "aguila" }, "tigre": { numero: "10", slug: "tigre" },
  "gato": { numero: "11", slug: "gato" }, "caballo": { numero: "12", slug: "caballo" }, "mono": { numero: "13", slug: "mono" },
  "paloma": { numero: "14", slug: "paloma" }, "zorro": { numero: "15", slug: "zorro" }, "oso": { numero: "16", slug: "oso" },
  "pavo": { numero: "17", slug: "pavo" }, "burro": { numero: "18", slug: "burro" }, "chivo": { numero: "19", slug: "chivo" },
  "cochino": { numero: "20", slug: "cochino" }, "gallo": { numero: "21", slug: "gallo" }, "camello": { numero: "22", slug: "camello" },
  "cebra": { numero: "23", slug: "cebra" }, "iguana": { numero: "24", slug: "iguana" }, "gallina": { numero: "25", slug: "gallina" },
  "vaca": { numero: "26", slug: "vaca" }, "perro": { numero: "27", slug: "perro" }, "zamuro": { numero: "28", slug: "zamuro" },
  "elefante": { numero: "29", slug: "elefante" }, "caimán": { numero: "30", slug: "caiman" }, "caiman": { numero: "30", slug: "caiman" },
  "lapa": { numero: "31", slug: "lapa" }, "ardilla": { numero: "32", slug: "ardilla" }, "pescado": { numero: "33", slug: "pescado" },
  "venado": { numero: "34", slug: "venado" }, "jirafa": { numero: "35", slug: "jirafa" }, "culebra": { numero: "36", slug: "culebra" }
};

const RANGOS_DIAS = [7, 15, 30, 45, 60];
const LOTERIAS = ["Lotto Activo", "Granjita", "Ruleta Activa"];

function parseFechaUTC(fechaStr) {
  if (!fechaStr) return NaN;
  const partes = String(fechaStr).split("-");
  if (partes.length !== 3) return NaN;
  return Date.UTC(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
}

function obtenerInfoAnimal(animalRaw) {
  const texto = String(animalRaw || "").trim();
  const matchParen = texto.match(/^(.*?)\s*\((\d+)\)$/);
  const nombreLimpio = matchParen ? matchParen[1].trim() : texto;
  const numeroExtraido = matchParen ? matchParen[2].trim() : null;
  const clave = nombreLimpio.toLowerCase();
  const meta = TABLA_ANIMALES[clave];
  if (meta) return { nombre: nombreLimpio, numero: numeroExtraido || meta.numero, imagen: `img/${meta.slug}.png` };
  return { nombre: nombreLimpio || "Desconocido", numero: numeroExtraido || "--", imagen: `img/${clave.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-")}.png` };
}

function calcularTop3(registros, loteriaNombre, dias, fechaReferenciaMs) {
  const unDiaMs = 24 * 60 * 60 * 1000;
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
      if (actual) actual.salidas += 1;
      else conteo.set(llave, { nombre: info.nombre, numero: info.numero, imagen: info.imagen, salidas: 1 });
    }
  }
  const ordenados = Array.from(conteo.values()).sort((a, b) => b.salidas - a.salidas);
  if (ordenados.length <= 3) return ordenados;
  const umbralTercerLugar = ordenados[2].salidas;
  return ordenados.filter((entry) => entry.salidas >= umbralTercerLugar);
}

function calcularSuperPolla(loteria, turno, registros, fechaMaxMs) {
  const unDiaMs = 24 * 60 * 60 * 1000;
  const limite10Dias = fechaMaxMs - (10 * unDiaMs);
  const limite30Dias = fechaMaxMs - (30 * unDiaMs);
  const mapaAnimales = new Map();

  for (const r of registros) {
    if (r.loteria !== loteria) continue;
    const fMs = parseFechaUTC(r.fecha);
    if (Number.isNaN(fMs)) continue;

    if (fMs >= limite30Dias && fMs <= fechaMaxMs) {
      let horaStr = r.hora || "";
      let esManana = horaStr.includes("AM") || horaStr.includes("8:00") || horaStr.includes("9:00") || horaStr.includes("10:00") || horaStr.includes("11:00") || horaStr.includes("12:00 PM") || horaStr.includes("1:00 PM");
      let esTarde = horaStr.includes("3:00 PM") || horaStr.includes("4:00 PM") || horaStr.includes("5:00 PM") || horaStr.includes("6:00 PM") || horaStr.includes("7:00 PM") || horaStr.includes("2:00 PM");
      if (!horaStr) { esManana = true; esTarde = true; }

      const perteneceAlTurno = (turno === "manana" && esManana) || (turno === "tarde" && esTarde);
      if (perteneceAlTurno) {
        const info = obtenerInfoAnimal(r.animal);
        const llave = `${info.numero}|${info.nombre}`;
        let datos = mapaAnimales.get(llave) || { nombre: info.nombre, numero: info.numero, salidas3d: 0, salidasTotales: 0, ultimaFechaMs: 0, diasSinSalir: 0 };
        datos.salidasTotales += 1;
        if (fMs >= limite10Dias) {
            datos.salidas3d += 1;
            if (fMs > datos.ultimaFechaMs) datos.ultimaFechaMs = fMs;
        }
        mapaAnimales.set(llave, datos);
      }
    }
  }

  let lista = Array.from(mapaAnimales.values());
  lista.forEach(a => {
      if (a.ultimaFechaMs > 0) a.diasSinSalir = Math.floor((fechaMaxMs - a.ultimaFechaMs) / unDiaMs);
      else a.diasSinSalir = 999;
  });

  // FILTRO: Descartar a los que llevan más de 10 días sin salir
  lista = lista.filter(a => a.diasSinSalir <= 10);

  // Si no hay nadie, relajamos a 15 días
  if (lista.length === 0) {
      lista = Array.from(mapaAnimales.values()).filter(a => a.diasSinSalir <= 15 || a.diasSinSalir === 999);
  }

  lista.sort((a, b) => {
    if (b.salidas3d !== a.salidas3d) return b.salidas3d - a.salidas3d;
    return b.salidasTotales - a.salidasTotales;
  });

  return lista.slice(0, 6).map((a, index) => ({
    nombre: a.nombre,
    numero: a.numero,
    imagen: `img/${a.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-")}.png`,
    pts: (15 - index * 0.5).toFixed(1),
    salidas3d: a.salidas3d,
    salidasTotales: a.salidasTotales,
    diasSinSalir: a.diasSinSalir,
    motivo: a.salidas3d > 0 ? `Racha reciente (${a.salidas3d} salidas) y constancia (${a.salidasTotales}).` : `Constante en los últimos 30 días (${a.salidasTotales} salidas).`
  }));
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
  imgEl.alt = animalObj.nombre;
  imgEl.loading = "lazy";
  imgEl.onerror = function () { this.style.display = "none"; };
  const salidasEl = document.createElement("div");
  salidasEl.className = "animal-salidas";
  salidasEl.textContent = `SALIDAS: ${animalObj.salidas || animalObj.salidasTotales}`;
  col.append(nombreEl, numeroEl, imgEl, salidasEl);
  return col;
}

function renderizarDashboard() {
  const contenedor = document.getElementById("bloques-container");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  const listaResultados = typeof resultados !== "undefined" && Array.isArray(resultados) ? resultados : [];
  if (listaResultados.length === 0) {
    contenedor.innerHTML = `<p class="vacio-msg">No hay datos cargados en resultados.</p>`;
    return;
  }

  let fechaMaxMs = -Infinity;
  for (const r of listaResultados) {
    const ms = parseFechaUTC(r.fecha);
    if (!Number.isNaN(ms) && ms > fechaMaxMs) fechaMaxMs = ms;
  }

  // RENDERIZAR SUPER POLLA (NUEVO)
  const superPollaSection = document.createElement("section");
  superPollaSection.className = "bloque-rango";
  superPollaSection.innerHTML = `<h2 class="bloque-titulo" style="color: #38bdf8; border-bottom: none; text-align: center; font-size: 1.5rem;">SUPER POLLA INTELIGENTE</h2>`;
  
  const gridPolla = document.createElement("div");
  gridPolla.className = "loterias-grid";

  for (const loteria of LOTERIAS) {
    const cardLoteria = document.createElement("div");
    cardLoteria.className = "loteria-card";
    cardLoteria.innerHTML = `<h3 class="loteria-titulo">${loteria}</h3>`;
    
    const turnos = [
      { id: "manana", titulo: "Turno Mañana (9:00 AM a 1:00 PM)" },
      { id: "tarde", titulo: "Turno Tarde (3:00 PM a 7:00 PM)" }
    ];

    for (const turno of turnos) {
      const turnoDiv = document.createElement("div");
      turnoDiv.style.marginBottom = "15px";
      turnoDiv.innerHTML = `<h4 style="color: #fbbf24; margin: 5px 0; font-size: 0.9rem;">${turno.titulo}</h4>`;
      
      const topGrid = document.createElement("div");
      topGrid.className = "top3-columnas";
      
      const polla = calcularSuperPolla(loteria, turno.id, listaResultados, fechaMaxMs);
      
      if (polla.length === 0) {
        topGrid.innerHTML = `<div class="sin-datos" style="font-size: 0.8rem; padding: 5px;">Sin datos suficientes</div>`;
      } else {
        polla.forEach(animal => {
          const card = crearTarjetaAnimal(animal);
          // Ajustar el texto de salidas para la polla (es un Top 6, así que se ve pequeño)
          card.querySelector('.animal-salidas').textContent = `PTS: ${animal.pts}`;
          card.style.padding = "5px";
          card.querySelector('.animal-img').style.width = "40px";
          card.querySelector('.animal-img').style.height = "40px";
          card.querySelector('.animal-nombre').style.fontSize = "0.7rem";
          topGrid.appendChild(card);
        });
      }
      turnoDiv.appendChild(topGrid);
      cardLoteria.appendChild(turnoDiv);
    }
    gridPolla.appendChild(cardLoteria);
  }
  superPollaSection.appendChild(gridPolla);
  contenedor.appendChild(superPollaSection);

  // RENDERIZAR TOP 3 POR RANGOS (LO QUE YA TENÍAS)
  for (const dias of RANGOS_DIAS) {
    const bloque = document.createElement("section");
    bloque.className = "bloque-rango";
    bloque.innerHTML = `<h2 class="bloque-titulo">ÚLTIMOS ${dias} DÍAS</h2>`;
    const gridLoteria = document.createElement("div");
    gridLoteria.className = "loterias-grid";

    for (const loteria of LOTERIAS) {
      const cardLoteria = document.createElement("div");
      cardLoteria.className = "loteria-card";
      cardLoteria.innerHTML = `<h3 class="loteria-titulo">${loteria}</h3>`;
      const top3Grid = document.createElement("div");
      top3Grid.className = "top3-columnas";
      const topAnimals = calcularTop3(listaResultados, loteria, dias, fechaMaxMs);
      
      if (topAnimals.length === 0) {
        top3Grid.innerHTML = `<div class="sin-datos">Sin salidas en este rango</div>`;
      } else {
        topAnimals.forEach(animal => top3Grid.appendChild(crearTarjetaAnimal(animal)));
      }
      cardLoteria.appendChild(top3Grid);
      gridLoteria.appendChild(cardLoteria);
    }
    bloque.appendChild(gridLoteria);
    contenedor.appendChild(bloque);
  }
}

document.addEventListener("DOMContentLoaded", renderizarDashboard);
