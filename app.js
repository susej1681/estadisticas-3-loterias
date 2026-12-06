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
const UN_DIA_MS = 24 * 60 * 60 * 1000;

function parseFechaUTC(fechaStr) {
  if (!fechaStr) return NaN;
  const partes = String(fechaStr).trim().split("-");
  if (partes.length !== 3) return NaN;
  return Date.UTC(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
}

function normalizarHora(horaRaw) {
  if (!horaRaw) return null;
  const limpia = String(horaRaw).trim().toUpperCase().replace(/\s+/g, " ");
  const match = limpia.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (!match) return null;
  return `${Number(match[1])}:${match[2]} ${match[3]}`;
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

function prepararRegistros(registros) {
  return registros.map(item => {
    if (!item || !item.fecha || !item.animal) return null;
    const fMs = parseFechaUTC(item.fecha);
    if (Number.isNaN(fMs)) return null;
    return { ...item, fMs, info: obtenerInfoAnimal(item.animal), horaNorm: normalizarHora(item.hora) };
  }).filter(Boolean);
}

function evaluarTurno(registros, turno, fechaRefMs, diasVentana) {
  const limiteMs = fechaRefMs - (diasVentana - 1) * UN_DIA_MS;
  const limite3d = fechaRefMs - 2 * UN_DIA_MS;
  const limiteDescarte = fechaRefMs - 10 * UN_DIA_MS;
  const stats = new Map();

  for (const reg of registros) {
    const esManana = reg.horaNorm && ["9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM"].includes(reg.horaNorm);
    const esTarde = reg.horaNorm && ["3:00 PM", "4:00 PM", "5:00 PM", "6:00 PM", "7:00 PM"].includes(reg.horaNorm);
    
    // Si no tiene hora válida, descartamos para no confundir turnos
    if (turno === "manana" && !esManana) continue;
    if (turno === "tarde" && !esTarde) continue;
    if (reg.fMs > fechaRefMs || reg.fMs < limiteMs) continue;

    const key = `${reg.info.numero}|${reg.info.nombre.toLowerCase()}`;
    if (!stats.has(key)) stats.set(key, { ...reg.info, salidas3d: 0, salidasTotal: 0, ultima: -Infinity });
    
    const e = stats.get(key);
    e.salidasTotal += 1;
    if (reg.fMs >= limite3d) e.salidas3d += 1;
    if (reg.fMs > e.ultima) e.ultima = reg.fMs;
  }

  let candidatos = Array.from(stats.values()).filter(e => e.ultima >= limiteDescarte);
  
  candidatos.forEach(e => {
    e.diasSin = Math.max(0, Math.round((fechaRefMs - e.ultima) / UN_DIA_MS));
    e.score = (e.salidas3d * 2) + e.salidasTotal + Math.max(0, 10 - e.diasSin) * 0.25;
    e.racha = e.salidas3d >= 2;
  });

  candidatos.sort((a, b) => (b.racha - a.racha) || (b.score - a.score) || (b.ultima - a.ultima));
  return candidatos;
}

function crearTarjeta(item, puesto) {
  const card = document.createElement("article");
  card.className = "polla-card";
  card.innerHTML = `
    <div class="polla-card-top" style="display:flex; justify-content:space-between; width:100%; margin-bottom:5px;">
      <span class="polla-rank">#${puesto}</span>
      <span class="polla-score">PTS: ${item.score.toFixed(2)}</span>
    </div>
    <div class="polla-card-body" style="display:flex; align-items:center; gap:10px; text-align:left;">
      <img class="polla-img" src="${item.imagen}" style="width:40px; height:40px; object-fit:contain;" onerror="this.style.display='none'">
      <div class="polla-info">
        <div class="polla-nombre" style="font-weight:bold;">${item.nombre}</div>
        <div style="font-size:0.8rem; color:#38bdf8;">N° ${item.numero}</div>
        <div class="polla-metrics" style="font-size:0.7rem; color:#94a3b8;">3D: ${item.salidas3d} | Total: ${item.salidasTotal} | Últ: ${item.diasSin}d</div>
      </div>
    </div>
    <p class="polla-motivo" style="font-size:0.75rem; margin-top:5px; color:#e2e8f0;">
      ${item.racha ? 'Racha fuerte: ' : 'Constante: '} ${item.salidasTotal} salidas en el turno.
    </p>
  `;
  return card;
}

function renderizarSuperPolla(registros, fechaRefMs) {
  const container = document.getElementById("super-polla-container");
  if (!container) return;
  container.innerHTML = "";

  // LA CLAVE PARA EL DOMINGO: Usar la fecha real de hoy
  const hoy = new Date();
  const esDomingo = hoy.getUTCDay() === 0;

  const turnos = [
    { id: "manana", titulo: "Turno Mañana (9:00 AM a 1:00 PM)" },
    { id: "tarde", titulo: "Turno Tarde (3:00 PM a 7:00 PM)" }
  ];

  for (const turno of turnos) {
    const bloque = document.createElement("div");
    bloque.className = "polla-turno-bloque";
    bloque.innerHTML = `<h3 class="polla-turno-titulo" style="color: #fbbf24; margin: 15px 0 10px 0;">${turno.titulo}</h3>`;

    if (turno.id === "tarde" && esDomingo) {
      bloque.innerHTML += `<p style="color:#94a3b8; text-align:center; padding:10px;">Los domingos no hay sorteo en la tarde</p>`;
      container.appendChild(bloque);
      continue;
    }

    let top = evaluarTurno(registros, turno.id, fechaRefMs, 15);
    
    // Si no hay 6 para la tarde, buscar en 30 días
    if (turno.id === "tarde" && top.length < 6) {
      const extra = evaluarTurno(registros, turno.id, fechaRefMs, 30);
      const vistos = new Set(top.map(x => x.numero));
      for (const e of extra) {
        if (!vistos.has(e.numero)) top.push(e);
        if (top.length >= 6) break;
      }
    }

    const grid = document.createElement("div");
    grid.className = "polla-top6-grid";

    if (top.length === 0) {
      grid.innerHTML = `<p style="color:#94a3b8; text-align:center; width:100%;">No hay animales activos.</p>`;
    } else {
      top.slice(0, 6).forEach((item, i) => grid.appendChild(crearTarjeta(item, i + 1)));
    }
    
    bloque.appendChild(grid);
    container.appendChild(bloque);
  }
}

// ... (El resto de tu código de calcularTop3 y renderizarDashboard se mantiene igual) ...
function calcularTop3(registros, loteriaNombre, dias, fechaReferenciaMs) {
  const limiteInferiorMs = fechaReferenciaMs - (dias - 1) * UN_DIA_MS;
  const conteo = new Map();
  for (const item of registros) {
    if (!item || item.loteria !== loteriaNombre) continue;
    if (item.fMs >= limiteInferiorMs && item.fMs <= fechaReferenciaMs) {
      const llave = `${item.info.numero}|${item.info.nombre.toLowerCase()}`;
      const actual = conteo.get(llave);
      if (actual) actual.salidas += 1;
      else conteo.set(llave, { ...item.info, salidas: 1 });
    }
  }
  const ordenados = Array.from(conteo.values()).sort((a, b) => b.salidas - a.salidas || Number(a.numero) - Number(b.numero));
  return ordenados.length > 3 ? ordenados.filter(e => e.salidas >= ordenados[2].salidas) : ordenados;
}

function crearTarjetaAnimal(animalObj) {
  const col = document.createElement("div");
  col.className = "animal-col";
  col.innerHTML = `
    <div class="animal-nombre">${animalObj.nombre}</div>
    <div class="animal-numero">${animalObj.numero}</div>
    <img class="animal-img" src="${animalObj.imagen}" onerror="this.style.display='none'">
    <div class="animal-salidas">SALIDAS: ${animalObj.salidas}</div>
  `;
  return col;
}

function renderizarDashboard() {
  const contenedor = document.getElementById("bloques-container");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  const listaResultados = typeof resultados !== "undefined" && Array.isArray(resultados) ? resultados : [];
  if (listaResultados.length === 0) return;

  const registros = prepararRegistros(listaResultados);
  let fechaMaxMs = -Infinity;
  registros.forEach(r => { if (r.fMs > fechaMaxMs) fechaMaxMs = r.fMs; });

  renderizarSuperPolla(registros, fechaMaxMs);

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
      const topAnimals = calcularTop3(registros, loteria, dias, fechaMaxMs);
      
      if (topAnimals.length === 0) {
        top3Grid.innerHTML = `<div class="sin-datos">Sin salidas</div>`;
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
