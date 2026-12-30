// The single place where errors become HTTP responses.
export function errorHandler(error, req, res, next) {
  let status = error.status || error.statusCode || 500;
  let message = error.message;
  if (error.name === 'ValidationError') status = 400;
  if (error.name === 'CastError') { status = 400; message = 'Invalid id or value'; }
  if (error.code === 11000) {
    status = 409;
    message = `That ${Object.keys(error.keyValue || { value: 1 })[0]} is already in use`;
  }
  if (status >= 500) {
    console.error(error);
    message = 'Something went wrong on the server';
  }
  res.status(status).json({ message, details: error.details });
}
