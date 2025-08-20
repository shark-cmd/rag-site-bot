import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { indexWebsite, handleChatQuery, getStats, clearHistory } from './index';

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// API endpoint to index a website
app.post('/api/index', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { url } = req.body;
        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }
        const result = await indexWebsite(url);
        res.json(result);
    } catch (error) {
        next(error);
    }
});

// API endpoint for chat
app.post('/api/chat', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { message } = req.body;
        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }
        const result = await handleChatQuery(message);
        res.json(result);
    } catch (error) {
        next(error);
    }
});

// API endpoint to get stats
app.get('/api/stats', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const stats = await getStats();
        res.json(stats);
    } catch (error) {
        next(error);
    }
});

// API endpoint to clear chat history
app.post('/api/clear', (req: Request, res: Response, next: NextFunction) => {
    try {
        clearHistory();
        res.json({ message: 'Chat history cleared' });
    } catch (error) {
        next(error);
    }
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something broke!', message: err.message });
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
