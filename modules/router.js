import { getAll, getById, create} from './storage.js';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function getRequestBody(request) {
    return new Promise((resolve, reject) => {
        let body = '';

        request.on('data', chunk => {
            body += chunk;
        });

        request.on('end', () => {
            resolve(body);
        });

        request.on('error', error => {
            reject(error);
        });
    });
}

async function serveStaticFile(response, filePath, contentType) {
    const file = await readFile(filePath);

    response.writeHead(200, {
        'Content-Type': contentType
    });

    response.end(file);
}

async function route(request, response) {
    try{
    const method = request.method;
    const parsedUrl = new URL(request.url, `http://${request.headers.host}`);
    const url = parsedUrl.pathname;
    const language = parsedUrl.searchParams.get('language');

    if (method === 'GET' && url === '/') {
        await serveStaticFile(
            response,
            path.join(PUBLIC_DIR, 'index.html'),
            'text/html'
        );
    }
    else if (method === 'GET' && url === '/api/cards') {
        let cards = await getAll();

        if (language) {
            cards = cards.filter(card => card.language === language);
        }
        response.writeHead(200, {
            'Content-Type': 'application/json'
        });

        response.end(JSON.stringify(cards));
    }
    else if (method === 'GET' && /^\/api\/cards\/\d+$/.test(url)) {
    const id = url.split('/')[3];
    const card = await getById(id);

    if (card) {
        response.writeHead(200, {
              'Content-Type': 'application/json'
        });

        response.end(JSON.stringify(card));
    } else {
           response.writeHead(404, {
              'Content-Type': 'application/json'
            });

            response.end(JSON.stringify({ message: 'Card not found' }));
        }
    }
    else if (method === 'POST' && url === '/api/cards') {
        const body = await getRequestBody(request);
        let data;

        try {
            data = JSON.parse(body);
        } catch {
            response.writeHead(400, {
                'Content-Type': 'application/json'
            });

            response.end(JSON.stringify({
                message: 'Invalid JSON'
            }));

            return;
        }
        if (
            !data ||
            typeof data !== 'object' ||
            Array.isArray(data) ||
            typeof data.word !== 'string' ||
            !data.word.trim() ||
            typeof data.translation !== 'string' ||
            !data.translation.trim() ||
            typeof data.language !== 'string' ||
            !data.language.trim() ||
            typeof data.level !== 'string' ||
            !data.level.trim() ||
            !Number.isFinite(data.difficulty) ||
            data.difficulty < 1 ||
            data.difficulty > 10
        ) {
            response.writeHead(400, {
                'Content-Type': 'application/json'
            });

            response.end(JSON.stringify({
                message: 'Invalid card data'
            }));

            return;
        }
        const newCard = await create(data);

        response.writeHead(201, {
            'Content-Type': 'application/json'
        });

        response.end(JSON.stringify(newCard));
    }
    else if (method === 'GET' && url === '/style.css') {
        await serveStaticFile(
            response,
            path.join(PUBLIC_DIR, 'style.css'),
            'text/css'
        );
    }
    else if (method === 'GET' && url === '/app.js') {
        await serveStaticFile(
            response,
            path.join(PUBLIC_DIR, 'app.js'),
            'application/javascript'
        );
    }
    else if (['GET', 'POST'].includes(method)) {
    response.writeHead(404, {
        'Content-Type': 'application/json'
    });

    response.end(JSON.stringify({
        message: 'Route not found'
        }));
    }

    else {
        response.writeHead(405, {
            'Content-Type': 'application/json',
            'Allow': 'GET, POST'
        });

        response.end(JSON.stringify({
            message: 'Method not allowed'
        }));
    }
    } catch (error) {
        console.error(error);

        if (response.headersSent) {
            response.end();
            return;
        }

        if (error.code === 'ENOENT') {
            response.writeHead(404, {
            'Content-Type': 'application/json'
            });

            response.end(JSON.stringify({
                message: 'File not found'
            }));

            return;
        }

        response.writeHead(500, {
            'Content-Type': 'application/json'
        });

        response.end(JSON.stringify({
            message: 'Internal Server Error'
        }));
    }
}

export default route;
