<script setup lang="ts">
import { ref, onMounted } from 'vue'
import CardDeposito from './components/CardDeposito.vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import DialogEditarDeposito from './components/DialogEditarDeposito.vue'
import DialogExcluirDeposito from './components/DialogExcluirDeposito.vue'
import DialogCriarDeposito from './components/DialogCriarDeposito.vue'
import BaseToast from '@/components/BaseToast.vue'
import { computed } from 'vue'

// Estados básicos
const depositos = ref([])
const carregando = ref(true)
const erro = ref('')
const router = useRouter()
const navegarParaVisualizacao = (id: number) => router.push(`/depositos/${id}`)
const mensagemToast = ref('')
const busca = ref('')


const depositosFiltrados = computed(() => {
  if (!busca.value) return depositos.value

  const termo = busca.value.toLowerCase()
  return depositos.value.filter(d => d.nome.toLowerCase().includes(termo))
})

// Carregar dados
onMounted(async () => {
  await buscarDepositos()
})

const buscarDepositos = async () => {
  carregando.value = true
  erro.value = ''

  try {
    const response = await axios.get('http://localhost:3000/api/depositos', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    depositos.value = response.data
  } catch (e) {
    erro.value = 'Erro ao carregar depósitos.'
  } finally {
    carregando.value = false
  }
}

// Dialog Editar Deposito
const dialogEditar = ref(false)
const depositoSelecionado = ref<{ id: number; nome: string } | null>(null)

const abrirDialogEditar = (id: number) => {
  const deposito = depositos.value.find(d => d.id === id)
  depositoSelecionado.value = deposito || null
  dialogEditar.value = true
}

const fecharDialogEditar = () => {
  dialogEditar.value = false
  depositoSelecionado.value = null
}

const depositoAtualizado = async () => {
  await buscarDepositos()
  mensagemToast.value = 'Depósito atualizado com sucesso!'
}

// Dialog Excluir Deposito
const dialogExcluir = ref(false)

const abrirDialogExcluir = (id: number) => {
  const deposito = depositos.value.find(d => d.id === id)
  depositoSelecionado.value = deposito || null
  dialogExcluir.value = true
}

const fecharDialogExcluir = () => {
  dialogExcluir.value = false
  depositoSelecionado.value = null
}

const depositoExcluido = async () => {
  await buscarDepositos()
  mensagemToast.value = 'Depósito excluído com sucesso!'
}

// Dialog Criar Deposito
const dialogCriar = ref(false)

const abrirDialogCriar = () => {
  dialogCriar.value = true
}

const fecharDialogCriar = () => {
  dialogCriar.value = false
}

const depositoCriado = async () => {
  await buscarDepositos()
  mensagemToast.value = 'Depósito criado com sucesso!'
}


</script>

<template>
  <div class="pa-6">
    <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>
    <v-progress-circular v-if="carregando" indeterminate color="primary" />

    <v-card class="elevation-1 rounded">
      <v-toolbar flat class="px-2">
        <v-toolbar-title class="d-flex align-center">
          Meus Depósitos
        </v-toolbar-title>

        <v-spacer />

        <v-text-field
          v-model="busca"
          label="Buscar depósito"
          density="compact"
          variant="outlined"
          hide-details
          class="mr-4"
          style="max-width: 300px;"
        />

        <v-btn color="primary" rounded="lg" variant="flat" @click="abrirDialogCriar">
          <PlusIcon size="20" /> Novo Depósito
        </v-btn>
      </v-toolbar>

      <v-card-text class="px-4 pt-4">
        <v-row dense>
          <v-col
            cols="12"
            sm="6"
            md="4"
            v-for="deposito in depositosFiltrados"
            :key="deposito.id"
          >
            <CardDeposito
              :id="deposito.id"
              :nome="deposito.nome"
              :criadoEm="deposito.criado_em"
              @editar="abrirDialogEditar"
              @excluir="abrirDialogExcluir"
              @visualizar="navegarParaVisualizacao"
            />
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <DialogEditarDeposito
      :open="dialogEditar"
      :deposito="depositoSelecionado"
      :onClose="fecharDialogEditar"
      :onUpdated="depositoAtualizado"
    />

    <DialogExcluirDeposito
      :open="dialogExcluir"
      :deposito="depositoSelecionado"
      :onClose="fecharDialogExcluir"
      :onDeleted="depositoExcluido"
    />

    <DialogCriarDeposito
      :open="dialogCriar"
      :onClose="fecharDialogCriar"
      :onCreated="depositoCriado"
    />

    <BaseToast :mensagem="mensagemToast" />
  </div>
</template>
