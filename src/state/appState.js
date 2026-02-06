export const createInitialState = (cachedDataset = []) => ({
  cities: [],
  selectedCities: [],
  currentPage: 1,
  bigDataset: cachedDataset,
  clusteredData: null // ← NOVO: armazena resultado do K-means
});