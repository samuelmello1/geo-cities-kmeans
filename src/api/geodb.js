const BASE_URL = "https://wft-geo-db.p.rapidapi.com/v1/geo";
const HOST = "wft-geo-db.p.rapidapi.com";

export const createGeoDBClient = (apiKey) => {
  const headers = {
    "x-rapidapi-key": apiKey,
    "x-rapidapi-host": HOST,
  };

  // função genérica de request
  const request = async (endpoint, params = {}) => {
    const query = new URLSearchParams(params).toString();
    const url = `${BASE_URL}${endpoint}?${query}`;

    const response = await fetch(url, { headers });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`GeoDB API error: ${response.status} - ${errorText}`);
    }

    return response.json();
  };

  // buscar UMA página de cidades
  const fetchCitiesPage = async ({ page = 1, limit = 10, sort = "-population" }) => {
    const data = await request("/cities", { 
      limit, 
      offset: (page - 1) * limit, 
      sort 
    });
    return data.data || []; // só devolve array de cidades
  };

  // buscar várias páginas (usado pelos workers)
  const fetchMultiplePages = async ({ pages, limit = 10 }) => {
    const promises = pages.map((page) =>
      fetchCitiesPage({ page, limit })
    );

    const results = await Promise.all(promises);
    return results.flat();
  };

  // buscar total de registros disponíveis 
  const fetchCitiesCount = async () => {
    const data = await request("/cities", { limit: 1 });
    return data.metadata?.totalCount || 0;
  };

  return {
    fetchCitiesPage,
    fetchMultiplePages,
    fetchCitiesCount,
  };
};