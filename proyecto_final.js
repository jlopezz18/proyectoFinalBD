// importacion de modulos
const {Sequelize, DataTypes} = require('sequelize');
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
const mongoUrl = 'mongodb://localhost:27017';
const mongoClient = new MongoClient(mongoUrl, {
    connectTimeoutMS: 3000,
    serverSelectionTimeoutMS: 3000
});

let mongoDb;

//definicion de modelos

const Autor = sequelize.define('Autor', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nombre: { type: DataTypes.STRING(100), allowNull: false },
    apellido: { type: DataTypes.STRING(100) },
    nacionalidad: { type: DataTypes.STRING(50) }
}, { tableName: 'autores', timestamps: false });

const Categoria = sequelize.define('Categoria', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nombre: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    descripcion: { type: DataTypes.TEXT }
}, { tableName: 'categorias', timestamps: false });

const Libro = sequelize.define('Libro', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    titulo: { type: DataTypes.STRING(150), allowNull: false },
    isbn: { type: DataTypes.STRING(20), unique: true },
    fecha_publicacion: { type: DataTypes.DATEONLY }
}, { tableName: 'libros', timestamps: false });

const LibroCategoria = sequelize.define('LibroCategoria', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true }
}, { tableName: 'libros_categorias', timestamps: false });

const LibroAutor = sequelize.define('LibroAutor', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true }
}, { tableName: 'libros_autores', timestamps: false });

const Usuario = sequelize.define('Usuario', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nombre: { type: DataTypes.STRING(100), allowNull: false },
    apellido: { type: DataTypes.STRING(100) },
    email: { type: DataTypes.STRING(100), unique: true, allowNull: false }
}, { tableName: 'usuarios', timestamps: false });

const Prestamo = sequelize.define('Prestamo', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    fecha_prestamo: { type: DataTypes.DATEONLY, allowNull: false, defaultValue: DataTypes.NOW },
    fecha_devolucion: { type: DataTypes.DATEONLY }
}, { tableName: 'prestamos', timestamps: false });


Libro.belongsToMany(Autor, {
    through: LibroAutor,
    foreignKey: 'libro_id',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});
Autor.belongsToMany(Libro, {
    through: LibroAutor,
    foreignKey: 'autor_id',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});

Libro.belongsToMany(Categoria, {
    through: LibroCategoria,
    foreignKey: 'libro_id',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});
Categoria.belongsToMany(Libro, {
    through: LibroCategoria,
    foreignKey: 'categoria_id',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});

Usuario.hasMany(Prestamo, { foreignKey: 'usuario_id', onDelete: 'RESTRICT' });
Prestamo.belongsTo(Usuario, { foreignKey: 'usuario_id' });
Libro.hasMany(Prestamo, { foreignKey: 'libro_id', onDelete: 'RESTRICT' });
Prestamo.belongsTo(Libro, { foreignKey: 'libro_id' });

//colecciones de mongodb
let coleccionResenas;
let coleccionEventos;
let coleccionUsuariosMongo;

//config interfaz de la consola
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

//integracion de datos postgre + mongo

async function getLibrosConDetalles(){
    try{
        const librosSQL = await Libro.findAll({
            include: [
                {
                    model: Autor,
                    attributes: ['id','nombre', 'apellido', 'nacionalidad'],
                    through: {attributes: []}
                },
                {
                    model: Categoria,
                    attributes: ['id', 'nombre'],
                    through: {attributes: []}
                }
            ]
        });
        if (!librosSQL || librosSQL.length === 0){
            return [];
        }
        const librosIds = librosSQL.map(libro => libro.id);

        const resenasMongo = await coleccionResenas.find ({
            libro_id: {$in: librosIds}
        }).toArray();

        const librosConDetalles = librosSQL.map(libro => {
            const libroPlano = libro.toJSON();

            libroPlano.resenas = resenasMongo.filter(r => r.libro_id === libro.id);

            return libroPlano;
        });
        return librosConDetalles;
    } catch(error){
        console.error(`error al integrar datos de postgresql y mongodb: ${error.message}`);
        return[];
    }
} 
//funcion menu

function showMenu(){
    console.log('SISTEMA DE GESTIÓN BIBLIOTECARIA');
    console.log('====================================================');
    console.log('1. Listar todos los libros');
    console.log('2. Salir');
    console.log('----------------------------------------------------');

    rl.question('Seleccione una opcion: ', async(option)=>{
        switch (option.trim()) {
            case '1':
                console.log('\nConsultando catalogo integrado');
                const librosConDetalles = await getLibrosConDetalles();

                if(librosConDetalles.length === 0){
                    console.log('\n[AVISO]: no se encontraron libros registrados en la BD');
                }else{
                    console.log('\n Resultado integrado');
                    console.log(JSON.stringify(librosConDetalles, null, 2));
                }
                
                showMenu();
                break;

            case '2':
                console.log('\nCerrando la aplicación...');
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
        await mongoClient.close();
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

        coleccionResenas = mongoDb.collection('reseñas');
        coleccionEventos = mongoDb.collection('eventos');
        coleccionUsuariosMongo = mongoDb.collection('usuarios');
        console.log('conectado con mongodb');
        
        showMenu();
    } catch(error){
        console.error('error critico durante el inicio de sistema', error.message);
        process.exit(1);
    }
}

iniciarSistema();