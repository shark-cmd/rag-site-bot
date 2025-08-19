import { RecursiveUrlLoader } from "langchain/document_loaders/web/recursive_url";
import { compile } from "html-to-text";
import { Document } from "langchain/document";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { config } from '../config';

export class WebScraper {
    async crawlWebsite(url: string): Promise<Document[]> {
        try {
            console.log(`Crawling website: ${url}`);

            const loader = new RecursiveUrlLoader(url, {
                extractor: compile({ wordwrap: 130 }),
                maxDepth: 5,
                preventOutside: true,
            });

            const docs = await loader.load();
            
            console.log(`Crawled ${docs.length} pages.`);

            return docs;
        } catch (error) {
            console.error(`Error crawling website ${url}:`, error);
            throw error;
        }
    }

    async splitDocuments(docs: Document[]): Promise<Document[]> {
        const textSplitter = new RecursiveCharacterTextSplitter({
            chunkSize: config.app.chunkSize,
            chunkOverlap: 200, // A good starting point for overlap
        });

        const splitDocs = await textSplitter.splitDocuments(docs);
        console.log(`Split ${docs.length} documents into ${splitDocs.length} chunks.`);

        return splitDocs;
    }
}
