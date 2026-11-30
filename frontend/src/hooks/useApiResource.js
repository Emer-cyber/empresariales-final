import { useEffect, useState, useCallback } from 'react';
import { extractErrorMessage } from '../services/api';

// Una respuesta antigua no puede reemplazar los resultados de filtros nuevos.
export function useApiResource(fetcher, initialData = null) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState({ data: initialData, error: null, fetcher: null, revision: -1 });
  useEffect(() => {
    let active = true;
    fetcher().then((data) => {
      if (active) setResult({ data, error: null, fetcher, revision });
    }).catch((error) => {
      if (active) setResult((previous) => ({ ...previous, error: extractErrorMessage(error), fetcher, revision }));
    });
    return () => { active = false; };
  }, [fetcher, revision]);
  const reload = useCallback(() => setRevision((value) => value + 1), []);
  const loading = result.fetcher !== fetcher || result.revision !== revision;
  return { data: result.data, error: loading ? null : result.error, loading, reload };
}
