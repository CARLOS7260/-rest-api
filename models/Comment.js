const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
    content: {
        type: String,
        required: [true, 'Conteúdo do comentário é obrigatório'],
        trim: true,
        minlength: [1, 'Comentário deve ter pelo menos 1 caractere'],
        maxlength: [1000, 'Comentário deve ter no máximo 1000 caracteres']
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Autor é obrigatório']
    },
    post: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post',
        required: [true, 'Post é obrigatório']
    },
    parentComment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Comment',
        default: null
    },
    likes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    isEdited: {
        type: Boolean,
        default: false
    },
    editedAt: {
        type: Date,
        default: null
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    deletedAt: {
        type: Date,
        default: null
    },
    deletedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Índices para performance
commentSchema.index({ post: 1, createdAt: -1 });
commentSchema.index({ author: 1, createdAt: -1 });
commentSchema.index({ parentComment: 1 });
commentSchema.index({ isDeleted: 1 });

// Virtual para número de likes
commentSchema.virtual('likesCount').get(function () {
    return this.likes ? this.likes.length : 0;
});

// Virtual para respostas (comentários filhos)
commentSchema.virtual('replies', {
    ref: 'Comment',
    localField: '_id',
    foreignField: 'parentComment',
    match: { isDeleted: false }
});

// Virtual para número de respostas
commentSchema.virtual('repliesCount', {
    ref: 'Comment',
    localField: '_id',
    foreignField: 'parentComment',
    count: true,
    match: { isDeleted: false }
});

// Middleware para definir data de edição
commentSchema.pre('save', function (next) {
    if (this.isModified('content') && !this.isNew) {
        this.isEdited = true;
        this.editedAt = new Date();
    }
    next();
});

// Middleware para soft delete
commentSchema.pre('save', function (next) {
    if (this.isModified('isDeleted') && this.isDeleted && !this.deletedAt) {
        this.deletedAt = new Date();
    }
    next();
});

// Método para adicionar/remover like
commentSchema.methods.toggleLike = function (userId) {
    const likeIndex = this.likes.indexOf(userId);

    if (likeIndex > -1) {
        // Remove like
        this.likes.splice(likeIndex, 1);
        return { liked: false, likesCount: this.likes.length };
    } else {
        // Adiciona like
        this.likes.push(userId);
        return { liked: true, likesCount: this.likes.length };
    }
};

// Método para verificar se usuário curtiu o comentário
commentSchema.methods.isLikedBy = function (userId) {
    return this.likes.includes(userId);
};

// Método para soft delete
commentSchema.methods.softDelete = function (deletedBy) {
    this.isDeleted = true;
    this.deletedAt = new Date();
    this.deletedBy = deletedBy;
    return this.save();
};

// Método para restaurar comentário deletado
commentSchema.methods.restore = function () {
    this.isDeleted = false;
    this.deletedAt = null;
    this.deletedBy = null;
    return this.save();
};

// Método estático para buscar comentários de um post
commentSchema.statics.findByPost = function (postId, options = {}) {
    const {
        page = 1,
        limit = 20,
        includeReplies = true,
        sortBy = 'createdAt',
        sortOrder = 'asc'
    } = options;

    const query = {
        post: postId,
        isDeleted: false
    };

    if (!includeReplies) {
        query.parentComment = null;
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    return this.find(query)
        .sort(sortOptions)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('author', 'username firstName lastName avatar')
        .populate('replies');
};

// Método estático para buscar comentários de um usuário
commentSchema.statics.findByUser = function (userId, options = {}) {
    const {
        page = 1,
        limit = 20,
        sortBy = 'createdAt',
        sortOrder = 'desc'
    } = options;

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    return this.find({
        author: userId,
        isDeleted: false
    })
        .sort(sortOptions)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('post', 'title slug')
        .populate('author', 'username firstName lastName avatar');
};

// Método estático para buscar comentários mais curtidos
commentSchema.statics.findMostLiked = function (options = {}) {
    const {
        limit = 10,
        postId = null,
        timeRange = null
    } = options;

    const query = { isDeleted: false };

    if (postId) query.post = postId;

    if (timeRange) {
        const now = new Date();
        const timeRangeMs = timeRange * 24 * 60 * 60 * 1000; // Converter dias para ms
        query.createdAt = { $gte: new Date(now.getTime() - timeRangeMs) };
    }

    return this.find(query)
        .sort({ likesCount: -1, createdAt: -1 })
        .limit(limit)
        .populate('author', 'username firstName lastName avatar')
        .populate('post', 'title slug');
};

// Método estático para estatísticas de comentários
commentSchema.statics.getStats = function (options = {}) {
    const { postId = null, userId = null, timeRange = null } = options;

    const matchQuery = { isDeleted: false };

    if (postId) matchQuery.post = postId;
    if (userId) matchQuery.author = userId;

    if (timeRange) {
        const now = new Date();
        const timeRangeMs = timeRange * 24 * 60 * 60 * 1000;
        matchQuery.createdAt = { $gte: new Date(now.getTime() - timeRangeMs) };
    }

    return this.aggregate([
        { $match: matchQuery },
        {
            $group: {
                _id: null,
                totalComments: { $sum: 1 },
                totalLikes: { $sum: { $size: '$likes' } },
                averageLikes: { $avg: { $size: '$likes' } }
            }
        }
    ]);
};

module.exports = mongoose.model('Comment', commentSchema);
