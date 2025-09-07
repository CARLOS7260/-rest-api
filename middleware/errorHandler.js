const errorHandler = (err, req, res, next) => {
    let error = { ...err };
    error.message = err.message;

    // Log do erro
    console.error('Erro:', err);

    // Erro de validação do Mongoose
    if (err.name === 'ValidationError') {
        const message = Object.values(err.errors).map(val => val.message).join(', ');
        error = {
            message,
            statusCode: 400
        };
    }

    // Erro de cast do Mongoose (ID inválido)
    if (err.name === 'CastError') {
        const message = 'Recurso não encontrado';
        error = {
            message,
            statusCode: 404
        };
    }

    // Erro de duplicação do Mongoose
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        const message = `${field} já existe`;
        error = {
            message,
            statusCode: 400
        };
    }

    // Erro JWT
    if (err.name === 'JsonWebTokenError') {
        const message = 'Token inválido';
        error = {
            message,
            statusCode: 401
        };
    }

    // Erro de expiração do JWT
    if (err.name === 'TokenExpiredError') {
        const message = 'Token expirado';
        error = {
            message,
            statusCode: 401
        };
    }

    // Erro de sintaxe JSON
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        const message = 'JSON inválido';
        error = {
            message,
            statusCode: 400
        };
    }

    // Erro de limite de upload
    if (err.code === 'LIMIT_FILE_SIZE') {
        const message = 'Arquivo muito grande';
        error = {
            message,
            statusCode: 400
        };
    }

    // Erro de limite de taxa
    if (err.statusCode === 429) {
        const message = 'Muitas requisições. Tente novamente mais tarde.';
        error = {
            message,
            statusCode: 429
        };
    }

    res.status(error.statusCode || 500).json({
        success: false,
        message: error.message || 'Erro interno do servidor',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
};

module.exports = errorHandler;
