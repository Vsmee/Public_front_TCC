<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'
import TabelaEstoqueComCrud from '@/components/shared/TabelaEstoqueComCrud.vue'

const estoque = ref([])
const carregando = ref(true)
const erro = ref('')

onMounted(async () => {
  await buscarEstoque()
})

const buscarEstoque = async () => {
  carregando.value = true
  erro.value = ''
  try {
    const response = await axios.get('http://localhost:3000/api/estoque', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    estoque.value = response.data
  } catch (e) {
    erro.value = 'Erro ao buscar estoque.'
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <div class="pa-6">
    <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>

    <TabelaEstoqueComCrud
      :estoque="estoque"
      :carregando="carregando"
      :mostrar-botao-nova-entrada="true"
      contexto="geral"
      @atualizar="buscarEstoque"
    />
  </div>
</template>
