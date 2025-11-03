import { ref, computed } from 'vue'

// Interface para entrada do cache
interface CacheEntry<T = any> {
  data: T
  timestamp: number
  key: string
  ttl: number
}

// Interface para métricas do cache
interface CacheMetrics {
  hits: number
  misses: number
  size: number
  hitRate: number
}

export const useWarehouseCache = () => {
  // Cache principal
  const cache = new Map<string, CacheEntry>()

  // Métricas
  const hits = ref(0)
  const misses = ref(0)

  // Configurações
  const DEFAULT_TTL = 5 * 60 * 1000 // 5 minutos
  const MAX_CACHE_SIZE = 100 // Máximo de 100 entradas

  // Métricas computadas
  const metrics = computed<CacheMetrics>(() => ({
    hits: hits.value,
    misses: misses.value,
    size: cache.size,
    hitRate: hits.value + misses.value > 0
      ? Math.round((hits.value / (hits.value + misses.value)) * 100)
      : 0
  }))

  // Verificar se uma entrada está válida
  const isValid = (entry: CacheEntry): boolean => {
    const now = Date.now()
    return (now - entry.timestamp) < entry.ttl
  }

  // Limpar entradas expiradas
  const clearExpired = () => {
    const now = Date.now()
    let removedCount = 0

    for (const [key, entry] of cache.entries()) {
      if ((now - entry.timestamp) >= entry.ttl) {
        cache.delete(key)
        removedCount++
      }
    }

    return removedCount
  }

  // Limpar entradas mais antigas quando cache está cheio
  const evictOldest = () => {
    if (cache.size < MAX_CACHE_SIZE) return

    // Encontrar a entrada mais antiga
    let oldestKey = ''
    let oldestTimestamp = Date.now()

    for (const [key, entry] of cache.entries()) {
      if (entry.timestamp < oldestTimestamp) {
        oldestTimestamp = entry.timestamp
        oldestKey = key
      }
    }

    if (oldestKey) {
      cache.delete(oldestKey)
    }
  }

  // Obter item do cache
  const get = <T>(key: string): T | null => {
    const entry = cache.get(key)

    if (!entry) {
      misses.value++
      return null
    }

    if (!isValid(entry)) {
      cache.delete(key)
      misses.value++
      return null
    }

    hits.value++
    return entry.data as T
  }

  // Definir item no cache
  const set = <T>(key: string, data: T, ttl: number = DEFAULT_TTL): void => {
    // Limpar expirados antes de adicionar
    clearExpired()

    // Verificar se precisamos remover entradas antigas
    evictOldest()

    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      key,
      ttl
    }

    cache.set(key, entry)
  }

  // Verificar se existe no cache
  const has = (key: string): boolean => {
    const entry = cache.get(key)
    if (!entry) return false

    if (!isValid(entry)) {
      cache.delete(key)
      return false
    }

    return true
  }

  // Remover item específico
  const remove = (key: string): boolean => {
    return cache.delete(key)
  }

  // Limpar todo o cache
  const clear = (): void => {
    cache.clear()
    hits.value = 0
    misses.value = 0
  }

  // Obter todas as chaves válidas
  const keys = (): string[] => {
    const validKeys: string[] = []

    for (const [key, entry] of cache.entries()) {
      if (isValid(entry)) {
        validKeys.push(key)
      } else {
        cache.delete(key) // Aproveitar para limpar expirados
      }
    }

    return validKeys
  }

  // Obter informações de uma entrada específica
  const getEntryInfo = (key: string) => {
    const entry = cache.get(key)
    if (!entry) return null

    const now = Date.now()
    const age = now - entry.timestamp
    const remaining = Math.max(0, entry.ttl - age)

    return {
      key: entry.key,
      age: Math.round(age / 1000), // em segundos
      remaining: Math.round(remaining / 1000), // em segundos
      valid: isValid(entry),
      ttl: Math.round(entry.ttl / 1000), // em segundos
      size: JSON.stringify(entry.data).length // tamanho aproximado
    }
  }

  // Listar todas as entradas com informações
  const listEntries = () => {
    return keys().map(key => getEntryInfo(key)).filter(Boolean)
  }

  // Invalidar cache baseado em padrão
  const invalidatePattern = (pattern: string | RegExp): number => {
    let removedCount = 0
    const regex = typeof pattern === 'string' ? new RegExp(pattern) : pattern

    for (const key of cache.keys()) {
      if (regex.test(key)) {
        cache.delete(key)
        removedCount++
      }
    }

    return removedCount
  }

  // Cache específico para warehouse com prefixos
  const warehouse = {
    // Cache para estrutura completa
    getEstrutura: (depositoId: number, filtros: Record<string, any> = {}) => {
      const key = `estrutura_${depositoId}_${JSON.stringify(filtros)}`
      return get(key)
    },

    setEstrutura: (depositoId: number, filtros: Record<string, any> = {}, data: any) => {
      const key = `estrutura_${depositoId}_${JSON.stringify(filtros)}`
      set(key, data, DEFAULT_TTL)
    },

    // Cache para dados de rua
    getRua: (depositoId: number, ruaId: number) => {
      const key = `rua_${depositoId}_${ruaId}`
      return get(key)
    },

    setRua: (depositoId: number, ruaId: number, data: any) => {
      const key = `rua_${depositoId}_${ruaId}`
      set(key, data, DEFAULT_TTL)
    },

    // Cache para dados de prédio
    getPredio: (depositoId: number, predioId: number) => {
      const key = `predio_${depositoId}_${predioId}`
      return get(key)
    },

    setPredio: (depositoId: number, predioId: number, data: any) => {
      const key = `predio_${depositoId}_${predioId}`
      set(key, data, DEFAULT_TTL)
    },

    // Invalidar cache de um depósito específico
    invalidateDeposito: (depositoId: number) => {
      return invalidatePattern(`^(estrutura|rua|predio)_${depositoId}_`)
    }
  }

  // Limpeza automática a cada 5 minutos (apenas no browser)
  if (typeof window !== 'undefined') {
    setInterval(clearExpired, DEFAULT_TTL)
  }

  return {
    // Operações básicas
    get,
    set,
    has,
    remove,
    clear,

    // Informações e métricas
    metrics,
    keys,
    getEntryInfo,
    listEntries,

    // Operações avançadas
    clearExpired,
    invalidatePattern,

    // Cache específico para warehouse
    warehouse
  }
}