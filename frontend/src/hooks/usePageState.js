import { useEffect, useState } from 'react'

// View State is a demo-only preview control. Every page must start on Live Data,
// and its value is NEVER read from or written to localStorage/sessionStorage.
export const DEFAULT_VIEW_STATE = 'ready'
export const LOADING_PREVIEW_MS = 4000
export const INITIAL_LOAD_MS = 8000

/** Cap a real in-flight fetch so no page can ever show an endless spinner. */
export function useLoadingCap(loading, timeout = INITIAL_LOAD_MS) {
  const [expired, setExpired] = useState(false)
  useEffect(() => {
    setExpired(false)
    if (!loading) return
    const timer = setTimeout(() => setExpired(true), timeout)
    return () => clearTimeout(timer)
  }, [loading, timeout])
  return { showLoading: loading && !expired, loadExpired: loading && expired }
}

/**
 * Shared page-state controller for all Stitch pages.
 *
 * - `viewState` always initialises to 'ready' (Live Data).
 * - Selecting the "Loading" chip is a pure display preview: after 4s the page
 *   returns to Live Data and refetches, so real data loading is never blocked.
 * - A real in-flight fetch shows the spinner for at most INITIAL_LOAD_MS; a hung
 *   request turns into an Error state with Retry instead of an endless spinner.
 */
export function usePageState({ loading = false, error = '', isEmpty = false, onRefresh } = {}) {
  const [viewState, setViewState] = useState(DEFAULT_VIEW_STATE)
  const { showLoading, loadExpired } = useLoadingCap(loading)

  useEffect(() => {
    if (viewState !== 'loading') return
    const timer = setTimeout(() => {
      setViewState(DEFAULT_VIEW_STATE)
      if (onRefresh) onRefresh()
    }, LOADING_PREVIEW_MS)
    return () => clearTimeout(timer)
  }, [viewState, onRefresh])

  let effective
  if (error) effective = 'error'
  else if (viewState === 'loading') effective = 'loading'
  else if (loadExpired) effective = 'error'
  else if (showLoading) effective = 'loading'
  else if (viewState !== DEFAULT_VIEW_STATE) effective = viewState
  else effective = isEmpty ? 'empty' : DEFAULT_VIEW_STATE

  return { viewState, setViewState, effective, loadingPreview: viewState === 'loading' }
}
