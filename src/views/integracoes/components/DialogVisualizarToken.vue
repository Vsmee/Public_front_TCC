<script setup lang="ts">
import { ref, watch } from 'vue'
import axios from 'axios'

interface Integracao {
  id: number
  endpoint: string
}

const props = defineProps<{
  modelValue: boolean
  integracao: Integracao | null
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const token = ref('')
const carregando = ref(false)
const erro = ref('')
const copiado = ref(false)

watch(() => props.modelValue, async (value) => {
  if (value && props.integracao) {
    await gerarToken()
  } else {
    limpar()
  }
})

const gerarToken = async () => {
  if (!props.integracao) return

  carregando.value = true
  erro.value = ''
  token.value = ''

  try {
    const response = await axios.post(
      `http://localhost:3000/api/integracoes/${props.integracao.id}/gerar-token`,
      {},
      {
        headers: {
          Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
        }
      }
    )

    token.value = response.data.token
  } catch (e: any) {
    erro.value = e.response?.data?.message || 'Erro ao gerar token de integração'
  } finally {
    carregando.value = false
  }
}

const copiarToken = async () => {
  try {
    await navigator.clipboard.writeText(token.value)
    copiado.value = true
    setTimeout(() => {
      copiado.value = false
    }, 2000)
  } catch (e) {
  }
}

const limpar = () => {
  token.value = ''
  erro.value = ''
  copiado.value = false
}

const fechar = () => {
  emit('update:modelValue', false)
}
</script>

<template>
  <v-dialog :model-value="modelValue" max-width="700" persistent>
    <v-card>
      <v-card-title class="d-flex align-center pa-4 bg-primary">
        <v-icon class="mr-2">mdi-key-variant</v-icon>
        <span>Token de Integração</span>
      </v-card-title>

      <v-card-text class="pa-4">
        <!-- Alerta de Segurança -->
        <v-alert type="warning" variant="tonal" prominent class="mb-4">
          <template #prepend>
            <v-icon size="large">mdi-shield-alert</v-icon>
          </template>
          <div class="text-body-1 font-weight-bold mb-2">
            ⚠️ Token Permanente - Sem Expiração
          </div>
          <div class="text-body-2">
            • Este token <strong>não expira</strong> e fornece acesso total à API<br>
            • Guarde em local seguro no sistema WMS externo<br>
            • Em caso de comprometimento, gere um novo token imediatamente
          </div>
        </v-alert>

        <!-- Info da Integração -->
        <div class="mb-4">
          <div class="text-caption text-grey mb-1">Integração:</div>
          <div class="text-body-1 font-weight-medium">
            <v-icon size="small" class="mr-1">mdi-link-variant</v-icon>
            {{ integracao?.endpoint }}
          </div>
        </div>

        <!-- Loading -->
        <div v-if="carregando" class="text-center py-8">
          <v-progress-circular indeterminate color="primary" size="48" />
          <div class="text-body-2 text-grey mt-4">Gerando token...</div>
        </div>

        <!-- Erro -->
        <v-alert v-else-if="erro" type="error" class="mb-4">
          {{ erro }}
        </v-alert>

        <!-- Token Gerado -->
        <div v-else-if="token">
          <div class="text-caption text-grey mb-2">Token JWT:</div>

          <v-card variant="outlined" class="pa-3">
            <div class="d-flex align-center ga-2">
              <v-text-field
                :model-value="token"
                readonly
                variant="outlined"
                density="compact"
                hide-details
                class="font-monospace"
                style="font-size: 0.85rem"
              />

              <v-btn
                :color="copiado ? 'success' : 'primary'"
                :icon="copiado ? 'mdi-check' : 'mdi-content-copy'"
                @click="copiarToken"
              >
                <v-icon>{{ copiado ? 'mdi-check' : 'mdi-content-copy' }}</v-icon>
                <v-tooltip activator="parent" location="top">
                  {{ copiado ? 'Copiado!' : 'Copiar Token' }}
                </v-tooltip>
              </v-btn>
            </div>
          </v-card>

          <v-alert type="info" variant="tonal" class="mt-4">
            <div class="text-body-2">
              <v-icon size="small" class="mr-1">mdi-information</v-icon>
              Use este token no header <code>Authorization: Bearer &lt;token&gt;</code> nas requisições do WMS externo.
            </div>
          </v-alert>

          <!-- Exemplo de Uso -->
          <v-expansion-panels class="mt-4">
            <v-expansion-panel>
              <v-expansion-panel-title>
                <v-icon class="mr-2">mdi-code-tags</v-icon>
                Exemplo de Uso
              </v-expansion-panel-title>
              <v-expansion-panel-text>
                <pre class="bg-grey-lighten-4 pa-3 rounded text-caption" style="overflow-x: auto"><code>curl -X POST http://localhost:3000/api/movimentacoes \
  -H "Authorization: Bearer {{ token.substring(0, 30) }}..." \
  -H "Content-Type: application/json" \
  -d '{
    "produto_id": 10,
    "apartamento_id": 5,
    "quantidade": 100,
    "tipo_operacao": "entrada"
  }'</code></pre>
              </v-expansion-panel-text>
            </v-expansion-panel>
          </v-expansion-panels>
        </div>
      </v-card-text>

      <v-divider />

      <v-card-actions class="pa-4">
        <v-spacer />
        <v-btn
          color="primary"
          variant="flat"
          @click="fechar"
          :disabled="carregando"
        >
          Fechar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.font-monospace {
  font-family: 'Courier New', monospace;
}

code {
  background-color: rgba(0, 0, 0, 0.05);
  padding: 2px 6px;
  border-radius: 3px;
  font-family: 'Courier New', monospace;
}
</style>
