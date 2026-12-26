
export function errorHandler(err, req, res, next) {
    let status = err.status || 500;
    let message = err.message;

    // PostgreSQL: duplicate record
    if (err.code === '23505') {
        status = 409;
        message = 'This flashcard already exists';
    }

    // PostgreSQL: foreign key violation
    else if (err.code === '23503') {
        status = 400;
        message = 'Selected language does not exist';
    }

    // Log database and internal server errors
    if (err.code === '23505' ||
        err.code === '23503' ||
        status >= 500) {
        console.error(`[${req.requestId}]`, err);
    }

    if (status === 500) {
        message = 'Something went wrong on the server';
    }

    res.status(status).json({
        error: status === 500
            ? 'Internal Server Error'
            : message,
        message: message,
        requestId: req.requestId
    });
}
