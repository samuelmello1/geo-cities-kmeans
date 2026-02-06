export const createWorkers = (numWorkers = 1) =>
  Array.from({ length: numWorkers }, () =>
    new Worker(new URL("./citiesWorker.js", import.meta.url), { type: 'module' })
  );

  

export const createKmeansWorkers = (numWorkers) =>
  Array.from({ length: numWorkers }, () =>
    new Worker(new URL("./kmeansWorker.js", import.meta.url), { type: 'module' })
  );