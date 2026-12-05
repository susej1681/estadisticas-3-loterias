function calcularTop30(loteriaElegida) {
    const hoy = new Date();
    const hace30Dias = new Date();
    hace30Dias.setDate(hoy.getDate() - 30);

    const filtrados = resultados.filter(r => {
        const fechaResultado = new Date(r.fecha);
        return r.loteria === loteriaElegida && fechaResultado >= hace30Dias;
    });

    const conteo = {};
    filtrados.forEach(r => {
        conteo[r.animal] = (conteo[r.animal] || 0) + 1;
    });

    const top3 = Object.entries(conteo)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

    return top3; 
}

function mostrarEstadisticas() {
    const loterias = ["Lotto Activo", "Granjita", "Ruleta Activa"];
    
    loterias.forEach(lot => {
        const top = calcularTop30(lot);
        const contenedor = document.getElementById("resultado-" + lot.replace(" ", "-"));
        
        if (top.length === 0) {
            contenedor.innerHTML = "<p class='vacio'>No hay datos recientes.</p>";
            return;
        }

        let html = "<ul>";
        top.forEach(([animal, cantidad]) => {
            html += `<li><span class="animal-nombre">${animal}</span> <span class="animal-cantidad">${cantidad} salidas</span></li>`;
        });
        html += "</ul>";
        contenedor.innerHTML = html;
    });
}

window.onload = mostrarEstadisticas;
