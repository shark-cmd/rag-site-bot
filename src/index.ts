import { config } from './config';
import { WebScraper } from './services/scraper';
import { EmbeddingService } from './services/embeddings';
import { VectorStore } from './services/vectorStore';
import { ChatService } from './services/chat';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

// Create output directory if it doesn't exist
const OUTPUT_DIR = path.join(__dirname, '..', 'output');
if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Initialize services
const scraper = new WebScraper();
const embeddingService = new EmbeddingService();
const vectorStore = new VectorStore();
const chatService = new ChatService();

// Index a website
export async function indexWebsite(url: string) {
    console.log(`Indexing website: ${url}`);
    const docs = await scraper.crawlWebsite(url);
    console.log(`Crawled ${docs.length} pages. Splitting documents...`);
    const chunks = await scraper.splitDocuments(docs);

    const outputFile = path.join(OUTPUT_DIR, `processed_${Date.now()}.json`);
    fs.writeFileSync(outputFile, JSON.stringify(chunks, null, 2));
    
    console.log('Generating embeddings...');
    const texts = chunks.map(chunk => chunk.pageContent);
    const embeddings = await embeddingService.generateEmbeddings(texts);
    
    console.log('Storing vectors in Qdrant...');
    const points = chunks.map((chunk, index) => ({
        id: crypto.randomUUID(),
        vector: embeddings[index],
        payload: {
            text: chunk.pageContent,
            source: chunk.metadata.source,
            timestamp: new Date().toISOString(),
        },
    }));
    
    if (points.length > 0) {
        await vectorStore.initializeCollection(points[0].vector.length);
    }
    
    await vectorStore.upsertVectors(points);
    
    return {
        message: `Successfully indexed ${points.length} chunks from ${url}`,
        outputFile,
    };
}

// Handle a chat query
export async function handleChatQuery(query: string) {
    const queryEmbedding = await embeddingService.generateEmbedding(query);
    const results = await vectorStore.search(queryEmbedding, 5);

    const context = {
        relevantChunks: results.map(result => ({
            text: result.payload.text as string,
            metadata: {
                url: result.payload.source as string,
                title: result.payload.source as string,
            },
            score: result.score,
        })),
    };

    const response = await chatService.generateResponse(query, context);
    const sources = new Set<string>();
    context.relevantChunks.forEach(chunk => {
        sources.add(chunk.metadata.title);
    });

    return {
        response,
        sources: Array.from(sources),
    };
}

// Get collection statistics
export async function getStats() {
    return await vectorStore.getCollectionStats();
}

// Clear chat history
export function clearHistory() {
    chatService.clearHistory();
}
