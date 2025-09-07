const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
require('express-async-errors');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/comments');
const uploadRoutes = require('./routes/upload');

// Import middleware
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');

const app = express();
const PORT = process.env.PORT || 5000;

// Swagger configuration
const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'REST API - Portfolio',
            version: '1.0.0',
            description: 'API REST completa com autenticação JWT, documentação Swagger e testes',
            contact: {
                name: 'Seu Nome',
                email: 'seu@email.com',
                url: 'https://github.com/seu-usuario'
            },
            license: {
                name: 'MIT',
                url: 'https://opensource.org/licenses/MIT'
            }
        },
        servers: [
            {
                url: process.env.NODE_ENV === 'production'
                    ? 'https://sua-api.herokuapp.com'
                    : `http://localhost:${PORT}`,
                description: process.env.NODE_ENV === 'production' ? 'Production server' : 'Development server'
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT'
                }
            },
            schemas: {
                User: {
                    type: 'object',
                    required: ['username', 'email', 'password'],
                    properties: {
                        _id: {
                            type: 'string',
                            description: 'ID único do usuário'
                        },
                        username: {
                            type: 'string',
                            description: 'Nome de usuário único'
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            description: 'Email do usuário'
                        },
                        firstName: {
                            type: 'string',
                            description: 'Primeiro nome'
                        },
                        lastName: {
                            type: 'string',
                            description: 'Sobrenome'
                        },
                        role: {
                            type: 'string',
                            enum: ['user', 'admin'],
                            description: 'Papel do usuário'
                        },
                        avatar: {
                            type: 'string',
                            description: 'URL do avatar'
                        },
                        isActive: {
                            type: 'boolean',
                            description: 'Status ativo do usuário'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Data de criação'
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Data de atualização'
                        }
                    }
                },
                Post: {
                    type: 'object',
                    required: ['title', 'content', 'author'],
                    properties: {
                        _id: {
                            type: 'string',
                            description: 'ID único do post'
                        },
                        title: {
                            type: 'string',
                            description: 'Título do post'
                        },
                        content: {
                            type: 'string',
                            description: 'Conteúdo do post'
                        },
                        author: {
                            type: 'string',
                            description: 'ID do autor'
                        },
                        tags: {
                            type: 'array',
                            items: {
                                type: 'string'
                            },
                            description: 'Tags do post'
                        },
                        image: {
                            type: 'string',
                            description: 'URL da imagem'
                        },
                        likes: {
                            type: 'array',
                            items: {
                                type: 'string'
                            },
                            description: 'IDs dos usuários que curtiram'
                        },
                        views: {
                            type: 'number',
                            description: 'Número de visualizações'
                        },
                        isPublished: {
                            type: 'boolean',
                            description: 'Status de publicação'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Data de criação'
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Data de atualização'
                        }
                    }
                },
                Comment: {
                    type: 'object',
                    required: ['content', 'author', 'post'],
                    properties: {
                        _id: {
                            type: 'string',
                            description: 'ID único do comentário'
                        },
                        content: {
                            type: 'string',
                            description: 'Conteúdo do comentário'
                        },
                        author: {
                            type: 'string',
                            description: 'ID do autor'
                        },
                        post: {
                            type: 'string',
                            description: 'ID do post'
                        },
                        likes: {
                            type: 'array',
                            items: {
                                type: 'string'
                            },
                            description: 'IDs dos usuários que curtiram'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Data de criação'
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Data de atualização'
                        }
                    }
                },
                Error: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false
                        },
                        message: {
                            type: 'string',
                            description: 'Mensagem de erro'
                        },
                        errors: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    field: {
                                        type: 'string'
                                    },
                                    message: {
                                        type: 'string'
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        security: [
            {
                bearerAuth: []
            }
        ]
    },
    apis: ['./routes/*.js']
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Security middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(morgan('combined'));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // máximo 100 requests por IP
    message: {
        success: false,
        message: 'Muitas tentativas. Tente novamente em 15 minutos.'
    }
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Data sanitization
app.use(mongoSanitize());
app.use(xss());
app.use(hpp());

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'REST API - Portfolio'
}));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'API está funcionando corretamente',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/upload', uploadRoutes);

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Bem-vindo à REST API - Portfolio',
        version: '1.0.0',
        documentation: '/api-docs',
        endpoints: {
            auth: '/api/auth',
            users: '/api/users',
            posts: '/api/posts',
            comments: '/api/comments',
            upload: '/api/upload'
        }
    });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

// Conexão com MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/restapi', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => {
        console.log('✅ Conectado ao MongoDB');
    })
    .catch((error) => {
        console.error('❌ Erro ao conectar com MongoDB:', error);
        process.exit(1);
    });

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM recebido. Encerrando servidor...');
    mongoose.connection.close(() => {
        console.log('Conexão com MongoDB encerrada.');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT recebido. Encerrando servidor...');
    mongoose.connection.close(() => {
        console.log('Conexão com MongoDB encerrada.');
        process.exit(0);
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
    console.log(`📚 Documentação disponível em: http://localhost:${PORT}/api-docs`);
    console.log(`🏥 Health check em: http://localhost:${PORT}/health`);
});
