import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'

export const useApiDebug = () => {
  const authStore = useAuthStore()

  // Função para testar autenticação
  const testarAuth = () => {

    const localUser = JSON.parse(localStorage.getItem('user') || '{}')

    const headers = {
      'Content-Type': 'application/json',
      ...(localUser.token && { 'Authorization': `Bearer ${localUser.token}` })
    }

    return headers
  }

  // Função para fazer teste direto da API
  const testarApiDirecto = async () => {

    const headers = testarAuth()

    // Primeiro, vamos ver se conseguimos acessar o endpoint básico de depósitos
    const urlBasica = 'http://localhost:3000/api/depositos'

    try {
      const responseBasica = await fetch(urlBasica, {
        method: 'GET',
        headers
      })

      if (responseBasica.ok) {
        const dados = await responseBasica.json()

        // Se temos depósitos, usar o primeiro para testar estrutura-completa
        if (dados && dados.length > 0) {
          const primeiroDeposito = dados[0]
          const url = `http://localhost:3000/api/depositos/${primeiroDeposito.id}/estrutura-completa`

          const response = await fetch(url, {
            method: 'GET',
            headers
          })


          if (response.ok) {
            const data = await response.json()
            return { success: true, data }
          } else {
            const errorText = await response.text()
            return { success: false, error: errorText, status: response.status }
          }
        }
      } else {
        const errorText = await responseBasica.text()
        return { success: false, error: errorText, status: responseBasica.status }
      }
    } catch (error) {
      return { success: false, error: error.message }
    }
  }

  // Função para testar endpoints básicos
  const testarEndpointsBasicos = async () => {

    const headers = testarAuth()
    const endpoints = [
      'http://localhost:3000/api/depositos',
      'http://localhost:3000/api/usuarios',
      'http://localhost:3000/api/ruas'
    ]

    for (const endpoint of endpoints) {

      try {
        const response = await fetch(endpoint, {
          method: 'GET',
          headers
        })


        if (response.ok) {
          const data = await response.json()
        } else {
          const errorText = await response.text()
        }
      } catch (error) {
      }
    }
  }

  return {
    testarAuth,
    testarApiDirecto,
    testarEndpointsBasicos
  }
}