const express = require('express');
const { ValidationError } = require('sequelize');
const { sequelize, Track } = require('./database/setup');

function createApp() {
  const app = express();
  app.use(express.json());

  function validateTrack(req, res, next) {
    const body = req.body;
    const required = ['songTitle', 'artistName', 'albumName', 'genre'];
    if (!body || Array.isArray(body) || required.some((field) =>
      typeof body[field] !== 'string' || !body[field].trim() || body[field].trim().length > 255
    )) {
      return res.status(400).json({
        error: 'songTitle, artistName, albumName, and genre must be non-empty strings of at most 255 characters.',
      });
    }
    for (const field of ['duration', 'releaseYear']) {
      const value = body[field];
      if (value !== undefined && value !== null &&
          (!Number.isSafeInteger(value) || value <= 0 || (field === 'releaseYear' && value > 9999))) {
        return res.status(400).json({
          error: field === 'duration'
            ? 'Duration must be a positive integer in seconds or null.'
            : 'Release year must be an integer from 1 to 9999 or null.',
        });
      }
    }
    res.locals.trackData = {
      songTitle: body.songTitle.trim(),
      artistName: body.artistName.trim(),
      albumName: body.albumName.trim(),
      genre: body.genre.trim(),
      duration: body.duration ?? null,
      releaseYear: body.releaseYear ?? null,
    };
    next();
  }

  app.param('id', (req, res, next, value) => {
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
      return res.status(400).json({ error: 'Track ID must be a positive integer.' });
    }
    res.locals.trackId = Number(value);
    next();
  });

  app.get('/api/tracks', async (req, res) => {
    const tracks = await Track.findAll({ order: [['trackId', 'ASC']] });
    res.status(200).json(tracks);
  });

  app.get('/api/tracks/:id', async (req, res) => {
    const track = await Track.findByPk(res.locals.trackId);
    if (!track) return res.status(404).json({ error: 'Track not found.' });
    res.status(200).json(track);
  });

  app.post('/api/tracks', validateTrack, async (req, res) => {
    const track = await Track.create(res.locals.trackData);
    res.status(201).location(`/api/tracks/${track.trackId}`).json(track);
  });

  app.put('/api/tracks/:id', validateTrack, async (req, res) => {
    const id = res.locals.trackId;
    const [updatedCount] = await Track.update(res.locals.trackData, { where: { trackId: id } });
    if (updatedCount === 0) return res.status(404).json({ error: 'Track not found.' });
    res.status(200).json({ trackId: id, ...res.locals.trackData });
  });

  app.delete('/api/tracks/:id', async (req, res) => {
    const deletedCount = await Track.destroy({ where: { trackId: res.locals.trackId } });
    if (deletedCount === 0) return res.status(404).json({ error: 'Track not found.' });
    res.status(200).json({ message: 'Track deleted.' });
  });

  app.use((req, res) => res.status(404).json({ error: 'Endpoint not found.' }));
  app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body must contain valid JSON.' });
    }
    if (error instanceof ValidationError) {
      return res.status(400).json({ error: error.errors.map((item) => item.message).join(' ') });
    }
    console.error('Request failed:', error.message);
    res.status(error.status || 500).json({ error: 'Unable to complete the request.' });
  });
  return app;
}

async function startServer() {
  await sequelize.authenticate();
  await Track.findAll({ limit: 1 });
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535.');
  }
  const server = createApp().listen(port, () => {
    console.log(`Music library API running at http://localhost:${port}/api/tracks`);
  });
  const shutdown = () => server.close(() => sequelize.close());
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  return server;
}

if (require.main === module) {
  startServer().catch(async (error) => {
    console.error('Could not start API. Check .env and run setup and seed:', error.message);
    await sequelize.close();
    process.exitCode = 1;
  });
}

module.exports = { createApp, startServer };
