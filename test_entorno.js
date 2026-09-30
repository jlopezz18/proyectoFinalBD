// =============================================================================
// ARCHIVO: test_entorno.js
// DESCRIPCIÓN: Verificación simultánea de PostgreSQL y MongoDB (Docker)
// =============================================================================

const { Sequelize } = require('sequelize');
const { MongoClient } = require('mongodb');

// 1. Configuración de clientes
const sequelize = new Sequelize('biblioteca', 'postgres', 'admin123', {
    host: 'localhost',
    dialect: 'postgres',
    port: 5432,
    logging: false
});

const mongoUrl = 'mongodb://localhost:27017';
const mongoClient = new MongoClient(mongoUrl, {
    connectTimeoutMS: 3000,
    serverSelectionTimeoutMS: 3000
});

async function verificarEntorno() {
    console.log('--- AUDITORÍA DE ENTORNO DE DESARROLLO ---\n');

    // Comprobación de PostgreSQL
    try {
        await sequelize.authenticate();
        console.log('✔ [POSTGRESQL]: Conexión exitosa en el puerto 5432.');
    } catch (error) {
        console.error('✘ [POSTGRESQL]: Error de conexión ->', error.message);
    }

    // Comprobación de MongoDB
    try {
        await mongoClient.connect();
        const db = mongoClient.db('biblioteca');
        await db.command({ ping: 1 });
        console.log('✔ [MONGODB DOCKER]: Conexión exitosa en el puerto 27017.');
    } catch (error) {
        console.error('✘ [MONGODB DOCKER]: Error de conexión ->', error.message);
    }

    // Cierre de conexiones
    await sequelize.close();
    await mongoClient.close();
    console.log('\nAuditoría finalizada.');
}

verificarEntorno();