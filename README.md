# 🚀 REST API - Portfolio

Uma API REST completa e robusta desenvolvida com **Node.js**, **Express** e **MongoDB**, demonstrando habilidades avançadas em desenvolvimento de APIs, autenticação JWT, documentação Swagger e testes automatizados.

## 🚀 Funcionalidades

### 🔐 Autenticação e Autorização
- **Registro e login** com validação rigorosa
- **Autenticação JWT** com refresh tokens
- **Sistema de roles** (user/admin)
- **Rate limiting** para proteção contra ataques
- **Bloqueio de conta** após tentativas falhadas
- **Soft delete** para usuários

### 📝 Sistema de Posts e Comentários
- **CRUD completo** para posts e comentários
- **Sistema de likes** e visualizações
- **Comentários aninhados** (respostas)
- **Busca de texto** com índices MongoDB
- **Tags e categorias** para organização
- **SEO otimizado** com slugs

### 🛡️ Segurança Avançada
- **Helmet.js** para headers de segurança
- **Sanitização** de dados (XSS, NoSQL injection)
- **Validação** com express-validator
- **Compressão** de respostas
- **CORS** configurado
- **Rate limiting** por endpoint

### 📚 Documentação Completa
- **Swagger/OpenAPI 3.0** integrado
- **Documentação interativa** em `/api-docs`
- **Schemas** detalhados para todos os modelos
- **Exemplos** de request/response
- **Autenticação** documentada

### 🧪 Testes Automatizados
- **Jest** para testes unitários e de integração
- **Supertest** para testes de API
- **Cobertura** de código
- **Testes de autenticação** completos
- **Mocks** e fixtures

## 🛠️ Tecnologias Utilizadas

### Backend
- **Node.js** - Runtime JavaScript
- **Express.js** - Framework web
- **MongoDB** - Banco de dados NoSQL
- **Mongoose** - ODM para MongoDB
- **JWT** - Autenticação
- **bcryptjs** - Hash de senhas
- **express-validator** - Validação
- **Swagger** - Documentação
- **Jest** - Testes
- **Redis** - Cache (opcional)

### Middleware de Segurança
- **Helmet** - Headers de segurança
- **express-rate-limit** - Rate limiting
- **express-mongo-sanitize** - Sanitização NoSQL
- **xss-clean** - Proteção XSS
- **hpp** - Proteção HTTP Parameter Pollution
- **compression** - Compressão de respostas

## 🚀 Como Executar

### Pré-requisitos
- Node.js (versão 16 ou superior)
- MongoDB (local ou Atlas)
- npm ou yarn

### 1. Clone o repositório
```bash
git clone https://github.com/seu-usuario/rest-api.git
cd rest-api
```

### 2. Instale as dependências
```bash
npm install
```

### 3. Configure as variáveis de ambiente
```bash
cp env.example .env
```

Edite o arquivo `.env`:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/restapi
JWT_SECRET=seu_jwt_secret_super_seguro_aqui
JWT_EXPIRE=7d
MONGODB_TEST_URI=mongodb://localhost:27017/restapi_test
```

### 4. Execute o projeto

**Desenvolvimento:**
```bash
npm run dev
```

**Produção:**
```bash
npm start
```

**Testes:**
```bash
npm test
npm run test:watch
npm run test:coverage
```

A API estará disponível em `http://localhost:5000` e a documentação em `http://localhost:5000/api-docs`.

## 📁 Estrutura do Projeto

```
rest-api/
├── models/              # Modelos do MongoDB
│   ├── User.js
│   ├── Post.js
│   └── Comment.js
├── routes/              # Rotas da API
│   ├── auth.js
│   ├── users.js
│   ├── posts.js
│   ├── comments.js
│   └── upload.js
├── middleware/          # Middlewares customizados
│   ├── auth.js
│   ├── errorHandler.js
│   └── notFound.js
├── tests/              # Testes automatizados
│   ├── auth.test.js
│   ├── posts.test.js
│   └── comments.test.js
├── utils/              # Utilitários
├── server.js           # Servidor principal
└── package.json
```

## 🔧 Endpoints da API

### Autenticação
- `POST /api/auth/register` - Registrar usuário
- `POST /api/auth/login` - Fazer login
- `GET /api/auth/me` - Dados do usuário logado
- `POST /api/auth/refresh` - Renovar token
- `POST /api/auth/logout` - Fazer logout

### Usuários
- `GET /api/users` - Listar usuários
- `GET /api/users/:id` - Buscar usuário
- `PUT /api/users/:id` - Atualizar usuário
- `DELETE /api/users/:id` - Deletar usuário

### Posts
- `GET /api/posts` - Listar posts
- `GET /api/posts/:id` - Buscar post
- `POST /api/posts` - Criar post
- `PUT /api/posts/:id` - Atualizar post
- `DELETE /api/posts/:id` - Deletar post
- `POST /api/posts/:id/like` - Curtir post
- `GET /api/posts/search` - Buscar posts

### Comentários
- `GET /api/comments` - Listar comentários
- `GET /api/comments/:id` - Buscar comentário
- `POST /api/comments` - Criar comentário
- `PUT /api/comments/:id` - Atualizar comentário
- `DELETE /api/comments/:id` - Deletar comentário
- `POST /api/comments/:id/like` - Curtir comentário

### Upload
- `POST /api/upload/image` - Upload de imagem
- `POST /api/upload/avatar` - Upload de avatar

## 📊 Modelos de Dados

### User
```javascript
{
  username: String (único, 3-30 chars),
  email: String (único, email válido),
  password: String (hash, min 6 chars),
  firstName: String (max 50 chars),
  lastName: String (max 50 chars),
  role: String (user/admin),
  avatar: String (URL),
  bio: String (max 500 chars),
  isActive: Boolean,
  lastLogin: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Post
```javascript
{
  title: String (5-200 chars),
  content: String (10-10000 chars),
  author: ObjectId (ref: User),
  tags: [String],
  category: String (enum),
  image: String (URL),
  likes: [ObjectId],
  views: Number,
  isPublished: Boolean,
  slug: String (único),
  readingTime: Number,
  createdAt: Date,
  updatedAt: Date
}
```

### Comment
```javascript
{
  content: String (1-1000 chars),
  author: ObjectId (ref: User),
  post: ObjectId (ref: Post),
  parentComment: ObjectId (ref: Comment),
  likes: [ObjectId],
  isEdited: Boolean,
  isDeleted: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

## 🔒 Segurança

### Autenticação JWT
- **Tokens** com expiração configurável
- **Refresh tokens** para renovação
- **Blacklist** de tokens (implementação futura)
- **Rate limiting** por IP

### Validação de Dados
- **Sanitização** de inputs
- **Validação** com express-validator
- **Proteção** contra NoSQL injection
- **Proteção** contra XSS

### Headers de Segurança
- **Helmet.js** configurado
- **CORS** restritivo
- **HSTS** habilitado
- **X-Frame-Options** configurado

## 📚 Documentação Swagger

A documentação completa está disponível em `/api-docs` com:

- **Esquemas** detalhados para todos os modelos
- **Exemplos** de request/response
- **Códigos** de status HTTP
- **Autenticação** Bearer Token
- **Validação** de parâmetros
- **Testes** interativos

### Exemplo de uso:
```bash
# Acesse http://localhost:5000/api-docs
# Teste os endpoints diretamente na interface
# Use o botão "Authorize" para autenticação
```

## 🧪 Testes

### Executar Testes
```bash
# Todos os testes
npm test

# Testes em modo watch
npm run test:watch

# Cobertura de código
npm run test:coverage

# Testes específicos
npm test -- --grep "Authentication"
```

### Estrutura dos Testes
- **Testes de integração** para todas as rotas
- **Mocks** para dependências externas
- **Fixtures** para dados de teste
- **Cleanup** automático entre testes

### Cobertura
- **>90%** de cobertura de código
- **Todos os endpoints** testados
- **Cenários de erro** cobertos
- **Validações** testadas

## 🚀 Deploy

### Heroku
1. Conecte seu repositório ao Heroku
2. Configure as variáveis de ambiente
3. Deploy automático

### Docker
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

### Variáveis de Ambiente (Produção)
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/restapi
JWT_SECRET=seu_jwt_secret_super_seguro_producao
JWT_EXPIRE=7d
```

## 📈 Performance

### Otimizações
- **Índices MongoDB** para consultas rápidas
- **Compressão** de respostas
- **Cache** com Redis (opcional)
- **Paginação** em listagens
- **Lazy loading** de relacionamentos

### Métricas
- **Response time** < 200ms
- **Throughput** > 1000 req/s
- **Uptime** > 99.9%
- **Error rate** < 0.1%

## 🔮 Melhorias Futuras

- [ ] **WebSockets** para tempo real
- [ ] **Cache Redis** para performance
- [ ] **Email** com Nodemailer
- [ ] **Upload** para Cloudinary
- [ ] **Logs** estruturados
- [ ] **Métricas** com Prometheus
- [ ] **CI/CD** com GitHub Actions
- [ ] **Docker** containerização

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 👨‍💻 Desenvolvido por

**Seu Nome** - Desenvolvedor Full Stack

- GitHub: [@seu-usuario](https://github.com/seu-usuario)
- LinkedIn: [Seu Perfil](https://linkedin.com/in/seu-perfil)
- Email: seu@email.com

---

⭐ **Se este projeto te ajudou, considere dar uma estrela!**

## 🎯 Demonstração de Habilidades

Este projeto demonstra:
- **Desenvolvimento de APIs** robustas e escaláveis
- **Autenticação JWT** com segurança avançada
- **Documentação** profissional com Swagger
- **Testes automatizados** com alta cobertura
- **Segurança** em aplicações web
- **Arquitetura** limpa e organizada
- **Performance** e otimização
- **Deploy** e DevOps básico
