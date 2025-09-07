const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Título é obrigatório'],
        trim: true,
        minlength: [5, 'Título deve ter pelo menos 5 caracteres'],
        maxlength: [200, 'Título deve ter no máximo 200 caracteres']
    },
    content: {
        type: String,
        required: [true, 'Conteúdo é obrigatório'],
        minlength: [10, 'Conteúdo deve ter pelo menos 10 caracteres'],
        maxlength: [10000, 'Conteúdo deve ter no máximo 10000 caracteres']
    },
    excerpt: {
        type: String,
        maxlength: [500, 'Resumo deve ter no máximo 500 caracteres'],
        default: ''
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Autor é obrigatório']
    },
    tags: [{
        type: String,
        trim: true,
        maxlength: [30, 'Tag deve ter no máximo 30 caracteres']
    }],
    category: {
        type: String,
        enum: ['technology', 'business', 'lifestyle', 'education', 'other'],
        default: 'other'
    },
    image: {
        type: String,
        default: null
    },
    likes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    views: {
        type: Number,
        default: 0
    },
    isPublished: {
        type: Boolean,
        default: false
    },
    publishedAt: {
        type: Date,
        default: null
    },
    slug: {
        type: String,
        unique: true,
        lowercase: true,
        trim: true
    },
    readingTime: {
        type: Number, // em minutos
        default: 0
    },
    featured: {
        type: Boolean,
        default: false
    },
    seoTitle: {
        type: String,
        maxlength: [60, 'SEO title deve ter no máximo 60 caracteres']
    },
    seoDescription: {
        type: String,
        maxlength: [160, 'SEO description deve ter no máximo 160 caracteres']
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Índices para performance
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ isPublished: 1, publishedAt: -1 });
postSchema.index({ tags: 1 });
postSchema.index({ category: 1 });
postSchema.index({ slug: 1 });
postSchema.index({ title: 'text', content: 'text' }); // Índice de texto para busca

// Virtual para número de likes
postSchema.virtual('likesCount').get(function () {
    return this.likes ? this.likes.length : 0;
});

// Virtual para número de comentários
postSchema.virtual('commentsCount', {
    ref: 'Comment',
    localField: '_id',
    foreignField: 'post',
    count: true
});

// Middleware para gerar slug antes de salvar
postSchema.pre('save', function (next) {
    if (this.isModified('title') && !this.slug) {
        this.slug = this.title
            .toLowerCase()
            .replace(/[^a-z0-9 -]/g, '') // Remove caracteres especiais
            .replace(/\s+/g, '-') // Substitui espaços por hífens
            .replace(/-+/g, '-') // Remove hífens duplicados
            .trim('-'); // Remove hífens do início e fim
    }
    next();
});

// Middleware para calcular tempo de leitura
postSchema.pre('save', function (next) {
    if (this.isModified('content')) {
        const wordsPerMinute = 200;
        const wordCount = this.content.split(/\s+/).length;
        this.readingTime = Math.ceil(wordCount / wordsPerMinute);
    }
    next();
});

// Middleware para definir data de publicação
postSchema.pre('save', function (next) {
    if (this.isModified('isPublished') && this.isPublished && !this.publishedAt) {
        this.publishedAt = new Date();
    }
    next();
});

// Middleware para gerar excerpt se não fornecido
postSchema.pre('save', function (next) {
    if (this.isModified('content') && !this.excerpt) {
        this.excerpt = this.content.substring(0, 200).replace(/<[^>]*>/g, '') + '...';
    }
    next();
});

// Método para incrementar visualizações
postSchema.methods.incrementViews = function () {
    this.views += 1;
    return this.save();
};

// Método para adicionar/remover like
postSchema.methods.toggleLike = function (userId) {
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

// Método para verificar se usuário curtiu o post
postSchema.methods.isLikedBy = function (userId) {
    return this.likes.includes(userId);
};

// Método estático para buscar posts por tag
postSchema.statics.findByTag = function (tag) {
    return this.find({
        tags: { $in: [tag] },
        isPublished: true
    }).populate('author', 'username firstName lastName avatar');
};

// Método estático para buscar posts por categoria
postSchema.statics.findByCategory = function (category) {
    return this.find({
        category: category,
        isPublished: true
    }).populate('author', 'username firstName lastName avatar');
};

// Método estático para buscar posts populares
postSchema.statics.findPopular = function (limit = 10) {
    return this.find({ isPublished: true })
        .sort({ views: -1, likesCount: -1 })
        .limit(limit)
        .populate('author', 'username firstName lastName avatar');
};

// Método estático para buscar posts relacionados
postSchema.statics.findRelated = function (postId, limit = 5) {
    return this.findById(postId).then(post => {
        if (!post) return [];

        return this.find({
            _id: { $ne: postId },
            $or: [
                { tags: { $in: post.tags } },
                { category: post.category }
            ],
            isPublished: true
        })
            .sort({ publishedAt: -1 })
            .limit(limit)
            .populate('author', 'username firstName lastName avatar');
    });
};

// Método estático para busca de texto
postSchema.statics.search = function (query, options = {}) {
    const {
        page = 1,
        limit = 10,
        category,
        tags,
        author,
        sortBy = 'publishedAt',
        sortOrder = 'desc'
    } = options;

    const searchQuery = {
        isPublished: true,
        $text: { $search: query }
    };

    if (category) searchQuery.category = category;
    if (tags) searchQuery.tags = { $in: tags };
    if (author) searchQuery.author = author;

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    return this.find(searchQuery)
        .sort(sortOptions)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('author', 'username firstName lastName avatar');
};

module.exports = mongoose.model('Post', postSchema);
