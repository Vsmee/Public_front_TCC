<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'
import AbaUsuarios from './components/AbaUsuarios.vue'
import AbaLogs from './components/AbaLogs.vue'
import BaseToast from '@/components/BaseToast.vue'

const abaAtiva = ref('usuarios')
const integracoes = ref([])
const carregando = ref(true)
const mensagemToast = ref('')

const buscarIntegracoes = async () => {
  carregando.value = true
  try {
    const response = await axios.get('http://localhost:3000/api/integracoes', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    integracoes.value = response.data
  } catch (error) {
    mensagemToast.value = 'Erro ao carregar integrações'
  } finally {
    carregando.value = false
  }
}

onMounted(() => {
  buscarIntegracoes()
})

const atualizarIntegracoes = async (mensagem?: string) => {
  await buscarIntegracoes()
  if (mensagem) {
    mensagemToast.value = mensagem
  }
}
</script>

<template>
  <div class="pa-6">
    <!-- Container único com header e conteúdo -->
    <v-sheet class="elevation-1 rounded">
      <v-toolbar flat class="px-2">
        <v-toolbar-title class="d-flex align-center">
          Integrações API WMS
        </v-toolbar-title>

        <v-spacer />

        <v-tabs v-model="abaAtiva" color="primary" density="compact">
          <v-tab value="usuarios">
            <v-icon start size="small">mdi-account-key</v-icon>
            Usuários de Integração
          </v-tab>
          <v-tab value="logs">
            <v-icon start size="small">mdi-text-box-search</v-icon>
            Logs
          </v-tab>
        </v-tabs>
      </v-toolbar>

      <!-- Conteúdo das abas -->
      <v-window v-model="abaAtiva">
        <v-window-item value="usuarios">
          <AbaUsuarios
            :integracoes="integracoes"
            :carregando="carregando"
            @atualizar="atualizarIntegracoes"
          />
        </v-window-item>

        <v-window-item value="logs">
          <AbaLogs :integracoes="integracoes" />
        </v-window-item>
      </v-window>
    </v-sheet>

    <BaseToast :mensagem="mensagemToast" />
  </div>
</template>
