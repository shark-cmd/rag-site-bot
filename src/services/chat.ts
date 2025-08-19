import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config';

type Message = {
    role: 'user' | 'model' | 'system';
    parts: string | string[];
};

type ChatContext = {
    relevantChunks: Array<{
        text:string;
        metadata: {
            url: string;
            title: string;
        };
        score: number;
    }>;
};

export class ChatService {
    private model: any; // Type will be inferred from the GoogleGenerativeAI
    private chatHistory: Message[] = [];

    constructor() {
        const genAI = new GoogleGenerativeAI(config.gemini.apiKey);
        this.model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        this.initializeSystemPrompt();
    }

    private initializeSystemPrompt() {
        this.chatHistory.push({
            role: 'system',
            parts: [
                'You are a helpful AI assistant that provides accurate information based on the provided context.',
                'When answering questions, use only the information from the provided context.',
                'If the context does not contain enough information to answer the question, say "I don\'t have enough information to answer that question."',
                'Always cite your sources using the provided metadata (URL and title).',
                'Be concise and to the point in your responses.',
                'If the user asks a question that is not related to the provided context, politely inform them that you can only answer questions about the documentation.'
            ].join(' ')
        });
    }

    private formatContext(context: ChatContext): string {
        let formattedContext = 'RELEVANT DOCUMENTATION CHUNKS:\n\n';
        
        context.relevantChunks.forEach((chunk, index) => {
            formattedContext += `--- CHUNK ${index + 1} (Relevance: ${(chunk.score * 100).toFixed(1)}%) ---\n`;
            formattedContext += `Source: ${chunk.metadata.title} (${chunk.metadata.url})\n`;
            formattedContext += `Content: ${chunk.text}\n\n`;
        });
        
        return formattedContext;
    }

    private formatChatHistory(): string {
        return this.chatHistory
            .filter(msg => msg.role !== 'system')
            .map(msg => {
                const role = msg.role === 'user' ? 'USER' : 'ASSISTANT';
                return `${role}: ${Array.isArray(msg.parts) ? msg.parts.join('\n') : msg.parts}`;
            })
            .join('\n\n');
    }

    async generateResponse(userQuery: string, context: ChatContext): Promise<string> {
        try {
            // Add user message to chat history
            this.chatHistory.push({
                role: 'user',
                parts: userQuery
            });

            // Format the prompt with context and chat history
            const prompt = `
            CONTEXT:
            ${this.formatContext(context)}
            
            CHAT HISTORY:
            ${this.formatChatHistory()}
            
            INSTRUCTIONS:
            1. Answer the user's question based on the provided context.
            2. Be accurate and only use information from the context.
            3. If the context doesn't contain enough information, say so.
            4. Cite your sources using the provided URLs and titles.
            5. Be concise and helpful.
            
            USER'S QUESTION:
            ${userQuery}
            
            YOUR RESPONSE:`;

            // Generate response using the model
            const result = await this.model.generateContent({
                contents: [{
                    role: 'user',
                    parts: [{ text: prompt }]
                }]
            });

            const responseText = await result.response.text();
            
            // Add model's response to chat history
            this.chatHistory.push({
                role: 'model',
                parts: responseText
            });

            return responseText;
        } catch (error) {
            console.error('Error generating response:', error);
            throw new Error('Failed to generate response. Please try again.');
        }
    }

    clearHistory() {
        // Keep only the system prompt
        this.chatHistory = this.chatHistory.filter(msg => msg.role === 'system');
    }

    getHistory(): Message[] {
        return this.chatHistory;
    }
}
