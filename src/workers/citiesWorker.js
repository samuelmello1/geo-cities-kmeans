const sleep = (ms) => new Promise(r => setTimeout(r, ms));

let lastRequestTime = 0;
const MIN_INTERVAL = 1500; //  1.5s intervalo de requests

const rateLimitedFetch = async (url, options) => {
  const now = Date.now();
  const diff = now - lastRequestTime;

  if (diff < MIN_INTERVAL) {
    await sleep(MIN_INTERVAL - diff);
  }

  lastRequestTime = Date.now();
  return fetch(url, options);
};

const fetchPage = async (page, apiKey, retries = 3) => {
  try {
    const response = await rateLimitedFetch(
      `https://wft-geo-db.p.rapidapi.com/v1/geo/cities?limit=10&offset=${page * 10}&sort=-population`,
      {
        headers: {
          "X-RapidAPI-Key": apiKey,
          "X-RapidAPI-Host": "wft-geo-db.p.rapidapi.com"
        }
      }
    );

    if (response.status === 403) {
      throw new Error(`403 Forbidden - Limite diário atingido`);
    }

    if (response.status === 429) {
      if (retries > 0) {
        console.warn(` 429 na página ${page} - aguardando 3s...`);
        await sleep(3000);
        return fetchPage(page, apiKey, retries - 1);
      } else {
        throw new Error(`429 após ${retries} tentativas`);
      }
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return data.data || [];

  } catch (err) {
    console.error(`Falha Página ${page}:`, err.message);
    
    // Se for 403, notifica o main thread
    if (err.message.includes('403')) {
      self.postMessage({ 
        type: 'fatal_error', 
        message: 'Limite diário da API atingido (1000 requests/dia)'
      });
    }
    
    return [];
  }
};

self.onmessage = async (e) => {
  const { pages, apiKey } = e.data;
  const results = [];
  const total = pages.length;
  let errorCount = 0;

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    
    // Envia progresso a cada 10 páginas
    if (i % 10 === 0 || i === total - 1) {
      self.postMessage({ 
        type: 'progress', 
        page: i + 1, 
        total,
        cities: results.length
      });
    }

    const cities = await fetchPage(page, apiKey);
    
    if (cities.length === 0) {
      errorCount++;
      // Se 5 erros consecutivos, para
      if (errorCount >= 5) {
        console.error('Muitos erros consecutivos, abortando...');
        break;
      }
    } else {
      errorCount = 0; // reseta contador
      results.push(...cities);
    }
  }

  self.postMessage({ 
    type: 'complete', 
    data: results,
    totalPages: total,
    successfulPages: Math.floor(results.length / 10)
  });
};