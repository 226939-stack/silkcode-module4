import { useCallback, useEffect, useState } from 'react'

// Loads async data whenever `key` changes (or reload() is called).
// `loader` must be a stable function (wrap it in useCallback with its own deps).
export function useAsyncData(loader, key = 'default') {
  const [state, setState] = useState({ key, loading: true, error: '', data: null })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.resolve()
      .then(loader)
      .then((data) => {
        if (!cancelled) setState({ key, loading: false, error: '', data })
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            key,
            loading: false,
            error: err?.message || 'Unable to load data',
            data: null,
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [loader, key, tick])

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true, error: '' }))
    setTick((t) => t + 1)
  }, [])

  const stale = state.key !== key
  return {
    loading: stale || state.loading,
    error: stale ? '' : state.error,
    data: stale ? null : state.data,
    reload,
  }
}
