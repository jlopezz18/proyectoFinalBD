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

//config conexion mongodb
const mongoUrl = 'mongodb://localhost:20170';
const MongoClient = new MongoClient(mongoUrl, {
    connectTimeoutMS: 3000,
    sercerSelectionTimeoutMS: 3000
});

let mongoDb;

//config interfaz de la consola
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

//funcion menu

function showMenu(){
    console.log('SISTEMA DE GESTIÓN BIBLIOTECARIA');
    console.log('====================================================');
    console.log('1. Listar todos los libros');
    console.log('2. Salir');
    console.log('----------------------------------------------------');

    rl.question(`Seleccione una opcion: `, async(Option)=>{
        switch (option.trim()) {
            case '1':
                console.log('\n[INFO] Esta opción se activará en el siguiente paso cuando definamos los modelos.');
                //volvemos a invocar el menu
                showMenu();
                break;

            case '2':
                console.log('\nCerrando la aplicación...');
                //cerramos la interfaz readline
                rl.close();
                break;

            default:
                console.log('\nOpcion no valida, introduzca 1 o 2');
                showMenu();
                break;
        }
    });
}

//gestion de cierre seguro de conexiones
rl.on('close', async()=>{
    try{
        await sequelize.close();
        await MongoClient.close();
        console.log('conexion a postgresdb y mongodb cerradas.');
    } catch(err){
        console.error('error al cerrar la conexion', err.message);
    } finally{
        console.log('aplicaciones finalizadas con exito.');
        process.exit(0)
    }
});

//bootstrapper
async function iniciarSistema(){
    try{
        console.log('iniciando sistema y conectando con base de datos');

        await sequelize.authenticate();  
        console.log('conectado exitosamente a postgre');

        await mongoClient.connect();
        mongoDb = mongoClient.db('biblioteca');

        showMenu();
    } catch(error){
        console.error('error critico durante el inicio de sistema', error.message);
        process.exit(1);
    }
}

iniciarSistema();