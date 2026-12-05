import { useCallback, useEffect, useState } from 'react'

export default function usePollingData(loader, intervalMs = 30000) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: '',
    updatedAt: null,
  })

  const refresh = useCallback(async () => {
    setState((current) => ({ ...current, loading: current.data === null, error: '' }))
    try {
      const data = await loader()
      setState({ data, loading: false, error: '', updatedAt: new Date() })
    } catch (requestError) {
      setState((current) => ({
        ...current,
        loading: false,
        error: requestError.message || 'Unable to load data. Please try again.',
      }))
    }
  }, [loader])

  useEffect(() => {
    refresh()
    const timer = window.setInterval(refresh, intervalMs)
    return () => window.clearInterval(timer)
  }, [refresh, intervalMs])

  return { ...state, refresh }
}
