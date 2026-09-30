// importacion de modulos
const { Sequelize, DataTypes} = require('sequelize');
const {MongoClient} = require('mongodb');
const readline = require ('readline');

//config conexion postgres
const sequelize = new Sequelize('biblioteca', 'postgres', 'admin123', {
    host: 'localhost',
    dialect: 'postgres',
    port: 5432,
    logging: false
});