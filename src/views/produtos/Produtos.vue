<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'
import DialogCriarProduto from './components/DialogCriarProduto.vue'
import DialogEditarProduto from './components/DialogEditarProduto.vue'
import DialogExcluirProduto from './components/DialogExcluirProduto.vue'
import BaseToast from '@/components/BaseToast.vue'
import { formatarData } from '@/utils/formatters'

const produtos = ref([])
const carregando = ref(true)
const erro = ref('')
const mensagemToast = ref('')
const busca = ref('')

onMounted(async () => {
  await buscarProdutos()
})

const headers = [
  { title: '#', value: 'id' },
  { title: 'Nome', value: 'nome' },
  { title: 'Código', value: 'codigo' },
  { title: 'Valor Unitário', value: 'valor_unitario' },
  { title: 'Criado em', value: 'criado_em' },
  { title: 'Ações', value: 'acoes', sortable: false }
]

const buscarProdutos = async () => {
  carregando.value = true
  erro.value = ''
  try {
    const response = await axios.get('http://localhost:3000/api/produtos', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    produtos.value = response.data
  } catch (e) {
    erro.value = 'Erro ao buscar produtos.'
  } finally {
    carregando.value = false
  }
}

const dialogCriar = ref(false)
const abrirDialogCriar = () => dialogCriar.value = true
const fecharDialogCriar = () => dialogCriar.value = false
const produtoCriado = async () => {
  await buscarProdutos()
  mensagemToast.value = 'Produto criado com sucesso!'
}

const dialogEditar = ref(false)
const produtoSelecionado = ref<any>(null)
const abrirDialogEditar = (produto: any) => {
  produtoSelecionado.value = produto
  dialogEditar.value = true
}
const fecharDialogEditar = () => {
  dialogEditar.value = false
  produtoSelecionado.value = null
}
const produtoAtualizado = async () => {
  await buscarProdutos()
  mensagemToast.value = 'Produto atualizado com sucesso!'
}

const dialogExcluir = ref(false)
const abrirDialogExcluir = (produto: any) => {
  produtoSelecionado.value = produto
  dialogExcluir.value = true
}
const fecharDialogExcluir = () => {
  dialogExcluir.value = false
  produtoSelecionado.value = null
}
const produtoExcluido = async () => {
  await buscarProdutos()
  mensagemToast.value = 'Produto excluído com sucesso!'
}
</script>

<template>
  <div class="pa-6">
    <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>
    <v-progress-circular v-if="carregando" indeterminate color="primary" />

    <v-data-table
      :headers="headers"
      :items="produtos"
      :search="busca"
      class="elevation-1 rounded"
      item-value="id"
    >
      <template #top>
        <v-toolbar flat class="px-2">
          <v-toolbar-title class="d-flex align-center">
            Produtos Cadastrados
          </v-toolbar-title>

          <v-spacer />

          <v-text-field
            v-model="busca"
            label="Buscar produto"
            density="compact"
            variant="outlined"
            hide-details
            class="mr-4"
            style="max-width: 300px"
          />

          <v-btn color="primary" rounded="lg" variant="flat" @click="abrirDialogCriar">
            <PlusIcon size="20" /> Novo Produto
          </v-btn>
        </v-toolbar>
      </template>

      <template #item.valor_unitario="{ item }">
        {{ item.valor_unitario ? `R$ ${Number(item.valor_unitario).toFixed(2)}` : '-' }}
      </template>

      <template #item.criado_em="{ item }">
        {{ formatarData(item.criado_em) }}
      </template>

      <template #item.acoes="{ item }">
        <v-btn variant="text" size="small" color="warning" @click="abrirDialogEditar(item)">
          <PencilIcon size="20" />
        </v-btn>
        <v-btn variant="text" size="small" color="error" @click="abrirDialogExcluir(item)">
          <TrashIcon size="20" />
        </v-btn>
      </template>
    </v-data-table>

    <DialogCriarProduto :open="dialogCriar" :onClose="fecharDialogCriar" :onCreated="produtoCriado" />
    <DialogEditarProduto :open="dialogEditar" :produto="produtoSelecionado" :onClose="fecharDialogEditar" :onUpdated="produtoAtualizado" />
    <DialogExcluirProduto :open="dialogExcluir" :produto="produtoSelecionado" :onClose="fecharDialogExcluir" :onDeleted="produtoExcluido" />

    <BaseToast :mensagem="mensagemToast" />
  </div>
</template>
