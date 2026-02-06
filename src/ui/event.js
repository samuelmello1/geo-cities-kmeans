export const setupPaginationEvents = (getState, loadCitiesPage) => {
  const nextBtn = document.getElementById("nextPage");
  const prevBtn = document.getElementById("prevPage");

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      const state = getState();
      loadCitiesPage(state.currentPage + 1);
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      const state = getState();
      if (state.currentPage > 1) {
        loadCitiesPage(state.currentPage - 1);
      } else {
        alert("Você já está na primeira página!");
      }
    });
  }
};

export const setupBigDatasetEvent = (loadBigDataset) => {
  const btn = document.getElementById("loadBigDatasetBtn");
  
  if (btn) {
    btn.addEventListener("click", loadBigDataset);
  }
};

export const setupCitySelectionEvents = (getState, setState, renderSelectedCities) => {
  document.addEventListener("click", (e) => {
    
    //  Selecionar cidade
    if (e.target.classList.contains("select-city-btn")) {
      try {
        const cityData = e.target.dataset.city;
        const city = JSON.parse(cityData);

        const state = getState();
        const alreadyAdded = state.selectedCities.find(c => c.id === city.id);
        
        if (alreadyAdded) {
          alert(`${city.name} já foi selecionada!`);
          return;
        }

        const newState = {
          ...state,
          selectedCities: [...state.selectedCities, city]
        };

        setState(newState);
        renderSelectedCities("selectedContainer", newState.selectedCities);
        
        console.log(`Cidade adicionada: ${city.name}`);
      } catch (error) {
        console.error("Erro ao selecionar cidade:", error);
        alert("Erro ao selecionar cidade. Tente novamente.");
      }
    }

    //Remover cidade
    if (e.target.classList.contains("remove-btn")) {
      const id = Number(e.target.dataset.id);

      const state = getState();

      const newState = {
        ...state,
        selectedCities: state.selectedCities.filter(c => c.id !== id)
      };

      setState(newState);
      renderSelectedCities("selectedContainer", newState.selectedCities);
      
      console.log(`Cidade removida (ID: ${id})`);
    }
  });
};