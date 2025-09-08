<script setup lang="ts">
import { ref, watch } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  produto: { id: number, nome: string, codigo: string, quantidade: number, apartamento_id: number } | null,
  onClose: () => void,
  onUpdated: () => void
}>()

// Campos do formulário
const nome = ref('')
const codigo = ref('')
const quantidade = ref('')
const apartamento_id = ref('')

// Controle
const carregando = ref(false)
const erro = ref('')

// Preencher campos ao receber o produto
watch(() => props.produto, (novo) => {
  if (novo) {
    nome.value = novo.nome
    codigo.value = novo.codigo
    quantidade.value = novo.quantidade
    apartamento_id.value = novo.apartamento_id
  }
})

// Atualizar produto
const atualizarProduto = async () => {
  erro.value = ''
  carregando.value = true
  try {
    await axios.put(`http://localhost:3000/api/produtos/${props.produto?.id}`, {
      nome: nome.value,
      codigo: codigo.value,
      quantidade: quantidade.value,
      apartamento_id: apartamento_id.value
    }, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    props.onUpdated()
    props.onClose()
  } catch (e: any) {
    console.error('Erro ao atualizar produto:', e)
    erro.value = 'Erro ao atualizar produto.'
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <v-dialog :model-value="open" @update:model-value="onClose" max-width="500">
    <v-card>
      <v-card-title>Editar Produto</v-card-title>

      <v-card-text>
        <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>
        <v-text-field label="Nome" v-model="nome" required />
        <v-text-field label="Código" v-model="codigo" required />
        <v-text-field label="Quantidade" v-model="quantidade" required />
        <v-text-field label="ID do Apartamento" v-model="apartamento_id" required />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="atualizarProduto">
          Salvar Alterações
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
