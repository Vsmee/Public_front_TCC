import { defineStore } from 'pinia'
import { useRouter } from 'vue-router'
import axios from 'axios'
import router from '@/router'



export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: JSON.parse(localStorage.getItem('user') || 'null'),
    returnUrl: null
  }),

  actions: {
    async login(email: string, senha: string) {
      try {
        const response = await axios.post('http://localhost:3000/api/login' 
          , {
          email,
          senha
        })

        const user = response.data
        this.user = user

        // Armazena token ou dados no localStorage
        localStorage.setItem('user', JSON.stringify(user))

        router.push(this.returnUrl || '/')
      } catch (error) {
        throw new Error('Email ou senha inválidos')
      }
    },

    logout() {
      this.user = null
      localStorage.removeItem('user')
      
      router.push('/login')
    }
  }
})
