# RAG Chatbot with Gemini and Qdrant

A Retrieval-Augmented Generation (RAG) chatbot that uses Google's Gemini models for embeddings and generation, and Qdrant as the vector database. This chatbot can be pointed at a website, which it will crawl and index, allowing you to ask questions about the content of the site.

## Features

- **Website Crawling**: Recursively crawls a website to a configurable depth, staying within the same domain.
- **Content Extraction**: Uses LangChain to extract and clean text content from web pages.
- **Text Chunking**: Splits documents into appropriately sized chunks for embedding, using LangChain's text splitters.
- **Vector Embeddings**: Generates vector embeddings for text chunks using Google's Gemini models.
- **Vector Storage**: Stores and indexes vectors in a Qdrant database for efficient similarity search.
- **Conversational AI**: Provides a conversational interface for asking questions about the indexed content.
- **Source Citation**: Cites the sources of the information used to generate a response.

## Prerequisites

- **Docker and Docker Compose**: The recommended way to run this project is with Docker.
- **Google Gemini API Key**: You'll need an API key from Google AI Studio.

Alternatively, for manual setup, you will need:
- Node.js 18+
- npm or yarn
- A running Qdrant database instance

## Running with Docker (Recommended)

This project is set up to run with Docker Compose, which orchestrates the chatbot application and the Qdrant database.

1.  **Clone the repository**:
    ```bash
    git clone <repository-url>
    cd rag-chatbot
    ```

2.  **Create an environment file**:
    -   There is a `.env` file in the repository. You just need to add your `GEMINI_API_KEY` to it.

3.  **Build and start the services**:
    ```bash
    docker-compose up --build
    ```
    This command will build the chatbot's Docker image and start both the chatbot and Qdrant services. The `-d` flag can be added to run the services in the background.

You can now interact with the chatbot in your terminal.

## Manual Setup

If you prefer not to use Docker, you can follow these steps:

1.  **Install dependencies**:
    ```bash
    npm install
    ```

2.  **Start a Qdrant instance**:
    You need to have a Qdrant database running and accessible to the application. You can run one with Docker:
    ```bash
    docker run -p 6333:6333 qdrant/qdrant
    ```

3.  **Set up environment variables**:
    -   Update the `.env` file with your `GEMINI_API_KEY` and the URL of your Qdrant instance.

4.  **Build and start the application**:
    ```bash
    npm run build
    npm start
    ```

## Configuration

The application is configured via the `.env` file:

```env
# Gemini API Configuration
GEMINI_API_KEY=your_gemini_api_key_here

# Qdrant Configuration (used for manual setup)
QDRANT_URL=http://localhost:6333
QDRANT_API_KEY=

# Application Configuration
CHUNK_SIZE=1000
COLLECTION_NAME=documentation_embeddings
```
**Note**: When running with Docker Compose, the `QDRANT_URL` is automatically set to point to the Qdrant service.

## Usage

Once the application is running, you can use the following commands in the terminal:

1.  **Index a website**:
    ```
    index <url>
    ```
    Example: `index https://docs.langchain.com/`

2.  **Start a chat session**:
    ```
    chat
    ```

... (rest of the file remains the same) ...

## Project Structure

```
rag-chatbot/
├── src/
│   ├── ...
├── .env
├── Dockerfile
├── docker-compose.yml
├── package.json
└── tsconfig.json
```

## Example Workflow

1.  **Index a documentation website**:
    ```
    rag-chatbot> index https://docs.langchain.com/
    ```

2.  **Start a chat session**:
    ```
    rag-chatbot> chat
    ```

3.  **Ask questions about the documentation**:
    ```
    You: How do I use the Cheerio web loader?
    ```

## Troubleshooting

-   **`ECONNREFUSED` Error on Startup**:
    If you see an error containing `ECONNREFUSED` when the application is starting or when you try to index a site, it means the application cannot connect to the Qdrant database.
    -   If you are using Docker Compose, ensure the Qdrant service is running correctly (`docker-compose ps`).
    -   If you are running manually, make sure you have started a Qdrant instance separately and that the `QDRANT_URL` in your `.env` file is correct.

-   **`Could not parse CSS stylesheet` Warnings**:
    While indexing a website, you may see several `Error: Could not parse CSS stylesheet` warnings in the log. These are non-fatal warnings from the underlying page parsing library (`jsdom`) and can be safely ignored. They happen when a website uses modern CSS features that the parser does not fully support, but they do not prevent the content of the page from being extracted.

-   **API Key Errors**:
    Verify your `GEMINI_API_KEY` is correct in the `.env` file and has sufficient quota.

-   **Memory Issues**:
    For large websites, consider increasing the Node.js memory limit. This can be done by setting the `NODE_OPTIONS` environment variable. For example: `NODE_OPTIONS="--max-old-space-size=4096"`.

## License

MIT
