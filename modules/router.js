import { getAll } from './storage.js';
async function route(request, response) {
    const method = request.method;
    const url = request.url;

    if (method === 'GET' && url === '/') {
        response.writeHead(200, {
            'Content-Type': 'text/plain'
        });

        response.end('Welcome to Language Flashcards!');
    }
    else if (method === 'GET' && url === '/api/cards') {
        const cards = await getAll();

        response.writeHead(200, {
            'Content-Type': 'application/json'
        });

        response.end(JSON.stringify(cards));
    }
    else {
        response.writeHead(404, {
            'Content-Type': 'text/plain'
        });

        response.end('Page not found');
    }
}

export default route;
