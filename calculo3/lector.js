self.onmessage = async ({ data: ids }) => {
  const entries = await Promise.all(ids.map(async id => {
    try {
      const response = await fetch(`data/${id}/resultados.json`, { cache: "no-cache" });
      return [id, response.ok ? await response.json() : null];
    } catch {
      return [id, null];
    }
  }));
  self.postMessage(entries);
};
