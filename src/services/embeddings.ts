import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config';

export class EmbeddingService {
    private model: any; // Type will be inferred from the GoogleGenerativeAI
    private batchSize: number = 10; // Number of texts to process in a single batch

    constructor() {
        const genAI = new GoogleGenerativeAI(config.gemini.apiKey);
        this.model = genAI.getGenerativeModel({ model: 'embedding-001' });
    }

    /**
     * Generate embeddings for a single text
     */
    async generateEmbedding(text: string): Promise<number[]> {
        try {
            const result = await this.model.embedContent({
                content: { role: 'user', parts: [{ text }] },
                taskType: 'retrieval_document',
                title: 'Document Chunk',
            });
            
            if (!result.embedding || !Array.isArray(result.embedding.values)) {
                throw new Error('Invalid embedding response format');
            }
            
            return result.embedding.values;
        } catch (error) {
            console.error('Error generating embedding:', error);
            throw new Error(`Failed to generate embedding: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    /**
     * Generate embeddings for multiple texts in batches
     */
    async generateEmbeddings(texts: string[]): Promise<number[][]> {
        const embeddings: number[][] = [];
        
        for (let i = 0; i < texts.length; i += this.batchSize) {
            const batch = texts.slice(i, i + this.batchSize);
            console.log(`Processing batch ${i / this.batchSize + 1}/${Math.ceil(texts.length / this.batchSize)}`);
            
            const batchPromises = batch.map(text => this.generateEmbedding(text));
            const batchResults = await Promise.all(batchPromises);
            
            embeddings.push(...batchResults);
            
            // Add a small delay between batches to avoid rate limiting
            if (i + this.batchSize < texts.length) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }
        
        return embeddings;
    }

    /**
     * Calculate cosine similarity between two vectors
     */
    cosineSimilarity(vecA: number[], vecB: number[]): number {
        if (vecA.length !== vecB.length) {
            throw new Error('Vectors must have the same length');
        }
        
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;
        
        for (let i = 0; i < vecA.length; i++) {
            dotProduct += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }
        
        normA = Math.sqrt(normA);
        normB = Math.sqrt(normB);
        
        if (normA === 0 || normB === 0) {
            return 0; // Avoid division by zero
        }
        
        return dotProduct / (normA * normB);
    }
}
