// 🔹 cria o HTML de UMA cidade
const cityTemplate = (city) => {
  // Escapar aspas no JSON para evitar quebra do HTML
  const cityJson = JSON.stringify(city).replace(/"/g, '&quot;');
  
  return `
    <div class="city-card" data-id="${city.id}">
      <h3>${city.name}</h3>
      <p>País: ${city.country}</p>
      <p>População: ${city.population?.toLocaleString('pt-BR') ?? "N/A"}</p>
      <p>Lat: ${city.latitude?.toFixed(4) ?? 'N/A'} | Lon: ${city.longitude?.toFixed(4) ?? 'N/A'}</p>
      <button class="select-city-btn" data-city="${cityJson}">
        Selecionar
      </button>
    </div>
  `;
};

// 🔹 renderiza lista de cidades no painel
export const renderCities = (containerId, cities) => {
  const container = document.getElementById(containerId);

  if (!container) {
    console.error(`Container #${containerId} não encontrado`);
    return;
  }

  if (!cities || cities.length === 0) {
    container.innerHTML = "<p>Nenhuma cidade encontrada.</p>";
    return;
  }

  container.innerHTML = cities.map(cityTemplate).join("");
};