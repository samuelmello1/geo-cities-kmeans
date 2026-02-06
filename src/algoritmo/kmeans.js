import { createKmeansWorkers } from '../workers/workerManager.js';
import { 
  normalizePopulation, 
  findNearestCentroid, 
  calculateCentroid 
} from './distance.js';

/**
 * Inicializa K centroides aleatórios
 */
const initializeCentroids = (cities, k) => {
  const shuffled = [...cities].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, k);
};

/**
 * Atribui cada cidade ao cluster mais próximo
 */
const assignClusters = (cities, centroids) => {
  return cities.map(city => ({
    ...city,
    cluster: findNearestCentroid(city, centroids)
  }));
};

/**
 * Recalcula os centroides baseado nas cidades atribuídas
 */
const updateCentroids = (cities, k) => {
  const clusters = Array.from({ length: k }, () => []);
  
  // Agrupa cidades por cluster
  cities.forEach(city => {
    clusters[city.cluster].push(city);
  });
  
  // Calcula novo centroide de cada cluster
  return clusters.map(calculateCentroid);
};

/**
 * Verifica se os centroides convergiram
 */
const hasConverged = (oldCentroids, newCentroids, threshold = 0.001) => {
  return oldCentroids.every((old, i) => {
    const newC = newCentroids[i];
    const latDiff = Math.abs(old.latitude - newC.latitude);
    const lonDiff = Math.abs(old.longitude - newC.longitude);
    const popDiff = Math.abs(old.normalizedPopulation - newC.normalizedPopulation);
    
    return latDiff < threshold && lonDiff < threshold && popDiff < threshold;
  });
};

/**
 * K-means sequencial (não paralelo - versão base)
 */
export const kmeansSequential = (cities, k, maxIterations = 100) => {
  console.log(` Iniciando K-means sequencial: ${cities.length} cidades, k=${k}`);
  
  // Normaliza população
  const normalizedCities = normalizePopulation(cities);
  
  // Inicializa centroides
  let centroids = initializeCentroids(normalizedCities, k);
  let clusteredCities = normalizedCities;
  let iterations = 0;
  
  while (iterations < maxIterations) {
    // Atribui clusters
    clusteredCities = assignClusters(clusteredCities, centroids);
    
    // Recalcula centroides
    const newCentroids = updateCentroids(clusteredCities, k);
    
    // Verifica convergência
    if (hasConverged(centroids, newCentroids)) {
      console.log(` K-means convergiu em ${iterations + 1} iterações`);
      break;
    }
    
    centroids = newCentroids;
    iterations++;
  }
  
  if (iterations === maxIterations) {
    console.warn(` K-means atingiu máximo de ${maxIterations} iterações`);
  }
  
  return {
    cities: clusteredCities,
    centroids,
    iterations: iterations + 1
  };
};

/**
 * Prepara dados para processamento paralelo
 */
export const splitDataForWorkers = (cities, numWorkers) => {
  const chunkSize = Math.ceil(cities.length / numWorkers);
  
  return Array.from({ length: numWorkers }, (_, i) => {
    const start = i * chunkSize;
    const end = Math.min(start + chunkSize, cities.length);
    return cities.slice(start, end);
  });
};




/**
 * K-means paralelo usando Web Workers
 */
export const kmeansParallel = async (cities, k, numWorkers = 4, maxIterations = 100) => {
  console.log(` Iniciando K-means paralelo: ${cities.length} cidades, k=${k}, workers=${numWorkers}`);
  
  // Normaliza população
  const normalizedCities = normalizePopulation(cities);
  
  // Divide dados entre workers
  const cityChunks = splitDataForWorkers(normalizedCities, numWorkers);
  
  // Inicializa centroides
  let centroids = initializeCentroids(normalizedCities, k);
  let iterations = 0;
  
  // Cria workers
  const workers = Array.from({ length: numWorkers }, () => 
    new Worker(new URL('../workers/kmeansWorker.js', import.meta.url), { type: 'module' })
  );
  
  while (iterations < maxIterations) {
    // Distribui trabalho entre workers
    const promises = workers.map((worker, index) => {
      return new Promise((resolve) => {
        worker.onmessage = (e) => resolve(e.data);
        worker.postMessage({
          cities: cityChunks[index],
          centroids,
          iteration: iterations
        });
      });
    });
    
    // Aguarda todos os workers
    const results = await Promise.all(promises);
    
    // Combina resultados
    const allCities = results.flatMap(r => r.cities);
    const allPartialSums = results.map(r => r.partialSums);
    
    // Calcula novos centroides
    const newCentroids = centroids.map((_, clusterIndex) => {
      const sums = allPartialSums.reduce((acc, partial) => ({
        count: acc.count + partial[clusterIndex].count,
        latitude: acc.latitude + partial[clusterIndex].latitude,
        longitude: acc.longitude + partial[clusterIndex].longitude,
        normalizedPopulation: acc.normalizedPopulation + partial[clusterIndex].normalizedPopulation
      }), { count: 0, latitude: 0, longitude: 0, normalizedPopulation: 0 });
      
      return sums.count > 0 ? {
        latitude: sums.latitude / sums.count,
        longitude: sums.longitude / sums.count,
        normalizedPopulation: sums.normalizedPopulation / sums.count
      } : centroids[clusterIndex]; // Mantém centroide se cluster vazio
    });
    
    // Verifica convergência
    if (hasConverged(centroids, newCentroids)) {
      console.log(` K-means paralelo convergiu em ${iterations + 1} iterações`);
      workers.forEach(w => w.terminate());
      
      return {
        cities: allCities,
        centroids: newCentroids,
        iterations: iterations + 1
      };
    }
    
    centroids = newCentroids;
    iterations++;
  }
  
  console.warn(` K-means atingiu máximo de ${maxIterations} iterações`);
  workers.forEach(w => w.terminate());
  
  return {
    cities: allCities,
    centroids,
    iterations
  };
};