const { sequelize, Track } = require('./setup');

const sampleTracks = [
  { trackId: 1, songTitle: 'Dreams', artistName: 'Fleetwood Mac', albumName: 'Rumours', genre: 'Rock', duration: 257, releaseYear: 1977 },
  { trackId: 2, songTitle: 'Billie Jean', artistName: 'Michael Jackson', albumName: 'Thriller', genre: 'Pop', duration: 294, releaseYear: 1982 },
  { trackId: 3, songTitle: 'Take Five', artistName: 'The Dave Brubeck Quartet', albumName: 'Time Out', genre: 'Jazz', duration: 324, releaseYear: 1959 },
  { trackId: 4, songTitle: 'Blinding Lights', artistName: 'The Weeknd', albumName: 'After Hours', genre: 'Synth-pop', duration: 200, releaseYear: 2020 },
  { trackId: 5, songTitle: 'Lose Yourself', artistName: 'Eminem', albumName: '8 Mile', genre: 'Hip-hop', duration: 326, releaseYear: 2002 },
];

async function seedDatabase() {
  try {
    await sequelize.authenticate();
    await sequelize.transaction(async (transaction) => {
      // Stable seed IDs prevent repeat runs from duplicating or overwriting tracks.
      const existing = await Track.findAll({ attributes: ['trackId'], transaction });
      const existingIds = new Set(existing.map((track) => track.trackId));
      const missing = sampleTracks.filter((track) => !existingIds.has(track.trackId));
      await Track.bulkCreate(missing, { validate: true, transaction });
    });
    console.log('Sample music tracks seeded successfully.');
  } finally {
    await sequelize.close();
  }
}

if (require.main === module) {
  seedDatabase().catch((error) => {
    console.error('Database seeding failed. Run npm run setup first:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { seedDatabase };
