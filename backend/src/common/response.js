import { HttpError } from './httpStatus.js';

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code===11000) return res.status(409).json({message:'That name is already in use. Choose another name.'});
  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message, fields: error.fields });
  }
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Request exceeds the size limit.' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON.' });
  if (error.status === 415) return res.status(415).json({ message: 'Unsupported request encoding.' });
  if (error.name === 'MongoServerSelectionError' || error.name === 'MongoNotConnectedError') {
    return res.status(503).json({ message: 'Storage is unavailable. Please try again.' });
  }
  console.error('Request failed', error.name, error.code);
  return res.status(500).json({ message: 'Something went wrong. Please try again.' });
}
