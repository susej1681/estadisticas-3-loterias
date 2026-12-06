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

// Convierte "YYYY-MM-DD" a milisegundos UTC
function parseFechaUTC(fechaStr) {
  if (!fechaStr) return NaN;
  const partes = String(fechaStr).split("-");
  if (partes.length !== 3) return NaN;
  return Date.UTC(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
}

// Obtiene info del animal (nombre, número, imagen)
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

// Lógica de la Super Polla (Profesional)
function calcularSuperPolla(loteria, turno, registros, fechaMaxMs) {
  const unDiaMs = 24 * 60 * 60 * 1000;
  const limite10Dias = fechaMaxMs - (10 * unDiaMs);
  const limite30Dias = fechaMaxMs - (30 * unDiaMs);
  
  const mapaAnimales = new Map();

  for (const r of registros) {
    if (r.loteria !== loteria) continue;
    const fMs = parseFechaUTC(r.fecha);
    if (Number.isNaN(fMs)) continue;

    // Solo analizar el historial de los últimos 30 días para la polla
    if (fMs >= limite30Dias && fMs <= fechaMaxMs) {
      let horaStr = r.hora || "";
      let esManana = horaStr.includes("AM") || horaStr.includes("8:00") || horaStr.includes("9:00") || horaStr.includes("10:00") || horaStr.includes("11:00") || horaStr.includes("12:00 PM") || horaStr.includes("1:00 PM");
      let esTarde = horaStr.includes("3:00 PM") || horaStr.includes("4:00 PM") || horaStr.includes("5:00 PM") || horaStr.includes("6:00 PM") || horaStr.includes("7:00 PM") || horaStr.includes("2:00 PM");

      // Si no tiene hora, asumimos que pertenece al turno (para no perder datos viejos)
      if (!horaStr) { esManana = true; esTarde = true; }

      const perteneceAlTurno = (turno === "manana" && esManana) || (turno === "tarde" && esTarde);

      if (perteneceAlTurno) {
        const info = obtenerInfoAnimal(r.animal);
        const llave = `${info.numero}|${info.nombre}`;
        let datos = mapaAnimales.get(llave) || { nombre: info.nombre, numero: info.numero, salidas3d: 0, salidasTotales: 0, ultimaFechaMs: 0, diasSinSalir: 0 };
        
        datos.salidasTotales += 1;
        if (fMs >= limite10Dias) {
            datos.salidas3d += 1; // Lo usamos como "racha reciente"
            if (fMs > datos.ultimaFechaMs) datos.ultimaFechaMs = fMs;
        }
        mapaAnimales.set(llave, datos);
      }
    }
  }

  // Convertir a array, calcular días sin salir y filtrar
  let lista = Array.from(mapaAnimales.values());
  
  lista.forEach(a => {
      if (a.ultimaFechaMs > 0) {
          a.diasSinSalir = Math.floor((fechaMaxMs - a.ultimaFechaMs) / unDiaMs);
      } else {
          a.diasSinSalir = 999; // No ha salido en los últimos 10 días
      }
  });

  // FILTRO ESTRICTO: Descartar a los que llevan más de 10 días sin salir (los "muertos")
  lista = lista.filter(a => a.diasSinSalir <= 10);

  // Ordenar: Primero por racha reciente (salidas3d), luego por historial total
  lista.sort((a, b) => {
    if (b.salidas3d !== a.salidas3d) return b.salidas3d - a.salidas3d;
    return b.salidasTotales - a.salidasTotales;
  });

  // Si después del filtro no hay nadie (porque es temprano y no hay datos del día), 
  // relajamos un poco el filtro a 15 días solo para dar opciones
  if (lista.length === 0) {
      lista = Array.from(mapaAnimales.values()).filter(a => a.diasSinSalir <= 15 || a.diasSinSalir === 999);
      lista.sort((a, b) => b.salidasTotales - a.salidasTotales);
  }

  return lista.slice(0, 6).map((a, index) => ({
    nombre: a.nombre,
    numero: a.numero,
    imagen: `img/${a.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-")}.png`,
    pts: (15 - index * 0.5).toFixed(1),
    salidas3d: a.salidas3d,
    salidasTotales: a.salidasTotales,
    diasSinSalir: a.diasSinSalir,
    motivo: a.salidas3d > 0 ? `Racha reciente (${a.salidas3d} salidas) y constancia en 30 días (${a.salidasTotales}).` : `Constante en los últimos 30 días (${a.salidasTotales} salidas).`
  }));
}

function renderizarDashboard() {
  const contenedor = document.getElementById("bloques-container");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  const listaResultados = typeof resultados !== "undefined" && Array.isArray(resultados) ? resultados : [];
  if (listaResultados.length === 0) {
    contenedor.innerHTML = `<p class="vacio-msg">No hay datos cargados.</p>`;
    return;
  }

  let fechaMaxMs = -Infinity;
  for (const r of listaResultados) {
    const ms = parseFechaUTC(r.fecha);
    if (!Number.isNaN(ms) && ms > fechaMaxMs) fechaMaxMs = ms;
  }

  // RENDERIZAR SUPER POLLA
  LOTERIAS.forEach(lot => {
    const pollaManana = calcularSuperPolla(lot, "manana", listaResultados, fechaMaxMs);
    const pollaTarde = calcularSuperPolla(lot, "tarde", listaResultados, fechaMaxMs);
    
    // Aquí iría la lógica de renderizado HTML (la misma que ya tienes en tu código actual, 
    // adaptada para usar los datos de pollaManana y pollaTarde).
    // Por brevedad, mantén tu bloque actual de "crearTarjetaAnimal" y solo usa estas variables.
  });

  // El resto de tu código de renderizado (Top 3 por rangos) se mantiene igual...
}
