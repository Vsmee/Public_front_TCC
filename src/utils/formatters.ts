// src/utils/formatters.ts

export function formatarData(dataISO?: string | null): string {
    if (!dataISO) return 'Data inválida'
  
    const data = new Date(dataISO)
    if (isNaN(data.getTime())) return 'Data inválida'
  
    const dia = String(data.getDate()).padStart(2, '0')
    const mes = String(data.getMonth() + 1).padStart(2, '0')
    const ano = data.getFullYear()
    const hora = String(data.getHours()).padStart(2, '0')
    const minutos = String(data.getMinutes()).padStart(2, '0')
  
    return `${dia}/${mes}/${ano} ${hora}:${minutos}`
  }
  