const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');

describe('Authentication Routes', () => {
    beforeAll(async () => {
        // Conectar ao banco de teste
        await mongoose.connect(process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/restapi_test');
    });

    afterAll(async () => {
        // Limpar e fechar conexão
        await User.deleteMany({});
        await mongoose.connection.close();
    });

    beforeEach(async () => {
        // Limpar dados antes de cada teste
        await User.deleteMany({});
    });

    describe('POST /api/auth/register', () => {
        it('deve registrar um novo usuário com dados válidos', async () => {
            const userData = {
                username: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                firstName: 'Test',
                lastName: 'User'
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(userData)
                .expect(201);

            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Usuário registrado com sucesso');
            expect(response.body.token).toBeDefined();
            expect(response.body.user).toBeDefined();
            expect(response.body.user.username).toBe(userData.username);
            expect(response.body.user.email).toBe(userData.email);
            expect(response.body.user.password).toBeUndefined();
        });

        it('deve retornar erro com dados inválidos', async () => {
            const userData = {
                username: 'ab', // Muito curto
                email: 'invalid-email',
                password: '123', // Muito curto
                firstName: '',
                lastName: ''
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(userData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.errors).toBeDefined();
            expect(response.body.errors.length).toBeGreaterThan(0);
        });

        it('deve retornar erro se usuário já existe', async () => {
            const userData = {
                username: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                firstName: 'Test',
                lastName: 'User'
            };

            // Criar usuário primeiro
            await request(app)
                .post('/api/auth/register')
                .send(userData);

            // Tentar criar novamente
            const response = await request(app)
                .post('/api/auth/register')
                .send(userData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toBe('Usuário já existe com este email ou nome de usuário');
        });
    });

    describe('POST /api/auth/login', () => {
        beforeEach(async () => {
            // Criar usuário para testes de login
            const userData = {
                username: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                firstName: 'Test',
                lastName: 'User'
            };

            await request(app)
                .post('/api/auth/register')
                .send(userData);
        });

        it('deve fazer login com credenciais válidas', async () => {
            const loginData = {
                email: 'test@example.com',
                password: 'password123'
            };

            const response = await request(app)
                .post('/api/auth/login')
                .send(loginData)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Login realizado com sucesso');
            expect(response.body.token).toBeDefined();
            expect(response.body.user).toBeDefined();
            expect(response.body.user.email).toBe(loginData.email);
        });

        it('deve retornar erro com credenciais inválidas', async () => {
            const loginData = {
                email: 'test@example.com',
                password: 'wrongpassword'
            };

            const response = await request(app)
                .post('/api/auth/login')
                .send(loginData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toBe('Credenciais inválidas');
        });

        it('deve retornar erro com email inexistente', async () => {
            const loginData = {
                email: 'nonexistent@example.com',
                password: 'password123'
            };

            const response = await request(app)
                .post('/api/auth/login')
                .send(loginData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toBe('Credenciais inválidas');
        });
    });

    describe('GET /api/auth/me', () => {
        let token;
        let user;

        beforeEach(async () => {
            // Criar usuário e obter token
            const userData = {
                username: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                firstName: 'Test',
                lastName: 'User'
            };

            const registerResponse = await request(app)
                .post('/api/auth/register')
                .send(userData);

            token = registerResponse.body.token;
            user = registerResponse.body.user;
        });

        it('deve retornar dados do usuário autenticado', async () => {
            const response = await request(app)
                .get('/api/auth/me')
                .set('Authorization', `Bearer ${token}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.user).toBeDefined();
            expect(response.body.user._id).toBe(user._id);
            expect(response.body.user.email).toBe(user.email);
        });

        it('deve retornar erro sem token', async () => {
            const response = await request(app)
                .get('/api/auth/me')
                .expect(401);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toBe('Token de acesso não fornecido');
        });

        it('deve retornar erro com token inválido', async () => {
            const response = await request(app)
                .get('/api/auth/me')
                .set('Authorization', 'Bearer invalid-token')
                .expect(401);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toBe('Token inválido');
        });
    });

    describe('POST /api/auth/refresh', () => {
        let token;

        beforeEach(async () => {
            // Criar usuário e obter token
            const userData = {
                username: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                firstName: 'Test',
                lastName: 'User'
            };

            const registerResponse = await request(app)
                .post('/api/auth/register')
                .send(userData);

            token = registerResponse.body.token;
        });

        it('deve renovar token válido', async () => {
            const response = await request(app)
                .post('/api/auth/refresh')
                .set('Authorization', `Bearer ${token}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.token).toBeDefined();
            expect(response.body.token).not.toBe(token); // Novo token
        });

        it('deve retornar erro sem token', async () => {
            const response = await request(app)
                .post('/api/auth/refresh')
                .expect(401);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toBe('Token de acesso não fornecido');
        });
    });

    describe('POST /api/auth/logout', () => {
        let token;

        beforeEach(async () => {
            // Criar usuário e obter token
            const userData = {
                username: 'testuser',
                email: 'test@example.com',
                password: 'password123',
                firstName: 'Test',
                lastName: 'User'
            };

            const registerResponse = await request(app)
                .post('/api/auth/register')
                .send(userData);

            token = registerResponse.body.token;
        });

        it('deve fazer logout com sucesso', async () => {
            const response = await request(app)
                .post('/api/auth/logout')
                .set('Authorization', `Bearer ${token}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Logout realizado com sucesso');
        });

        it('deve retornar erro sem token', async () => {
            const response = await request(app)
                .post('/api/auth/logout')
                .expect(401);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toBe('Token de acesso não fornecido');
        });
    });
});
