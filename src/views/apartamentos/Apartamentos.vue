<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import DialogCriarApartamento from './components/DialogCriarApartamento.vue'
import DialogEditarApartamento from './components/DialogEditarApartamento.vue'
import DialogExcluirApartamento from './components/DialogExcluirApartamento.vue'
import BaseToast from '@/components/BaseToast.vue'
import { formatarData } from '@/utils/formatters'

// Router
const router = useRouter()

// Estados
const apartamentos = ref([])
const carregando = ref(true)
const erro = ref('')
const mensagemToast = ref('')
const busca = ref('')

// Carregar dados
onMounted(async () => {
  await buscarApartamentos()
})

const headers = [
  { title: '#', value: 'id' },
  { title: 'Nome', value: 'nome' },
  { title: 'Código', value: 'codigo' },
  { title: 'Numero do Andar', value: 'nome_andar' },
  { title: 'Criado em', value: 'criado_em' },
  { title: 'Ações', value: 'acoes', sortable: false, align: 'center', width: '300px' }
]

// Buscar apartamentos
const buscarApartamentos = async () => {
  carregando.value = true
  erro.value = ''

  try {
    const response = await axios.get('http://localhost:3000/api/apartamentos', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    apartamentos.value = response.data
  } catch (e) {
    erro.value = 'Erro ao buscar apartamentos.'
  } finally {
    carregando.value = false
  }
}

// Criar apartamento
const dialogCriar = ref(false)
const abrirDialogCriar = () => (dialogCriar.value = true)
const fecharDialogCriar = () => (dialogCriar.value = false)
const apartamentoCriado = async () => {
  await buscarApartamentos()
  mensagemToast.value = 'Apartamento criado com sucesso!'
}

// Editar apartamento
const dialogEditar = ref(false)
const apartamentoSelecionado = ref(null)
const abrirDialogEditar = (apt) => {
  apartamentoSelecionado.value = apt
  dialogEditar.value = true
}
const fecharDialogEditar = () => {
  dialogEditar.value = false
  apartamentoSelecionado.value = null
}
const apartamentoAtualizado = async () => {
  await buscarApartamentos()
  mensagemToast.value = 'Apartamento atualizado com sucesso!'
}

// Excluir apartamento
const dialogExcluir = ref(false)
const abrirDialogExcluir = (apt) => {
  apartamentoSelecionado.value = apt
  dialogExcluir.value = true
}
const fecharDialogExcluir = () => {
  dialogExcluir.value = false
  apartamentoSelecionado.value = null
}
const apartamentoExcluido = async () => {
  await buscarApartamentos()
  mensagemToast.value = 'Apartamento excluído com sucesso!'
}

// Visualizar
const visualizarApartamento = async (apartamento: any) => {
  try {
    const token = JSON.parse(localStorage.getItem('user') || '{}').token

    // Buscar dados completos do apartamento para obter andar_id
    const responseApartamento = await axios.get(`http://localhost:3000/api/apartamentos/${apartamento.id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const apartamentoCompleto = responseApartamento.data
    const andarId = apartamentoCompleto.andar_id

    if (!andarId) {
      mensagemToast.value = 'Erro: Andar não encontrado para este apartamento'
      return
    }

    // Buscar andar para obter predio_id
    const responseAndar = await axios.get(`http://localhost:3000/api/andares/${andarId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const andar = responseAndar.data
    const predioId = andar.predio_id

    if (!predioId) {
      mensagemToast.value = 'Erro: Prédio não encontrado para este apartamento'
      return
    }

    // Buscar prédio para obter rua_id
    const responsePredio = await axios.get(`http://localhost:3000/api/predios/${predioId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const predio = responsePredio.data

    // Buscar rua para obter deposito_id
    const responseRua = await axios.get(`http://localhost:3000/api/ruas/${predio.rua_id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const rua = responseRua.data
    const depositoId = rua.deposito_id

    if (!depositoId) {
      mensagemToast.value = 'Erro: Depósito não encontrado para este apartamento'
      return
    }

    // Navegar para visualização do prédio
    router.push({
      name: 'VisualizacaoPredio',
      params: {
        depositoId: depositoId.toString(),
        predioId: predioId.toString()
      }
    })
  } catch (e) {
    mensagemToast.value = 'Erro ao buscar detalhes do apartamento'
  }
}
</script>

<template>
  <div class="pa-6">
    <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>
    <v-progress-circular v-if="carregando" indeterminate color="primary" />

    <v-data-table
      :headers="headers"
      :items="apartamentos"
      :search="busca"
      class="elevation-1 rounded"
      item-value="id"
    >
      <!-- TOPO -->
      <template #top>
        <v-toolbar flat class="px-2">
          <v-toolbar-title class="d-flex align-center">
            
            Apartamentos Cadastrados
          </v-toolbar-title>

          <v-spacer />

          <v-text-field
            v-model="busca"
            label="Buscar"
            
            density="compact"
            variant="outlined"
            hide-details
            class="mr-4"
            style="max-width: 300px;"
          />

          <v-btn color="primary" rounded="lg" variant="flat" @click="abrirDialogCriar">
            <PlusIcon size="20" /> Novo Apartamento
          </v-btn>
        </v-toolbar>
      </template>

      <!-- Formatar data -->
      <template #item.criado_em="{ item }">
        <div>{{ formatarData(item.criado_em) }}</div>
      </template>

      <!-- Ações -->
      <template #item.acoes="{ item }">
        <v-btn variant="text" size="small" color="info" @click="visualizarApartamento(item)" title="Visualizar Apartamento">
          <EyeIcon size="20" />
        </v-btn>
        <v-btn variant="text" size="small" color="warning" @click="abrirDialogEditar(item)">
          <PencilIcon size="20" />
        </v-btn>

        <v-btn variant="text" size="small" color="error" @click="abrirDialogExcluir(item)">
          <TrashIcon size="20" />
        </v-btn>
      </template>
    </v-data-table>

    <!-- Dialogs -->
    <DialogCriarApartamento :open="dialogCriar" :onClose="fecharDialogCriar" :onCreated="apartamentoCriado" />
    <DialogEditarApartamento :open="dialogEditar" :apartamento="apartamentoSelecionado" :onClose="fecharDialogEditar" :onUpdated="apartamentoAtualizado" />
    <DialogExcluirApartamento :open="dialogExcluir" :apartamento="apartamentoSelecionado" :onClose="fecharDialogExcluir" :onDeleted="apartamentoExcluido" />

    <BaseToast :mensagem="mensagemToast" />
  </div>
</template>
