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

const TURNOS_POLLA = [
  {
    id: "manana",
    titulo: "Turno Mañana (9:00 AM a 1:00 PM)",
    horasPermitidas: new Set(["9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM"])
  },
  {
    id: "tarde",
    titulo: "Turno Tarde (3:00 PM a 7:00 PM)",
    horasPermitidas: new Set(["3:00 PM", "4:00 PM", "5:00 PM", "6:00 PM", "7:00 PM"])
  }
];

const UN_DIA_MS = 24 * 60 * 60 * 1000;

function parseFechaUTC(fechaStr) {
  if (!fechaStr) return NaN;
  const partes = String(fechaStr).trim().split("-");
  if (partes.length !== 3) return NaN;
  const anio = Number(partes[0]);
  const mes = Number(partes[1]) - 1;
  const dia = Number(partes[2]);
  return Date.UTC(anio, mes, dia);
}

function normalizarHora(horaRaw) {
  if (!horaRaw) return null;
  const limpia = String(horaRaw).trim().toUpperCase().replace(/\s+/g, " ");
  const match = limpia.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (!match) return null;
  const horaNum = Number(match[1]);
  const minStr = match[2];
  const periodo = match[3];
  return `${horaNum}:${minStr} ${periodo}`;
}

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
      imagen: `${meta.slug}.png`
    };
  }

  return {
    nombre: nombreLimpio || "Desconocido",
    numero: numeroExtraido || "--",
    imagen: `${clave.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-")}.png`
  };
}

// Prepara los registros asegurando que cada uno tenga turno asignado
// (usa registro.hora si existe; si no existe, asigna turno por bloque horario diario)
function prepararRegistrosConTurno(registros) {
  const contadorPorFechaLoteria = new Map();

  return registros
    .map((item) => {
      if (!item || !item.fecha || !item.animal) return null;
      const fMs = parseFechaUTC(item.fecha);
      if (Number.isNaN(fMs)) return null;

      const loteria = item.loteria || "Lotto Activo";
      const horaNorm = normalizarHora(item.hora);
      let turno = null;

      if (horaNorm) {
        if (TURNOS_POLLA[0].horasPermitidas.has(horaNorm)) turno = "manana";
        else if (TURNOS_POLLA[1].horasPermitidas.has(horaNorm)) turno = "tarde";
      } else {
        const claveGrupo = `${item.fecha}|${loteria}`;
        const idx = contadorPorFechaLoteria.get(claveGrupo) || 0;
        contadorPorFechaLoteria.set(claveGrupo, idx + 1);
        // Distribución estándar de sorteos del día: primeros 5 -> mañana, siguientes -> tarde
        if (idx < 5) turno = "manana";
        else if (idx >= 7 && idx <= 11) turno = "tarde";
        else turno = idx % 2 === 0 ? "manana" : "tarde";
      }

      const info = obtenerInfoAnimal(item.animal);
      return {
        fecha: item.fecha,
        fMs,
        loteria,
        hora: horaNorm,
        turno,
        info
      };
    })
    .filter(Boolean);
}

// Calcula el Top 6 de Super Polla Inteligente para un turno específico
function calcularSuperPollaTurno(registrosPreparados, turnoId, fechaReferenciaMs) {
  const limite15DiasMs = fechaReferenciaMs - 14 * UN_DIA_MS;
  const limite3DiasMs = fechaReferenciaMs - 2 * UN_DIA_MS;
  const limiteDescarte10DiasMs = fechaReferenciaMs - 10 * UN_DIA_MS;

  const stats = new Map();

  for (const reg of registrosPreparados) {
    if (reg.turno !== turnoId) continue;
    if (reg.fMs > fechaReferenciaMs || reg.fMs < limite15DiasMs) continue;

    const key = `${reg.info.numero}|${reg.info.nombre.toLowerCase()}`;
    if (!stats.has(key)) {
      stats.set(key, {
        nombre: reg.info.nombre,
        numero: reg.info.numero,
        imagen: reg.info.imagen,
        salidas3d: 0,
        salidas15d: 0,
        ultimaSalidaMs: -Infinity,
        loteriasVistas: new Set()
      });
    }

    const entry = stats.get(key);
    entry.salidas15d += 1;
    if (reg.fMs >= limite3DiasMs) {
      entry.salidas3d += 1;
    }
    if (reg.fMs > entry.ultimaSalidaMs) {
      entry.ultimaSalidaMs = reg.fMs;
    }
    entry.loteriasVistas.add(reg.loteria);
  }

  const candidatos = [];

  for (const entry of stats.values()) {
    // 1. Filtro de Descarte: eliminar si lleva más de 10 días sin salir en el horario
    if (entry.ultimaSalidaMs < limiteDescarte10DiasMs) {
      continue;
    }

    const diasSinSalir = Math.max(0, Math.round((fechaReferenciaMs - entry.ultimaSalidaMs) / UN_DIA_MS));
    const rachaFuerte3d = entry.salidas3d >= 2;

    // 2. Filtro de Racha Corta (Peso 2) + 3. Filtro de Historial (Peso 1)
    // Prioriza fuertemente la racha reciente en los últimos 3 días sobre el acumulado histórico
    const pesoRacha = entry.salidas3d * 2 + (rachaFuerte3d ? 4 : 0);
    const pesoHistorial = entry.salidas15d * 1;
    const bonoFrescura = Math.max(0, 10 - diasSinSalir) * 0.25;
    const score = Number((pesoRacha + pesoHistorial + bonoFrescura).toFixed(2));

    let motivo = "";
    if (rachaFuerte3d && entry.salidas15d >= 3) {
      motivo = `Racha fuerte en los últimos 3 días (${entry.salidas3d} salidas) y constante en 15 días (${entry.salidas15d}).`;
    } else if (rachaFuerte3d) {
      motivo = `Racha fuerte en los últimos 3 días (${entry.salidas3d} salidas en el turno).`;
    } else if (entry.salidas3d === 1 && diasSinSalir <= 2) {
      motivo = `Salida fresca en los últimos 3 días y ${entry.salidas15d} apariciones en 15 días.`;
    } else {
      motivo = `Activo en los últimos 10 días con ${entry.salidas15d} salidas en el turno (última hace ${diasSinSalir}d).`;
    }

    candidatos.push({
      ...entry,
      diasSinSalir,
      rachaFuerte3d,
      score,
      motivo
    });
  }

  candidatos.sort((a, b) => {
    if (b.rachaFuerte3d !== a.rachaFuerte3d) return b.rachaFuerte3d ? 1 : -1;
    if (b.salidas3d !== a.salidas3d) return b.salidas3d - a.salidas3d;
    if (b.score !== a.score) return b.score - a.score;
    if (b.ultimaSalidaMs !== a.ultimaSalidaMs) return b.ultimaSalidaMs - a.ultimaSalidaMs;
    return Number(a.numero) - Number(b.numero);
  });

  return candidatos.slice(0, 6);
}

// Calcula posibles reenganches / sorpresas (3 a 7 días sin salir en el turno, con buen respaldo en 15 días)
function calcularPosiblesSorpresasTurno(registrosPreparados, turnoId, fechaReferenciaMs) {
  if (!Array.isArray(registrosPreparados) || Number.isNaN(fechaReferenciaMs)) return [];

  const limite15DiasMs = fechaReferenciaMs - 14 * UN_DIA_MS;
  const limite3DiasMs = fechaReferenciaMs - 2 * UN_DIA_MS;
  const stats = new Map();

  for (const reg of registrosPreparados) {
    if (!reg || reg.turno !== turnoId) continue;
    if (reg.fMs > fechaReferenciaMs || reg.fMs < limite15DiasMs) continue;

    const key = `${reg.info.numero}|${reg.info.nombre.toLowerCase()}`;
    if (!stats.has(key)) {
      stats.set(key, {
        nombre: reg.info.nombre,
        numero: reg.info.numero,
        imagen: reg.info.imagen,
        salidas3d: 0,
        salidas15d: 0,
        ultimaSalidaMs: -Infinity
      });
    }

    const entry = stats.get(key);
    entry.salidas15d += 1;
    if (reg.fMs >= limite3DiasMs) {
      entry.salidas3d += 1;
    }
    if (reg.fMs > entry.ultimaSalidaMs) {
      entry.ultimaSalidaMs = reg.fMs;
    }
  }

  const sorpresas = [];
  for (const entry of stats.values()) {
    if (entry.salidas3d > 0 || entry.salidas15d < 2 || !Number.isFinite(entry.ultimaSalidaMs)) {
      continue;
    }

    const diasSinSalir = Math.max(0, Math.round((fechaReferenciaMs - entry.ultimaSalidaMs) / UN_DIA_MS));
    if (diasSinSalir >= 3 && diasSinSalir <= 7) {
      sorpresas.push({
        ...entry,
        diasSinSalir,
        rachaFuerte3d: false,
        score: Number((entry.salidas15d * 1.5 + (8 - diasSinSalir) * 0.5).toFixed(2)),
        motivo: `Posible reenganche: ${entry.salidas15d} salidas en 15 días y lleva ${diasSinSalir}d sin caer en este turno.`
      });
    }
  }

  sorpresas.sort((a, b) => {
    if (b.salidas15d !== a.salidas15d) return b.salidas15d - a.salidas15d;
    if (a.diasSinSalir !== b.diasSinSalir) return a.diasSinSalir - b.diasSinSalir;
    return Number(a.numero) - Number(b.numero);
  });

  return sorpresas.slice(0, 3);
}

function crearTarjetaPolla(item, puesto, esSorpresa = false) {
  const card = document.createElement("article");
  card.className = `polla-card ${item.rachaFuerte3d ? "racha-alta" : ""} ${esSorpresa ? "polla-sorpresa" : ""}`.trim();

  const topRow = document.createElement("div");
  topRow.className = "polla-card-top";

  const rankBadge = document.createElement("span");
  rankBadge.className = "polla-rank";
  rankBadge.textContent = esSorpresa ? `SORPRESA #${puesto}` : `#${puesto}`;

  const scoreBadge = document.createElement("span");
  scoreBadge.className = "polla-score";
  scoreBadge.textContent = esSorpresa ? `${item.diasSinSalir}D SIN SALIR` : `PTS: ${item.score}`;

  topRow.append(rankBadge, scoreBadge);

  const bodyRow = document.createElement("div");
  bodyRow.className = "polla-card-body";

  const imgEl = document.createElement("img");
  imgEl.className = "polla-img";
  imgEl.src = item.imagen;
  imgEl.alt = `${item.nombre} (${item.numero})`;
  imgEl.loading = "lazy";
  imgEl.onerror = function () {
    this.style.display = "none";
  };

  const infoCol = document.createElement("div");
  infoCol.className = "polla-info";

  const nombreEl = document.createElement("div");
  nombreEl.className = "polla-nombre";
  nombreEl.textContent = item.nombre;

  const numeroEl = document.createElement("span");
  numeroEl.className = "polla-numero";
  numeroEl.textContent = `N° ${item.numero}`;

  const metricsEl = document.createElement("div");
  metricsEl.className = "polla-metrics";
  metricsEl.textContent = `3D: ${item.salidas3d} | 15D: ${item.salidas15d} | Últ: ${item.diasSinSalir}d`;

  infoCol.append(nombreEl, numeroEl, metricsEl);
  bodyRow.append(imgEl, infoCol);

  const motivoEl = document.createElement("p");
  motivoEl.className = "polla-motivo";
  motivoEl.textContent = item.motivo;

  card.append(topRow, bodyRow, motivoEl);
  return card;
}

function renderizarSuperPolla(registrosPreparados, fechaMaxMs) {
  const contenedor = document.getElementById("super-polla-container");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  if (!Array.isArray(registrosPreparados) || registrosPreparados.length === 0 || Number.isNaN(fechaMaxMs)) {
    contenedor.innerHTML = `<p class="vacio-msg">Sin datos suficientes para calcular Super Polla Inteligente.</p>`;
    return;
  }

  for (const turno of TURNOS_POLLA) {
    const seccionTurno = document.createElement("div");
    seccionTurno.className = "polla-turno-bloque";

    const headerTurno = document.createElement("div");
    headerTurno.className = "polla-turno-header";

    const tituloTurno = document.createElement("h3");
    tituloTurno.className = "polla-turno-titulo";
    tituloTurno.textContent = turno.titulo;

    const badgeTop = document.createElement("span");
    badgeTop.className = "polla-badge-top6";
    badgeTop.textContent = "TOP 6 RECOMENDADOS";

    headerTurno.append(tituloTurno, badgeTop);
    seccionTurno.appendChild(headerTurno);

    const gridTop6 = document.createElement("div");
    gridTop6.className = "polla-top6-grid";

    const top6 = calcularSuperPollaTurno(registrosPreparados, turno.id, fechaMaxMs);
    if (top6.length === 0) {
      const vacio = document.createElement("div");
      vacio.className = "sin-datos";
      vacio.textContent = "No hay animales activos dentro del filtro de ≤ 10 días en este turno.";
      gridTop6.appendChild(vacio);
    } else {
      top6.forEach((item, idx) => {
        gridTop6.appendChild(crearTarjetaPolla(item, idx + 1, false));
      });
    }

    seccionTurno.appendChild(gridTop6);

    const sorpresas = calcularPosiblesSorpresasTurno(registrosPreparados, turno.id, fechaMaxMs);
    if (sorpresas.length > 0) {
      const subBloqueSorpresa = document.createElement("div");
      subBloqueSorpresa.className = "polla-sorpresa-bloque";

      const tituloSorpresa = document.createElement("h4");
      tituloSorpresa.className = "polla-sorpresa-titulo";
      tituloSorpresa.textContent = "Posible sorpresa / Reenganche (3 a 7 días sin salir)";
      subBloqueSorpresa.appendChild(tituloSorpresa);

      const gridSorpresa = document.createElement("div");
      gridSorpresa.className = "polla-top6-grid";
      sorpresas.forEach((item, idx) => {
        gridSorpresa.appendChild(crearTarjetaPolla(item, idx + 1, true));
      });

      subBloqueSorpresa.appendChild(gridSorpresa);
      seccionTurno.appendChild(subBloqueSorpresa);
    }

    contenedor.appendChild(seccionTurno);
  }
}

// --- SECCIÓN TOP 3 POR RANGOS DE DÍAS (7, 15, 30, 45, 60) ---

function calcularTop3(registros, loteriaNombre, dias, fechaReferenciaMs) {
  const limiteInferiorMs = fechaReferenciaMs - (dias - 1) * UN_DIA_MS;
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
    renderizarSuperPolla([], NaN);
    return;
  }

  let fechaMaxMs = -Infinity;
  for (const r of listaResultados) {
    const ms = parseFechaUTC(r.fecha);
    if (!Number.isNaN(ms) && ms > fechaMaxMs) {
      fechaMaxMs = ms;
    }
  }

  const registrosPreparados = prepararRegistrosConTurno(listaResultados);
  renderizarSuperPolla(registrosPreparados, fechaMaxMs);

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
