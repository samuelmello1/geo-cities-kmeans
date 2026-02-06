export const renderSelectedCities = (containerId, cities) => {
  const container = document.getElementById(containerId);
  
  if (!container) {
    console.error(`Container #${containerId} não encontrado`);
    return;
  }

  container.innerHTML = "";

  if (!cities || cities.length === 0) {
    container.innerHTML = "<p>Nenhuma cidade selecionada.</p>";
    return;
  }

  cities.forEach(city => {
    const div = document.createElement("div");
    div.className = "selected-city";

    div.innerHTML = `
      <strong>${city.name || city.city}</strong> - ${city.country || city.countryCode || 'N/A'}
      <button class="remove-btn" data-id="${city.id}">
        ❌ Remover
      </button>
    `;

    container.appendChild(div);
  });
};