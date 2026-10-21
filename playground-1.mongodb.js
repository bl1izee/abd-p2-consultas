// Select the database to use.
use('envivo');

// Consultas 1,3,6,8

/*
CONSULTA 1
Colección artista. Por cada género, devolver:
• genero — el nombre del género
• n — número de artistas de ese género
• artistas — lista de nombres, ordenada alfabéticamente
Ordenado por n descendente y, a igualdad, por genero ascendente.
*/

/*
db.artista.aggregate([
    {$project: { 
      nombre:1, 
      generos:1 
    }}, // Seleccionamos los campos que necesitamos
    {$sort: { nombre: 1 }}, // Ordenamos por nombre en orden ASC
    {$unwind: "$generos"}, // Descomponemos el array de generos de cada colección
    {$group: 
      { // Agrupamos por generos y mostramos un acumlador del numero de artistas por cada genero y un array con todos los artistas que tiene el genero
        _id: "$generos",
        n: { $sum: 1 },
        artistas: { $push: "$nombre" } // Creamos una lista "artistas" donde vamos agregando los nombres de los artistas
      }
    },
    {$sort: {n: -1, _id: 1}}, // Ordenamos por el numero de artistas en orden DESC y, en caso de igualdad, después por genero en orden ASC
    {$project: {
      _id: 0,
      genero: "$_id",
      n: 1,
      artistas: 1
    }}
  ])
*/

//------------------------------------------------------------------------------------------------------

/*
CONSULTA 3
Colección evento. El ingreso de un evento es la suma, por zona, de precio × vendidas. Por
cada mes, devolver:
• mes — en formato AAAA-MM
• ingresos — redondeados a dos decimales
• eventos — número de eventos de ese mes
Ordenado por mes ascendente.
*/

/*
db.evento.aggregate([
    {$project: {
        mes: {$dateToString: {format: "%Y-%m", date: "$fecha"}}, 
        precios_por_zona:1
    }},
    {$sort: { fecha: 1 }},
    {$unwind: "$precios_por_zona"},
    {$group: 
      {
        _id: "$mes",
        ingresos: {$sum: {$multiply: ["$precios_por_zona.precio", "$precios_por_zona.vendidas"]}},
        eventos: {$sum: 1}
      }
    },
    {$project: {
      _id: 0,
      mes: "$_id",
      ingresos: {$round: ["$ingresos", 2]},
      eventos: 1,
    }},
    {$sort: {mes: 1}}
])
*/

//------------------------------------------------------------------------------------------------------

/*Cartel completo de los eventos con varios artistas
Colección evento. Solo los eventos con más de un artista. Por cada uno:
• titulo, recinto
• cartel — lista con {nombre, pais, generos} de cada artista participante, ordenada por
nombre
Ordenado por titulo ascendente.
*/

/*
db.evento.aggregate([
    {$set: {numeroArtistas: {$size: "$artistas"}}}, // Creamos un nuevo atributo que tiene el número de artitas
    {$match: {numeroArtistas: {$gt: 1}}},
    {$project: {
      titulo:1, 
      artistas:1, 
      recinto:1
    }},
    {$lookup: {
      from: "artista",
      localField: "artistas",
      foreignField: "nombre",
      as: "datos_artista"
    }},
    // Primero filtramos los subcampos que queremos conservar de datos_artista
    {$project: {
      _id: 1,
      titulo: 1,
      "datos_artista.nombre": 1,
      "datos_artista.pais": 1,
      "datos_artista.generos": 1
    }},
    {$unwind: {path: "$datos_artista"}}, // Desagrupamos el array
    {$sort: {"datos_artista.nombre": 1}}, // Ordenamos por el nombre
    {$group: { // Volvemos a agurpar los datos pero con los artistas ordenados
      _id: "$titulo",
      cartel: {$push: {
        nombre: "$datos_artista.nombre",
        pais: "$datos_artista.pais",
        genero: "$datos_artista.generos"
      }}
    }},
    // Después renombramos datos_artista a cartel
    {$project: {
      _id: 0,
      titulo: "$_id",
      cartel: 1
    }},
    {$sort: {titulo: 1}}
])
*/

//------------------------------------------------------------------------------------------------------

/* Informe materializado por recinto
Colección evento. Escribir en la colección informe_recintos un documento por recinto, con:

• _id — el nombre del recinto
• ingresos — igual que en C3, redondeados a dos decimales
• eventos — número de eventos
• aforo

Requisito: una segunda ejecución de la consulta debe actualizar la colección, no
reemplazarla, de modo que se conserven los campos que se le hayan añadido por fuera.
Es el criterio que distingue las dos etapas de escritura del pipeline, y se comprueba así:

// primera ejecucion, y se marca un documento a mano
db.informe_recintos.updateOne({_id: "La Riviera"}, {$set: {revisado: true}})
// segunda ejecucion
db.informe_recintos.countDocuments({revisado: true}) // debe seguir siendo 1

Declarar los pipelines como datos y no como texto elimina de raíz los problemas
de comillas y de escapado, y permite ejecutarlos igual desde el notebook, desde las
pruebas y desde la corrección.
*/

/*
db.evento.aggregate([
  {
    $project: {
    titulo:1,
    recinto:1,
    mes: {$dateToString: {format: "%Y-%m", date: "$fecha"}}, 
    "precios_por_zona":1
    }
  },
  {$unwind: {path: "$precios_por_zona"}},
  {
    $group: {
    _id: "$recinto",
    ingresos: {
      $sum: {
        $multiply: ["$precios_por_zona.precio", "$precios_por_zona.vendidas"]
      }
    },
    eventos: {$sum: 1}
  }},
  {$lookup: {
    from: "recinto",
    localField: "_id",
    foreignField: "nombre",
    as: "datos_recinto"
  }},
  {$project: {
    _id:1,
    ingresos: {
      $round: ["$ingresos", 2]
    },
    eventos:1,
    "datos_recinto.aforo":1
  }},
  {$project: {
    _id:1,
    ingresos: {$round: ["$ingresos", 2]},
    eventos:1,
    aforo:"$datos_recinto"
  }},
  {$merge: {
      into: "informe_recintos",
      on: "_id",
      whenMatched: "merge",
      whenNotMatched: "insert"
  }}
])
*/

//db.informe_recintos.updateOne({_id: "La Riviera"}, {$set: {revisado: true}})
//db.informe_recintos.countDocuments({revisado: true})