# API Documentation - Plataforma de Armazém

## Base URL
```
http://localhost:3000/api
```

## Autenticação

A API usa JWT (JSON Web Tokens) para autenticação. Todas as rotas (exceto `/login`) requerem o header:
```
Authorization: Bearer <seu_token_jwt>
```

### Login
**POST** `/login`

Realiza o login e retorna um token JWT válido por 2 horas.

**Body:**
```json
{
  "email": "usuario@email.com",
  "senha": "senha123"
}
```

**Resposta (200):**
```json
{
  "mensagem": "Login realizado com sucesso!",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {
    "id": 1,
    "nome": "Nome do Usuário",
    "email": "usuario@email.com"
  }
}
```

---

## Usuários

### Listar Usuários
**GET** `/usuarios`

**Resposta (200):**
```json
[
  {
    "id": 1,
    "nome": "João Silva",
    "email": "joao@email.com",
    "criado_em": "2024-04-15T10:30:00.000Z"
  }
]
```

### Buscar Usuário por ID
**GET** `/usuarios/:id`

**Resposta (200):**
```json
{
  "id": 1,
  "nome": "João Silva",
  "email": "joao@email.com",
  "criado_em": "2024-04-15T10:30:00.000Z"
}
```

### Criar Usuário
**POST** `/usuarios`

**Body:**
```json
{
  "nome": "João Silva",
  "email": "joao@email.com",
  "senha": "senha123"
}
```

**Resposta (201):**
```json
{
  "id": 1,
  "nome": "João Silva",
  "email": "joao@email.com",
  "criado_em": "2024-04-15T10:30:00.000Z"
}
```

### Atualizar Usuário
**PUT** `/usuarios/:id`

**Body:**
```json
{
  "nome": "João Santos",
  "email": "joao.santos@email.com",
  "senha": "nova_senha123" // opcional
}
```

### Deletar Usuário
**DELETE** `/usuarios/:id`

**Resposta (200):** `"Usuário deletado com sucesso"`

---

## Depósitos

### Listar Depósitos
**GET** `/depositos`

Retorna apenas os depósitos do usuário logado.

**Resposta (200):**
```json
[
  {
    "id": 1,
    "nome": "Depósito Central",
    "arquivo": "layout.json",
    "usuario_id": 1,
    "criado_em": "2024-04-15T10:30:00.000Z"
  }
]
```

### Buscar Depósito por ID
**GET** `/depositos/:id`

### Criar Depósito
**POST** `/depositos`

**Body:**
```json
{
  "nome": "Depósito Norte",
  "arquivo": "layout_norte.json" // opcional
}
```

### Atualizar Depósito
**PUT** `/depositos/:id`

**Body:**
```json
{
  "nome": "Depósito Norte Atualizado",
  "arquivo": "novo_layout.json"
}
```

### Deletar Depósito
**DELETE** `/depositos/:id`

### Importar Layout
**POST** `/depositos/:id/importar-layout`

🎯 **FUNCIONALIDADE PRINCIPAL PARA COORDENADAS**: Este é o ÚNICO endpoint que permite definir/alterar coordenadas (x,y) de ruas e prédios.

**Como funciona:**
1. Recebe um array de células com coordenadas
2. Agrupa células por código (rua/prédio)
3. Cria/atualiza ruas e prédios na base de dados
4. Salva coordenadas nas tabelas `rua_posicoes` e `predio_posicoes`
5. Remove ruas/prédios antigos que não estão no novo layout

**Parâmetros obrigatórios por célula:**
- `tipo`: "rua" ou "predio"
- `codigo`: Identificador único da rua/prédio
- `x`: Coordenada X (número)
- `y`: Coordenada Y (número)
- `nome`: Nome (opcional, usa código se vazio)

**Body:**
```json
[
  {
    "tipo": "rua",
    "codigo": "R001",
    "nome": "Rua A",
    "x": 100,
    "y": 200
  },
  {
    "tipo": "rua",
    "codigo": "R001",
    "nome": "Rua A",
    "x": 101,
    "y": 200
  },
  {
    "tipo": "predio",
    "codigo": "P001",
    "nome": "Prédio 1",
    "x": 150,
    "y": 250
  },
  {
    "tipo": "predio",
    "codigo": "P001", 
    "nome": "Prédio 1",
    "x": 151,
    "y": 250
  }
]
```

**Resposta (200):**
```json
{
  "mensagem": "Layout importado com sucesso."
}
```

**Observações importantes:**
- ⚠️ **OPERAÇÃO DESTRUTIVA**: Remove ruas/prédios que não estão no novo layout
- 🔄 **Transação de banco**: Rollback automático se houver erro
- 📍 **Múltiplas coordenadas**: Uma rua/prédio pode ter várias posições (x,y)
- 🆔 **Agrupamento por código**: Células com mesmo código são agrupadas

---

## Ruas

### Listar Todas as Ruas
**GET** `/ruas`

**Resposta (200):**
```json
[
  {
    "id": 1,
    "nome": "Rua A",
    "codigo": "R001",
    "deposito_id": 1,
    "nome_deposito": "Depósito Central"
  }
]
```

### Listar Ruas por Depósito
**GET** `/ruas/por-deposito/:id`

Inclui as posições (coordenadas) das ruas.

**Resposta (200):**
```json
[
  {
    "id": 1,
    "nome": "Rua A",
    "codigo": "R001",
    "deposito_id": 1,
    "posicoes": [
      {"x": 100, "y": 200},
      {"x": 101, "y": 200}
    ]
  }
]
```

### Buscar Rua por ID
**GET** `/ruas/:id`

### Criar Rua
**POST** `/ruas`

✅ **POSIÇÕES OPCIONAIS**: Agora você pode incluir posições diretamente no endpoint de criação!

**Body (sem posições):**
```json
{
  "nome": "Rua B",
  "ordem": 2,
  "deposito_id": 1
}
```

**Body (com posições):**
```json
{
  "nome": "Rua B",
  "ordem": 2,
  "deposito_id": 1,
  "posicoes": [
    {"x": 100, "y": 200},
    {"x": 101, "y": 200},
    {"x": 102, "y": 200}
  ]
}
```

**Resposta (201):**
```json
{
  "id": 2,
  "nome": "Rua B",
  "ordem": 2,
  "codigo": null,
  "deposito_id": 1
}
```

**Parâmetros de posições:**
- `posicoes`: Array opcional de objetos com `x` e `y` (números)
- Múltiplas posições representam uma rua que ocupa várias coordenadas no mapa

### Atualizar Rua
**PUT** `/ruas/:id`

✅ **POSIÇÕES OPCIONAIS**: Agora você pode atualizar posições diretamente!

**Body (sem alterar posições):**
```json
{
  "nome": "Rua B Atualizada",
  "ordem": 3
}
```

**Body (alterando posições):**
```json
{
  "nome": "Rua B Atualizada",
  "ordem": 3,
  "posicoes": [
    {"x": 110, "y": 210},
    {"x": 111, "y": 210}
  ]
}
```

**Comportamento:**
- Se `posicoes` não for fornecido: mantém posições existentes
- Se `posicoes` for um array: substitui todas as posições existentes
- Se `posicoes` for um array vazio: remove todas as posições

### Deletar Rua
**DELETE** `/ruas/:id`

---

## Prédios

### Listar Todos os Prédios
**GET** `/predios`

**Resposta (200):**
```json
[
  {
    "id": 1,
    "nome": "Prédio A",
    "codigo": "P001",
    "deposito_id": 1,
    "nome_deposito": "Depósito Central"
  }
]
```

### Listar Prédios por Depósito
**GET** `/predios/por-deposito/:id`

Inclui as posições (coordenadas) dos prédios.

### Listar Prédios por Rua
**GET** `/predios/por-rua/:rua_id`

### Buscar Prédio por ID
**GET** `/predios/:id`

### Criar Prédio
**POST** `/predios`

✅ **POSIÇÕES OPCIONAIS**: Agora você pode incluir coordenadas diretamente no endpoint de criação!

**Body (sem posições):**
```json
{
  "nome": "Prédio B",
  "codigo": "P002",
  "rua_id": 1, // opcional
  "deposito_id": 1
}
```

**Body (com posições):**
```json
{
  "nome": "Prédio B",
  "codigo": "P002",
  "rua_id": 1,
  "deposito_id": 1,
  "posicoes": [
    {"x": 150, "y": 250},
    {"x": 151, "y": 250}
  ]
}
```

**Resposta (201):**
```json
{
  "id": 2,
  "nome": "Prédio B",
  "codigo": "P002",
  "rua_id": 1,
  "deposito_id": 1
}
```

**Parâmetros de posições:**
- `coordenadas`: Array opcional de objetos com `x` e `y` (números)
- Múltiplas coordenadas representam um prédio que ocupa várias posições

### Atualizar Prédio
**PUT** `/predios/:id`

✅ **POSIÇÕES OPCIONAIS**: Agora você pode atualizar coordenadas diretamente!

**Body (sem alterar posições):**
```json
{
  "nome": "Prédio B Atualizado",
  "codigo": "P002A"
}
```

**Body (alterando posições):**
```json
{
  "nome": "Prédio B Atualizado",
  "codigo": "P002A",
  "posicoes": [
    {"x": 160, "y": 260},
    {"x": 161, "y": 260},
    {"x": 162, "y": 260}
  ]
}
```

**Comportamento:**
- Se `coordenadas` não for fornecido: mantém coordenadas existentes
- Se `coordenadas` for um array: substitui todas as coordenadas existentes
- Se `coordenadas` for um array vazio: remove todas as coordenadas

### Deletar Prédio
**DELETE** `/predios/:id`

---

## Andares

### Listar Todos os Andares
**GET** `/andares`

**Resposta (200):**
```json
[
  {
    "id": 1,
    "numero": 1,
    "nome_predio": "Prédio A",
    "deposito_id": 1
  }
]
```

### Listar Andares por Prédio
**GET** `/andares/por-predio/:predio_id`

### Buscar Andar por ID
**GET** `/andares/:id`

### Criar Andar
**POST** `/andares`

**Body:**
```json
{
  "numero": 2,
  "predio_id": 1
}
```

### Atualizar Andar
**PUT** `/andares/:id`

**Body:**
```json
{
  "numero": 3,
  "predio_id": 1
}
```

### Deletar Andar
**DELETE** `/andares/:id`

---

## Apartamentos

### Listar Todos os Apartamentos
**GET** `/apartamentos`

**Resposta (200):**
```json
[
  {
    "id": 1,
    "nome": "Apartamento 101",
    "codigo": "A101",
    "criado_em": "2024-04-15T10:30:00.000Z",
    "andar_id": 1,
    "nome_andar": "1",
    "predio_id": 1
  }
]
```

### Listar Apartamentos por Andar
**GET** `/apartamentos/por-andar/:andar_id`

### Buscar Apartamento por ID
**GET** `/apartamentos/:id`

### Criar Apartamento
**POST** `/apartamentos`

**Body:**
```json
{
  "nome": "Apartamento 102",
  "codigo": "A102",
  "andar_id": 1
}
```

### Atualizar Apartamento
**PUT** `/apartamentos/:id`

**Body:**
```json
{
  "nome": "Apartamento 102 Renovado"
}
```

### Deletar Apartamento
**DELETE** `/apartamentos/:id`

---

## Produtos

### Listar Todos os Produtos
**GET** `/produtos`

**Resposta (200):**
```json
[
  {
    "id": 1,
    "nome": "Produto A",
    "codigo": "PROD001",
    "quantidade": 100,
    "apartamento_id": 1,
    "criado_em": "2024-04-15T10:30:00.000Z",
    "nome_apartamento": "Apartamento 101",
    "andar_id": 1
  }
]
```

### Listar Produtos por Apartamento
**GET** `/produtos/por-apartamentos/:apartamentos_id`

### Buscar Produto por ID
**GET** `/produtos/:id`

### Criar Produto
**POST** `/produtos`

**Body:**
```json
{
  "nome": "Produto B",
  "codigo": "PROD002", // opcional
  "quantidade": 50,
  "apartamento_id": 1
}
```

### Atualizar Produto
**PUT** `/produtos/:id`

**Body:**
```json
{
  "nome": "Produto B Atualizado",
  "codigo": "PROD002A",
  "quantidade": 75,
  "apartamento_id": 1
}
```

### Deletar Produto
**DELETE** `/produtos/:id`

---

## Relatórios

### Listar Relatórios
**GET** `/relatorios?deposito_id=1`

**Parâmetros obrigatórios:**
- `deposito_id`: ID do depósito

**Resposta (200):**
```json
[
  {
    "id": 1,
    "tipo": "inventario",
    "filtros_json": {"categoria": "eletronicos"},
    "resultado": "dados do relatório...",
    "deposito_id": 1,
    "gerado_em": "2024-04-15T10:30:00.000Z"
  }
]
```

### Buscar Relatório por ID
**GET** `/relatorios/:id`

### Criar Relatório
**POST** `/relatorios`

**Body:**
```json
{
  "tipo": "estoque",
  "filtros_json": {"categoria": "roupas"},
  "resultado": "dados...", // opcional
  "deposito_id": 1
}
```

### Deletar Relatório
**DELETE** `/relatorios/:id`

---

## Integrações WMS

### Listar Integrações
**GET** `/integracoes`

Retorna apenas as integrações do usuário logado.

**Resposta (200):**
```json
[
  {
    "id": 1,
    "usuario_id": 1,
    "token": "token_wms_123",
    "endpoint": "https://api.wms.com/v1",
    "status": "ativo",
    "ultimo_sync": "2024-04-15T10:30:00.000Z"
  }
]
```

### Buscar Integração por ID
**GET** `/integracoes/:id`

### Criar Integração
**POST** `/integracoes`

**Body:**
```json
{
  "token": "token_wms_456",
  "endpoint": "https://api.wms2.com/v1",
  "status": "ativo" // opcional, padrão: "ativo"
}
```

### Atualizar Integração
**PUT** `/integracoes/:id`

**Body:**
```json
{
  "token": "novo_token_wms",
  "endpoint": "https://api.wms3.com/v1",
  "status": "inativo"
}
```

### Deletar Integração
**DELETE** `/integracoes/:id`

---

## Códigos de Resposta HTTP

- **200**: Sucesso
- **201**: Criado com sucesso
- **400**: Dados inválidos ou parâmetros obrigatórios ausentes
- **401**: Token não fornecido
- **403**: Token inválido ou expirado
- **404**: Recurso não encontrado
- **500**: Erro interno do servidor

---

## Hierarquia de Dados

A plataforma segue esta estrutura hierárquica:

```
Usuário
└── Depósito
    ├── Rua (com posições x,y)
    └── Prédio (com posições x,y)
        └── Andar
            └── Apartamento
                └── Produto
```

## 🎯 Sistema de Coordenadas

### Como funcionam as coordenadas no sistema:

1. **Duas tabelas separadas para posições:**
   - `rua_posicoes`: Armazena coordenadas (x,y) das ruas
   - `predio_posicoes`: Armazena coordenadas (x,y) dos prédios

2. **CRUD vs. Coordenadas:**
   - ✅ **CRUD normal**: Endpoints POST/PUT de ruas e prédios AGORA aceitam coordenadas opcionais
   - ✅ **Import Layout**: Endpoint para importação massiva de layout com coordenadas

3. **Fluxos de trabalho disponíveis:**

   **Opção A - CRUD Individual:**
   ```
   1. Criar depósito
   2. Criar ruas com coordenadas (POST /ruas)
   3. Criar prédios com coordenadas (POST /predios)
   4. Criar andares nos prédios
   5. Criar apartamentos nos andares
   6. Criar produtos nos apartamentos
   ```

   **Opção B - Import Layout (importação massiva):**
   ```
   1. Criar depósito
   2. Importar layout completo → Cria ruas/prédios automaticamente
   3. Criar andares nos prédios
   4. Criar apartamentos nos andares
   5. Criar produtos nos apartamentos
   ```

### Exemplo prático - CRUD Individual com Coordenadas:

```bash
# 1. Criar depósito
POST /api/depositos
{
  "nome": "Armazém Central"
}

# 2. Criar rua com coordenadas
POST /api/ruas
{
  "nome": "Corredor A",
  "ordem": 1,
  "deposito_id": 1,
  "posicoes": [
    {"x": 10, "y": 10},
    {"x": 11, "y": 10},
    {"x": 12, "y": 10}
  ]
}

# 3. Criar prédio com coordenadas
POST /api/predios
{
  "nome": "Bloco 1",
  "codigo": "B1",
  "deposito_id": 1,
  "posicoes": [
    {"x": 10, "y": 15},
    {"x": 11, "y": 15}
  ]
}

# 4. Atualizar coordenadas de prédio existente
PUT /api/predios/1
{
  "nome": "Bloco 1 Expandido",
  "codigo": "B1",
  "posicoes": [
    {"x": 10, "y": 15},
    {"x": 11, "y": 15},
    {"x": 12, "y": 15}
  ]
}
```

### Exemplo prático - Import Layout (importação massiva):

```bash
# 1. Criar depósito
POST /api/depositos
{
  "nome": "Armazém Central"
}

# 2. Importar layout (define ruas E prédios com coordenadas)
POST /api/depositos/1/importar-layout
[
  // Rua com múltiplas posições
  {"tipo": "rua", "codigo": "R01", "nome": "Corredor A", "x": 10, "y": 10},
  {"tipo": "rua", "codigo": "R01", "nome": "Corredor A", "x": 11, "y": 10},
  {"tipo": "rua", "codigo": "R01", "nome": "Corredor A", "x": 12, "y": 10},
  
  // Prédio com múltiplas posições
  {"tipo": "predio", "codigo": "P01", "nome": "Bloco 1", "x": 10, "y": 15},
  {"tipo": "predio", "codigo": "P01", "nome": "Bloco 1", "x": 11, "y": 15}
]

# 3. Consultar ruas com coordenadas
GET /api/ruas/por-deposito/1
# Retorna: [{"id": 1, "nome": "Corredor A", "posicoes": [{"x":10,"y":10}, {"x":11,"y":10}, {"x":12,"y":10}]}]

# 4. Consultar prédios com coordenadas  
GET /api/predios/por-deposito/1
# Retorna: [{"id": 1, "nome": "Bloco 1", "posicoes": [{"x":10,"y":15}, {"x":11,"y":15}]}]
```

### ⚠️ Limitações e características importantes:

- **Andares, apartamentos e produtos**: NÃO têm sistema de coordenadas
- **Ruas e prédios**: Coordenadas via CRUD individual OU Import Layout
- **CRUD Individual**: Coordenadas são opcionais, atualizações preservam dados existentes
- **Import Layout**: Operação destrutiva - remove elementos não incluídos no array
- **Códigos únicos**: Dentro do mesmo depósito, códigos de rua/prédio devem ser únicos
- **Transações**: Ambos os métodos usam transações de banco para consistência

---

## Notas Importantes

1. **Autenticação obrigatória**: Todas as rotas exceto `/login` requerem token JWT
2. **Escopo por usuário**: Depósitos e integrações são filtrados por usuário logado
3. **Layout Import**: Funcionalidade complexa que processa coordenadas e cria/atualiza ruas e prédios
4. **Transações**: Operações como importação de layout usam transações de banco
5. **Query Parameters**: Algumas rotas usam query parameters (ex: `?deposito_id=1`)
6. **Coordenadas**: Apenas ruas e prédios têm coordenadas, gerenciadas exclusivamente via Import Layout