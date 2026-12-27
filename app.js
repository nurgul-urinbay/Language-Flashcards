import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import cardsRouter from './routes/cards.routes.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler } from './middleware/errorHandler.js';
import languagesRouter from './routes/languages.routes.js';
import externalRouter from './routes/external.routes.js'; 

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');

const app = express();

//Middleware
app.use(requestLogger);
app.use(express.json());
app.use(express.static(PUBLIC_DIR));

//Main page
app.get('/', (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

//API routes
app.use('/api/cards', cardsRouter);
app.use('/api/languages', languagesRouter);
app.use('/api/external', externalRouter);

//404 handler
app.use((req, res, next) => {
    const error = new Error('Route not found');
    error.status = 404;
    next(error);
});

//Centralized error handler
app.use(errorHandler);

export default app;