// 📄 main.js (VERSÃO COMPLETA)

import { createGeoDBClient } from "./api/geodb.js";
import { renderSelectedCities } from "./ui/renderSelected.js";
import { renderClusters, clearClusters } from "./ui/renderClusters.js";
import { createWorkers } from "./workers/workerManager.js";
import { createInitialState } from "./state/appState.js";
import { renderCities } from "./ui/renderCities.js";
import { kmeansParallel } from "./algoritmo/kmeans.js";

import {
  setupPaginationEvents,
  setupCitySelectionEvents,
  setupBigDatasetEvent
} from "./ui/event.js";
import {
  loadCacheFromStorage,
  saveCacheToStorage
} from "./state/cache.js";

const API_KEY = "cc7c1a0732mshd58a29a817df3ecp10f0b7jsnd4d31cd754a8"
const geoDB = createGeoDBClient(API_KEY);

let state = createInitialState([]);

const getState = () => state;
const setState = (newState) => { 
  state = newState; 
};

// =====================
// PAGINAÇÃO NORMAL (UI)
// =====================
const loadCitiesPage = async (page) => {
  try {
    console.log("Chamando API página:", page);
    
    const cities = await geoDB.fetchCitiesPage({ page, limit: 10 });
    
    console.log(" API respondeu:", cities.length, "cidades");

    const newState = {
      ...getState(),
      cities: cities,
      currentPage: page
    };

    setState(newState);
    renderCities("citiesContainer", newState.cities);
    
  } catch (error) {
    console.error("Erro ao carregar página:", error);
    alert(`Erro ao carregar cidades: ${error.message}`);
  }
};

// =====================
// FINALIZA CARGA DAS 10K
// =====================
export const finishBigDatasetLoad = async (cities) => {
  const newState = { ...getState(), bigDataset: cities };
  setState(newState);

  try {
    await saveCacheToStorage(cities);
    console.log("Dataset salvo em cache:", cities.length, "cidades");
    alert(` ${cities.length} cidades carregadas e salvas no navegador!`);
    
    // Habilita botão de K-means
    const kmeansBtn = document.getElementById('runKmeansBtn');
    kmeansBtn.disabled = false;
    
  } catch (error) {
    console.error(" Erro ao salvar no IndexedDB:", error);
    alert(` ${cities.length} cidades carregadas, mas erro ao salvar localmente.`);
  }
};

// =====================
// CARGA PARALELA 10K
// =====================
const loadBigDataset = () => {
  const TOTAL_PAGES = 1000;
  
  console.log(" Iniciando carga de 10k cidades...");
  console.log(" Tempo estimado: ~20 minutos");

  const worker = new Worker(
    new URL("./workers/citiesWorker.js", import.meta.url), 
    { type: 'module' }
  );
  
  const startTime = Date.now();
  const btn = document.getElementById('loadBigDatasetBtn');
  
  btn.disabled = true;
  btn.textContent = 'Carregando... 0/1000';
  
  worker.postMessage({
    pages: Array.from({ length: TOTAL_PAGES }, (_, i) => i),
    apiKey: API_KEY
  });

  worker.onmessage = (e) => {
    const message = e.data;
    
    if (message.type === 'progress') {
      const percent = ((message.page / message.total) * 100).toFixed(1);
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const avgDelay = message.currentDelay || 1500;
      const remaining = Math.floor((message.total - message.page) * (avgDelay / 1000));
      
      btn.textContent = `Carregando... ${message.page}/${message.total} (${percent}%)`;
      console.log(
        `📊 ${message.page}/${message.total} páginas | ` +
        `${message.cities} cidades | ` +
        `Delay: ${avgDelay}ms | ` +
        `${elapsed}s / ~${remaining}s restantes`
      );
      return;
    }
    
    if (message.type === 'fatal_error') {
      alert(`❌ ${message.message}`);
      btn.disabled = false;
      btn.textContent = '📦 Carregar 10k cidades';
      worker.terminate();
      return;
    }
    
    if (message.type === 'complete') {
      const totalTime = Math.floor((Date.now() - startTime) / 1000);
      console.log(`✅ Concluído em ${totalTime}s`);
      console.log(`📦 ${message.data.length} cidades carregadas`);
      
      finishBigDatasetLoad(message.data);
      worker.terminate();
      
      btn.disabled = false;
      btn.textContent = `✅ ${message.data.length} cidades carregadas`;
      
      setTimeout(() => {
        btn.textContent = '📦 Carregar 10k cidades';
      }, 3000);
    }
  };

  worker.onerror = (error) => {
    console.error(" Erro no worker:", error);
    alert("Erro ao carregar dataset. Verifique o console.");
    worker.terminate();
    
    btn.disabled = false;
    btn.textContent = '📦 Carregar 10k cidades';
  };
};

// =====================
// EXECUTAR K-MEANS
// =====================
const runKmeans = async () => {
  const kInput = document.getElementById('kInput');
  const k = parseInt(kInput.value);
  
  if (!k || k < 2 || k > 20) {
    alert('Por favor, escolha um valor de K entre 2 e 20.');
    return;
  }
  
  const currentState = getState();
  
  if (!currentState.bigDataset || currentState.bigDataset.length === 0) {
    alert('Carregue as 10k cidades primeiro!');
    return;
  }
  
  const btn = document.getElementById('runKmeansBtn');
  const statusSpan = document.getElementById('kmeansStatus');
  
  btn.disabled = true;
  btn.textContent = '⏳ Processando...';
  statusSpan.textContent = 'Executando K-means paralelo...';
  
  try {
    console.log(`🔬 Iniciando K-means com k=${k}`);
    
    const startTime = Date.now();
    
    // Executa K-means paralelo
    const result = await kmeansParallel(
      currentState.bigDataset, 
      k, 
      4, // 4 workers
      100 // max 100 iterações
    );
    
    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
    
    console.log(`✅ K-means concluído em ${totalTime}s`);
    
    // Salva resultado no estado
    const newState = {
      ...currentState,
      clusteredData: result
    };
    setState(newState);
    
    // Renderiza clusters
    renderClusters('clustersContainer', result);
    
    statusSpan.textContent = `✅ Concluído em ${totalTime}s (${result.iterations} iterações)`;
    btn.textContent = '🔬 Executar K-means';
    btn.disabled = false;
    
    // Rola até os resultados
    document.getElementById('clustersContainer').scrollIntoView({ 
      behavior: 'smooth' 
    });
    
  } catch (error) {
    console.error('❌ Erro no K-means:', error);
    alert(`Erro ao executar K-means: ${error.message}`);
    
    statusSpan.textContent = '❌ Erro';
    btn.textContent = '🔬 Executar K-means';
    btn.disabled = false;
  }
};

// =====================
// SETUP DE EVENTOS K-MEANS
// =====================
const setupKmeansEvents = () => {
  const runBtn = document.getElementById('runKmeansBtn');
  
  if (runBtn) {
    runBtn.addEventListener('click', runKmeans);
  }
};

// =====================
// INICIALIZAÇÃO
// =====================
const init = async () => {
  const cachedDataset = await loadCacheFromStorage();
  state = createInitialState(cachedDataset || []);

  setupPaginationEvents(getState, loadCitiesPage);
  setupCitySelectionEvents(getState, setState, renderSelectedCities);
  setupBigDatasetEvent(loadBigDataset);
  setupKmeansEvents(); // ← NOVO

  loadCitiesPage(1);

  const btn = document.getElementById('loadBigDatasetBtn');
  const kmeansBtn = document.getElementById('runKmeansBtn');
  
  if (state.bigDataset.length > 0) {
    console.log("✅ Dataset carregado do cache:", state.bigDataset.length);
    btn.textContent = `✅ ${state.bigDataset.length} cidades em cache`;
    btn.style.backgroundColor = '#28a745';
    
    // Habilita K-means se já tem dados
    kmeansBtn.disabled = false;
    
    setTimeout(() => {
      btn.textContent = '📦 Carregar 10k cidades';
      btn.style.backgroundColor = '#007bff';
    }, 3000);
  }
};

init();