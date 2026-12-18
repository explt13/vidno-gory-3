import { useCallback, useEffect, useState } from 'react';

// загрузка данных для страницы: data, error, loading и reload
export function useLoad(load, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  const run = useCallback(load, deps);

  const reload = useCallback(() => {
    let active = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    run()
      .then((data) => active && setState({ data, error: null, loading: false }))
      .catch((error) => active && setState({ data: null, error, loading: false }));
    return () => { active = false; };
  }, [run]);

  useEffect(() => reload(), [reload]);

  return { ...state, reload };
}
