const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { Sequelize, DataTypes } = require('sequelize');

const environment = process.env.NODE_ENV || 'development';
const configurations = {
  development: { storage: process.env.DEV_DB_STORAGE || 'music_library.db' },
  production: { storage: process.env.PROD_DB_STORAGE || 'music_library.production.db' },
};
if (!configurations[environment]) {
  throw new Error('NODE_ENV must be development or production.');
}
const storage = process.env.DB_STORAGE || configurations[environment].storage;
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: storage === ':memory:' ? storage : path.resolve(__dirname, '..', storage),
  logging: false,
});

const Track = sequelize.define('Track', {
  trackId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  songTitle: { type: DataTypes.STRING, allowNull: false, validate: { notEmpty: true } },
  artistName: { type: DataTypes.STRING, allowNull: false, validate: { notEmpty: true } },
  albumName: { type: DataTypes.STRING, allowNull: false, validate: { notEmpty: true } },
  genre: { type: DataTypes.STRING, allowNull: false, validate: { notEmpty: true } },
  duration: { type: DataTypes.INTEGER, allowNull: true, validate: { isInt: true, min: 1 } },
  releaseYear: { type: DataTypes.INTEGER, allowNull: true, validate: { isInt: true, min: 1, max: 9999 } },
}, { tableName: 'tracks', timestamps: false });

async function setupDatabase() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    console.log('Music library database and tracks table created successfully.');
  } finally {
    await sequelize.close();
  }
}

if (require.main === module) {
  setupDatabase().catch((error) => {
    console.error('Database setup failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { sequelize, Track, setupDatabase };
