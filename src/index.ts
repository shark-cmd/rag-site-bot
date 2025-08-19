import { config } from './config';
import { WebScraper } from './services/scraper';
import { EmbeddingService } from './services/embeddings';
import { VectorStore } from './services/vectorStore';
import { ChatService } from './services/chat';
import * as readline from 'readline';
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

// Main command line interface
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: 'rag-chatbot> ',
});

// App state
let mode: 'command' | 'chat' = 'command';

// Main function - The application's main loop
async function main() {
    console.log('=== RAG Chatbot ===');
    console.log('Available commands: index <url>, chat, clear, stats, exit');
    console.log('');

    rl.prompt();

    rl.on('line', async (line) => {
        try {
            if (mode === 'chat') {
                await handleChatInput(line);
            } else {
                await handleCommandInput(line);
            }
        } catch (error) {
            console.error('An error occurred:', error instanceof Error ? error.message : String(error));
            // In case of error, always return to a known state
            if (mode === 'chat') {
                 rl.setPrompt('You: ');
            } else {
                 rl.setPrompt('rag-chatbot> ');
            }
            rl.prompt();
        }
    });

    rl.on('close', () => {
        console.log('Goodbye!');
        process.exit(0);
    });
}

// Handles input when in 'command' mode
async function handleCommandInput(line: string) {
    const [command, ...args] = line.trim().split(' ');
    const url = args.join(' ');

    switch (command.toLowerCase()) {
        case 'index':
            if (!url) {
                console.log('Please provide a URL to index.');
            } else {
                await indexWebsite(url);
            }
            break;

        case 'chat':
            mode = 'chat';
            console.log('\nStarting chat session. Type "exit" to return to commands.\n');
            rl.setPrompt('You: ');
            break;

        case 'clear':
            chatService.clearHistory();
            console.log('Chat history cleared.');
            break;

        case 'stats':
            await showStats();
            break;

        case 'exit':
            rl.close();
            return; // Exit without showing another prompt

        case '':
            break; // Ignore empty lines

        default:
            console.log('Unknown command. Available commands: index <url>, chat, clear, stats, exit');
    }
    rl.prompt();
}

// Handles input when in 'chat' mode
async function handleChatInput(query: string) {
    if (query.toLowerCase() === 'exit') {
        mode = 'command';
        console.log('\nChat session ended.\n');
        rl.setPrompt('rag-chatbot> ');
        rl.prompt();
        return;
    }

    try {
        console.log('\nAssistant: Thinking...');
        const queryEmbedding = await embeddingService.generateEmbedding(query);
        const results = await vectorStore.search(queryEmbedding, 5);

        const context = {
            relevantChunks: results.map(result => ({
                text: result.payload.text as string,
                metadata: {
                    // Use 'source' for URL and title, as title is not available
                    url: result.payload.source as string,
                    title: result.payload.source as string,
                },
                score: result.score,
            })),
        };

        const response = await chatService.generateResponse(query, context);
        console.log(`\n${response}\n`);

        if (context.relevantChunks.length > 0) {
            console.log('Sources:');
            const sources = new Set<string>();
            context.relevantChunks.forEach(chunk => {
                // Use a consistent title/URL from metadata
                sources.add(`- ${chunk.metadata.title}`);
            });
            sources.forEach(source => console.log(source));
            console.log('');
        }
    } catch (error) {
        console.error('Error during chat query:', error instanceof Error ? error.message : String(error));
    }

    rl.prompt();
}

// Index a website
async function indexWebsite(url: string) {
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
            // Ensure 'source' is in the payload for citation
            source: chunk.metadata.source,
            timestamp: new Date().toISOString(),
        },
    }));
    
    if (points.length > 0) {
        await vectorStore.initializeCollection(points[0].vector.length);
    }
    
    await vectorStore.upsertVectors(points);
    
    console.log(`\nSuccessfully indexed ${points.length} chunks from ${url}`);
    console.log(`Processed data saved to: ${outputFile}`);
}

// Show collection statistics
async function showStats() {
    try {
        const stats = await vectorStore.getCollectionStats();
        console.log('\nCollection Statistics:');
        console.log(`- Dimension: ${stats.config.params.vectors?.size ?? 'N/A'}`);
        // Use nullish coalescing to handle undefined counts
        console.log(`- Vectors count: ${stats.vectors_count ?? 0}`);
        console.log(`- Points count: ${stats.points_count ?? 0}`);
        console.log(`- Status: ${stats.status}`);
        console.log('');
    } catch (error) {
        console.error('Failed to get collection statistics:', error);
    }
}

// Run the application
main().catch(console.error);
