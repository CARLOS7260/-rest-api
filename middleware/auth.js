const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
    try {
        // Verificar se o token existe no header
        const authHeader = req.header('Authorization');

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Token de acesso não fornecido'
            });
        }

        // Extrair o token
        const token = authHeader.substring(7);

        // Verificar se o token é válido
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'seu_jwt_secret');

        // Buscar o usuário
        const user = await User.findById(decoded.userId);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Token inválido - usuário não encontrado'
            });
        }

        // Verificar se o usuário está ativo
        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Conta desativada'
            });
        }

        // Adicionar o usuário ao request
        req.user = {
            userId: user._id,
            username: user.username,
            role: user.role
        };

        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Token inválido'
            });
        }

        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expirado'
            });
        }

        console.error('Erro na autenticação:', error);
        res.status(500).json({
            success: false,
            message: 'Erro interno do servidor'
        });
    }
};

// Middleware para verificar se o usuário é admin
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Acesso negado. Permissões de administrador necessárias.'
        });
    }
    next();
};

// Middleware para verificar se o usuário pode acessar o recurso
const requireOwnershipOrAdmin = (req, res, next) => {
    const resourceUserId = req.params.userId || req.body.userId;

    if (req.user.role === 'admin' || req.user.userId === resourceUserId) {
        return next();
    }

    return res.status(403).json({
        success: false,
        message: 'Acesso negado. Você só pode acessar seus próprios recursos.'
    });
};

// Middleware opcional de autenticação (não falha se não houver token)
const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.header('Authorization');

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next();
        }

        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'seu_jwt_secret');
        const user = await User.findById(decoded.userId);

        if (user && user.isActive) {
            req.user = {
                userId: user._id,
                username: user.username,
                role: user.role
            };
        }

        next();
    } catch (error) {
        // Se houver erro, continua sem autenticação
        next();
    }
};

module.exports = {
    auth,
    requireAdmin,
    requireOwnershipOrAdmin,
    optionalAuth
};
