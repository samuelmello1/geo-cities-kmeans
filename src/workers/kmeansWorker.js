/**
 * Calcula a distância euclidiana entre dois pontos
 */
const euclideanDistance = (city1, city2) => {
  const latDiff = city1.latitude - city2.latitude;
  const lonDiff = city1.longitude - city2.longitude;
  const popDiff = city1.normalizedPopulation - city2.normalizedPopulation;
  
  return Math.sqrt(
    latDiff * latDiff + 
    lonDiff * lonDiff + 
    popDiff * popDiff
  );
};

/**
 * Encontra o centroide mais próximo de uma cidade
 */
const findNearestCentroid = (city, centroids) => {
  let minDistance = Infinity;
  let nearestIndex = 0;
  
  centroids.forEach((centroid, index) => {
    const distance = euclideanDistance(city, centroid);
    if (distance < minDistance) {
      minDistance = distance;
      nearestIndex = index;
    }
  });
  
  return nearestIndex;
};

/**
 * Worker responsável por atribuir clusters a um subconjunto de cidades
 */
self.onmessage = (e) => {
  const { cities, centroids, iteration } = e.data;
  
  console.log(`Worker processando ${cities.length} cidades na iteração ${iteration}`);
  
  // Atribui cada cidade ao centroide mais próximo
  const clusteredCities = cities.map(city => ({
    ...city,
    cluster: findNearestCentroid(city, centroids)
  }));
  
  // Agrupa por cluster para calcular somas parciais
  const partialSums = centroids.map(() => ({
    count: 0,
    latitude: 0,
    longitude: 0,
    normalizedPopulation: 0
  }));
  
  clusteredCities.forEach(city => {
    const cluster = city.cluster;
    partialSums[cluster].count++;
    partialSums[cluster].latitude += city.latitude;
    partialSums[cluster].longitude += city.longitude;
    partialSums[cluster].normalizedPopulation += city.normalizedPopulation;
  });
  
  // Retorna cidades com clusters atribuídos + somas parciais
  self.postMessage({
    type: 'complete',
    cities: clusteredCities,
    partialSums
  });
};