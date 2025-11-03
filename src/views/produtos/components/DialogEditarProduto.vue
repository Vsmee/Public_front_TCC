<script setup lang="ts">
import { ref, watch } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  produto: { id: number, nome: string, codigo: string, valor_unitario?: number } | null,
  onClose: () => void,
  onUpdated: () => void
}>()

// Campos do formulário
const nome = ref('')
const codigo = ref('')
const valorUnitario = ref('')

// Controle
const carregando = ref(false)
const erro = ref('')

// Preencher campos ao receber o produto
watch(() => props.produto, (novo) => {
  if (novo) {
    nome.value = novo.nome
    codigo.value = novo.codigo
    valorUnitario.value = novo.valor_unitario ? novo.valor_unitario.toString() : ''
  }
})

// Atualizar produto
const atualizarProduto = async () => {
  erro.value = ''
  carregando.value = true
  try {
    const payload: any = {
      nome: nome.value,
      codigo: codigo.value
    };

    // Adicionar valor_unitario apenas se foi preenchido
    if (valorUnitario.value) {
      payload.valor_unitario = parseFloat(valorUnitario.value);
    }

    await axios.put(`http://localhost:3000/api/produtos/${props.produto?.id}`, payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    props.onUpdated()
    props.onClose()
  } catch (e: any) {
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
        <v-text-field label="Nome" v-model="nome" required class="mb-2" />
        <v-text-field label="Código" v-model="codigo" required class="mb-2" />
        <v-text-field
          label="Valor Unitário (R$)"
          v-model="valorUnitario"
          type="number"
          step="0.01"
          min="0"
          hint="Valor unitário do produto (opcional)"
          persistent-hint
        />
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
