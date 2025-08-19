import dotenv from 'dotenv';

dotenv.config();

export const config = {
    gemini: {
        apiKey: process.env.GEMINI_API_KEY || '',
    },
    qdrant: {
        url: process.env.QDRANT_URL || 'http://localhost:6333',
        apiKey: process.env.QDRANT_API_KEY,
    },
    app: {
        chunkSize: parseInt(process.env.CHUNK_SIZE || '1000', 10),
        collectionName: process.env.COLLECTION_NAME || 'documentation_embeddings',
    },
};

// Validate required configuration
if (!config.gemini.apiKey) {
    throw new Error('GEMINI_API_KEY is required in .env file');
}
