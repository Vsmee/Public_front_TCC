<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import DialogCriarPredio from './components/DialogCriarPredio.vue'
import DialogEditarPredio from './components/DialogEditarPredio.vue'
import DialogExcluirPredio from './components/DialogExcluirPredio.vue'
import BaseToast from '@/components/BaseToast.vue'
import { formatarData } from '@/utils/formatters'

// Router
const router = useRouter()

// Estados principais
const predios = ref([])
const carregando = ref(true)
const erro = ref('')
const mensagemToast = ref('')
const busca = ref('')

// Buscar prédios
const buscarPredios = async () => {
  carregando.value = true
  erro.value = ''
  try {
    const response = await axios.get('http://localhost:3000/api/predios', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    predios.value = response.data
  } catch (e) {
    erro.value = 'Erro ao buscar prédios.'
  } finally {
    carregando.value = false
  }
}

onMounted(buscarPredios)

// Cabeçalhos da tabela
const headers = [
  { title: '#', value: 'id', sortable: true },
  { title: 'Código', value: 'codigo', sortable: true },
  { title: 'Nome', value: 'nome', sortable: true },
  { title: 'Criado em', value: 'criado_em', sortable: true },
  { title: 'Ações', value: 'acoes', sortable: false, align: 'middle', width: '300px' }
]

// Criar
const dialogCriar = ref(false)
const abrirDialogCriar = () => (dialogCriar.value = true)
const fecharDialogCriar = () => (dialogCriar.value = false)
const predioCriado = async () => {
  await buscarPredios()
  mensagemToast.value = 'Prédio criado com sucesso!'
}

// Editar
const dialogEditar = ref(false)
const predioSelecionado = ref<any>(null)
const abrirDialogEditar = async (item: any) => {
  try {
    // Busca detalhes completos do prédio para incluir rua_id
    const response = await axios.get(`http://localhost:3000/api/predios/${item.id}`, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    // Usa os dados completos da API ou os dados básicos como fallback
    predioSelecionado.value = {
      ...item,
      ...response.data
    }
  } catch (e) {
    // Em caso de erro, usa os dados básicos
    predioSelecionado.value = item
  }

  dialogEditar.value = true
}
const fecharDialogEditar = () => {
  dialogEditar.value = false
  predioSelecionado.value = null
}
const predioAtualizado = async () => {
  await buscarPredios()
  mensagemToast.value = 'Prédio atualizado com sucesso!'
}

// Excluir
const dialogExcluir = ref(false)
const abrirDialogExcluir = (item: any) => {
  predioSelecionado.value = item
  dialogExcluir.value = true
}
const fecharDialogExcluir = () => {
  dialogExcluir.value = false
  predioSelecionado.value = null
}
const predioExcluido = async () => {
  await buscarPredios()
  mensagemToast.value = 'Prédio excluído com sucesso!'
}

// Visualizar
const visualizarPredio = async (predio: any) => {
  try {
    const token = JSON.parse(localStorage.getItem('user') || '{}').token

    // Buscar dados completos do prédio para obter deposito_id
    const responsePredio = await axios.get(`http://localhost:3000/api/predios/${predio.id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const predioCompleto = responsePredio.data
    let depositoId = null

    // Se o prédio tem rua vinculada, buscar deposito_id da rua
    if (predioCompleto.rua_id) {
      try {
        const responseRua = await axios.get(`http://localhost:3000/api/ruas/${predioCompleto.rua_id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        depositoId = responseRua.data.deposito_id
      } catch (e) {
        // Se falhar ao buscar rua, tentar usar deposito_id direto do prédio
        depositoId = predioCompleto.deposito_id
      }
    } else {
      // Prédio sem rua vinculada, usar deposito_id direto do prédio
      depositoId = predioCompleto.deposito_id
    }

    if (!depositoId) {
      mensagemToast.value = 'Erro: Depósito não encontrado para este prédio'
      return
    }

    // Navegar para visualização do prédio
    router.push({
      name: 'VisualizacaoPredio',
      params: {
        depositoId: depositoId.toString(),
        predioId: predio.id.toString()
      }
    })
  } catch (e) {
    mensagemToast.value = 'Erro ao buscar detalhes do prédio'
  }
}
</script>

<template>
  <div class="pa-6">
    <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>
    <v-progress-circular v-if="carregando" indeterminate color="primary" />

    <v-data-table
      :headers="headers"
      :items="predios"
      :search="busca"
      class="elevation-1 rounded"
      item-value="id"
    >
      <!-- Topo -->
      <template #top>
        <v-toolbar flat class="px-2">
          <v-toolbar-title class="d-flex align-center">
            <v-icon color="primary" icon="mdi-office-building" size="small" start />
            Prédios Cadastrados
          </v-toolbar-title>

          <v-spacer />

          <v-text-field
            v-model="busca"
            label="Buscar prédio"
            prepend-inner-icon="mdi-magnify"
            density="compact"
            variant="outlined"
            hide-details
            class="mr-4"
            style="max-width: 300px;"
          />

          <v-btn color="primary" rounded="lg" variant="flat" @click="abrirDialogCriar">
            <PlusIcon size="20" /> Novo Prédio
          </v-btn>
        </v-toolbar>
      </template>

      <!-- Formatar data -->
      <template #item.criado_em="{ item }">
        <div>{{ formatarData(item.criado_em) }}</div>
      </template>

      <!-- Ações -->
      <template #item.acoes="{ item }">
        <v-btn variant="text" size="small" color="info" @click="visualizarPredio(item)" title="Visualizar Prédio">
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
    <DialogCriarPredio :open="dialogCriar" :onClose="fecharDialogCriar" :onCreated="predioCriado" />
    <DialogEditarPredio
      :open="dialogEditar"
      :predio="predioSelecionado"
      :onClose="fecharDialogEditar"
      :onUpdated="predioAtualizado"
    />
    <DialogExcluirPredio
      :open="dialogExcluir"
      :predio="predioSelecionado"
      :onClose="fecharDialogExcluir"
      :onDeleted="predioExcluido"
    />

    <BaseToast :mensagem="mensagemToast" />
  </div>
</template>
