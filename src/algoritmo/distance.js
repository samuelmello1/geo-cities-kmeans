// 📄 algorithms/distance.js

/**
 * Calcula a distância euclidiana entre dois pontos no espaço 3D
 * (latitude, longitude, população normalizada)
 */
export const euclideanDistance = (city1, city2) => {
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
 * Normaliza a população para escala similar a lat/lon (0-100)
 */
export const normalizePopulation = (cities) => {
  const populations = cities
    .map(c => c.population || 0)
    .filter(p => p > 0);
  
  if (populations.length === 0) return cities;
  
  const minPop = Math.min(...populations);
  const maxPop = Math.max(...populations);
  const range = maxPop - minPop || 1;
  
  return cities.map(city => ({
    ...city,
    normalizedPopulation: ((city.population || 0) - minPop) / range * 100
  }));
};

/**
 * Encontra o centroide mais próximo de uma cidade
 */
export const findNearestCentroid = (city, centroids) => {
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
 * Calcula o novo centroide de um cluster
 */
export const calculateCentroid = (cities) => {
  if (cities.length === 0) {
    return { latitude: 0, longitude: 0, normalizedPopulation: 0 };
  }
  
  const sum = cities.reduce(
    (acc, city) => ({
      latitude: acc.latitude + city.latitude,
      longitude: acc.longitude + city.longitude,
      normalizedPopulation: acc.normalizedPopulation + city.normalizedPopulation
    }),
    { latitude: 0, longitude: 0, normalizedPopulation: 0 }
  );
  
  return {
    latitude: sum.latitude / cities.length,
    longitude: sum.longitude / cities.length,
    normalizedPopulation: sum.normalizedPopulation / cities.length
  };
};