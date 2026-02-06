/**
 * Gera uma cor única para cada cluster
 */
const getClusterColor = (clusterIndex, totalClusters) => {
  const hue = (clusterIndex * 360) / totalClusters;
  return `hsl(${hue}, 70%, 60%)`;
};

/**
 * Renderiza os clusters agrupados
 */
export const renderClusters = (containerId, clusteredData) => {
  const container = document.getElementById(containerId);
  
  if (!container) {
    console.error(` Container #${containerId} não encontrado`);
    return;
  }

  const { cities, centroids, iterations } = clusteredData;
  
  // Agrupa cidades por cluster
  const clusters = centroids.map(() => []);
  cities.forEach(city => {
    clusters[city.cluster].push(city);
  });

  // Limpa container
  container.innerHTML = '';

  // Header com estatísticas
  const header = document.createElement('div');
  header.className = 'clusters-header';
  header.innerHTML = `
    <h3>📊 Resultados do K-means</h3>
    <p>Total de cidades: ${cities.length}</p>
    <p>Número de clusters: ${centroids.length}</p>
    <p>Iterações até convergência: ${iterations}</p>
  `;
  container.appendChild(header);

  // Renderiza cada cluster
  clusters.forEach((clusterCities, index) => {
    const clusterDiv = document.createElement('div');
    clusterDiv.className = 'cluster-group';
    clusterDiv.style.borderLeft = `5px solid ${getClusterColor(index, centroids.length)}`;

    const centroid = centroids[index];
    
    clusterDiv.innerHTML = `
      <div class="cluster-header" style="background-color: ${getClusterColor(index, centroids.length)}20;">
        <h4>Cluster ${index + 1}</h4>
        <p>Tamanho: ${clusterCities.length} cidades</p>
        <p>Centroide: Lat ${centroid.latitude.toFixed(2)}, Lon ${centroid.longitude.toFixed(2)}</p>
      </div>
      <div class="cluster-cities" id="cluster-${index}">
        ${clusterCities.length === 0 
          ? '<p class="empty-cluster">Cluster vazio</p>' 
          : clusterCities.slice(0, 10).map(city => `
              <div class="cluster-city-item">
                <strong>${city.name}</strong> - ${city.country || 'N/A'}
                <br>
                <small>
                  Lat: ${city.latitude.toFixed(2)}, 
                  Lon: ${city.longitude.toFixed(2)}, 
                  Pop: ${city.population?.toLocaleString('pt-BR') || 'N/A'}
                </small>
              </div>
            `).join('')
        }
        ${clusterCities.length > 10 
          ? `<p class="more-cities">... e mais ${clusterCities.length - 10} cidades</p>` 
          : ''
        }
      </div>
    `;

    container.appendChild(clusterDiv);
  });
};

/**
 * Limpa a visualização de clusters
 */
export const clearClusters = (containerId) => {
  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = '<p>Execute o K-means para ver os clusters.</p>';
  }
};