import { useCallback, useMemo, useState } from 'react'
import { destinations } from '@/lib/data'

export function useSearch() {
  const [searchQuery, setSearchQuery] = useState('')
  const cities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return destinations.filter((c) => `${c.name} ${c.country}`.toLowerCase().includes(q))
  }, [searchQuery])
  const handleSearch = useCallback((value: string) => setSearchQuery(value), [])
  return { searchQuery, isLoading: false, handleSearch, cities }
}
