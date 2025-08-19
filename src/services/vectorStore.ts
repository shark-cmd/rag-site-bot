import { QdrantClient } from '@qdrant/js-client-rest';
import { config } from '../config';

type Point = {
    id: string | number;
    vector: number[];
    payload: Record<string, any>;
};

type SearchResult = {
    id: string | number;
    version: number;
    score: number;
    payload: Record<string, any>;
    vector?: number[];
};

export class VectorStore {
    private client: QdrantClient;
    private collectionName: string;

    constructor() {
        this.client = new QdrantClient({
            url: config.qdrant.url,
            apiKey: config.qdrant.apiKey,
        });
        this.collectionName = config.app.collectionName;
    }

    /**
     * Initialize the collection if it doesn't exist
     */
    async initializeCollection(dimensions: number = 768) {
        try {
            const collections = await this.client.getCollections();
            const collectionExists = collections.collections.some(
                (c: any) => c.name === this.collectionName
            );

            if (!collectionExists) {
                console.log(`Creating collection: ${this.collectionName}`);
                await this.client.createCollection(this.collectionName, {
                    vectors: {
                        size: dimensions,
                        distance: 'Cosine',
                        on_disk: true,
                    },
                });
                console.log(`Collection ${this.collectionName} created`);
            } else {
                console.log(`Using existing collection: ${this.collectionName}`);
                
                // Get collection info to verify dimensions
                const collectionInfo = await this.client.getCollection(this.collectionName);
                const collectionDims = collectionInfo.config.params.vectors?.size;
                
                if (collectionDims !== dimensions) {
                    throw new Error(
                        `Collection exists with dimension ${collectionDims}, but ${dimensions} was specified. ` +
                        'Please specify a different collection name or delete the existing one.'
                    );
                }
            }
        } catch (error) {
            console.error('Error initializing collection:', error);
            throw error;
        }
    }

    /**
     * Upsert vectors into the collection
     */
    async upsertVectors(points: Point[]) {
        if (points.length === 0) return;

        try {
            console.log(`Upserting ${points.length} vectors...`);
            
            // Process in batches to avoid overwhelming the server
            const batchSize = 100;
            for (let i = 0; i < points.length; i += batchSize) {
                const batch = points.slice(i, i + batchSize);
                console.log(`Processing batch ${i / batchSize + 1}/${Math.ceil(points.length / batchSize)}`);
                
                await this.client.upsert(this.collectionName, {
                    wait: true,
                    points: batch.map(point => ({
                        id: point.id,
                        vector: point.vector,
                        payload: point.payload,
                    })),
                });
            }
            
            console.log(`Successfully upserted ${points.length} vectors`);
        } catch (error) {
            console.error('Error upserting vectors:', error);
            throw error;
        }
    }

    /**
     * Search for similar vectors
     */
    async search(
        vector: number[],
        limit: number = 5,
        scoreThreshold: number = 0.7
    ): Promise<SearchResult[]> {
        try {
            const searchResult = await this.client.search(this.collectionName, {
                vector,
                limit,
                with_payload: true,
                with_vector: false,
                score_threshold: scoreThreshold,
            });

            return searchResult.map((result: any) => ({
                id: result.id,
                version: result.version,
                score: result.score,
                payload: result.payload,
                vector: result.vector,
            }));
        } catch (error) {
            console.error('Error searching vectors:', error);
            throw error;
        }
    }

    /**
     * Get collection statistics
     */
    async getCollectionStats() {
        try {
            return await this.client.getCollection(this.collectionName);
        } catch (error) {
            console.error('Error getting collection stats:', error);
            throw error;
        }
    }

    /**
     * Delete the collection
     */
    async deleteCollection() {
        try {
            await this.client.deleteCollection(this.collectionName);
            console.log(`Collection ${this.collectionName} deleted`);
        } catch (error) {
            console.error('Error deleting collection:', error);
            throw error;
        }
    }
}
