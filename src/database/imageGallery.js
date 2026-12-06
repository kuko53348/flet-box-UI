// database/imageGallery.js
// Biblioteca de imágenes de internet para usar en los lienzos: fotos reales
// con URL directa y estable (Unsplash / randomuser / sprites oficiales),
// elegidas como ideas para demos y componentes: heroes, productos, comida,
// retratos, naturaleza, tecnología, interiores, abstracto y Pokémon.
// Cada URL se verificó respondiendo 200 al incorporarla.

export const IMAGE_CATEGORIES = [
    { id: 'all', label: 'Todo' },
    { id: 'hero', label: 'Heroes y fondos' },
    { id: 'producto', label: 'Productos' },
    { id: 'comida', label: 'Comida' },
    { id: 'personas', label: 'Personas' },
    { id: 'naturaleza', label: 'Naturaleza y viajes' },
    { id: 'tecnologia', label: 'Tecnología' },
    { id: 'negocios', label: 'Negocios' },
    { id: 'games', label: 'Gaming' },
    { id: 'interiores', label: 'Interiores' },
    { id: 'abstracto', label: 'Abstracto y gaming' },
    { id: 'pokemon', label: 'Pokémon · Demo' }
];

const unsplash = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

export const IMAGE_LIBRARY = [
    // Heroes y fondos: titulares de landing, fondos de pantalla completa.
    { url: unsplash('photo-1464822759023-fed622ff2c3b'), title: 'Valle al amanecer', category: 'hero', tags: 'valle montaña amanecer fondo hero' },
    { url: unsplash('photo-1506905925346-21bda4d32df4'), title: 'Montaña nevada', category: 'hero', tags: 'montaña nieve pico fondo' },
    { url: unsplash('photo-1477959858617-67f85cf4f1df'), title: 'Skyline urbano', category: 'hero', tags: 'ciudad skyline edificios fondo' },
    { url: unsplash('photo-1449824913935-59a10b8d2000'), title: 'Calle de la ciudad', category: 'hero', tags: 'ciudad calle tráfico urbano' },

    // Productos: fichas de e-commerce y showcases.
    { url: unsplash('photo-1505740420928-5e560c06d30e'), title: 'Auriculares', category: 'producto', tags: 'auriculares audio producto tienda' },
    { url: unsplash('photo-1523275335684-37898b6baf30'), title: 'Reloj de pulsera', category: 'producto', tags: 'reloj producto minimal' },
    { url: unsplash('photo-1542291026-7eec264c27ff'), title: 'Zapatillas rojas', category: 'producto', tags: 'zapatillas deporte calzado' },
    { url: unsplash('photo-1526170375885-4d8ecf77b99f'), title: 'Cámara fotográfica', category: 'producto', tags: 'cámara foto producto' },

    // Comida: cafeterías, restaurantes, recetas.
    { url: unsplash('photo-1495474472287-4d71bcdd2085'), title: 'Café con arte latte', category: 'comida', tags: 'café latte cafetería' },
    { url: unsplash('photo-1554118811-1e0d58224f24'), title: 'Interior de cafetería', category: 'comida', tags: 'cafetería restaurante interior' },
    { url: unsplash('photo-1504674900247-0877df9cc836'), title: 'Plato gourmet', category: 'comida', tags: 'plato comida gourmet' },
    { url: unsplash('photo-1568901346375-23c9450c58cd'), title: 'Hamburguesa', category: 'comida', tags: 'hamburguesa comida rápida' },
    { url: unsplash('photo-1512621776951-a57141f2eefd'), title: 'Ensalada fresca', category: 'comida', tags: 'ensalada saludable comida' },

    // Personas: retratos para perfiles, testimonios y contactos.
    { url: 'https://randomuser.me/api/portraits/women/44.jpg', title: 'Retrato · mujer', category: 'personas', tags: 'retrato mujer avatar perfil' },
    { url: 'https://randomuser.me/api/portraits/women/68.jpg', title: 'Retrato · mujer', category: 'personas', tags: 'retrato mujer avatar perfil' },
    { url: 'https://randomuser.me/api/portraits/women/65.jpg', title: 'Retrato · mujer', category: 'personas', tags: 'retrato mujer avatar perfil' },
    { url: 'https://randomuser.me/api/portraits/women/17.jpg', title: 'Retrato · mujer', category: 'personas', tags: 'retrato mujer avatar perfil' },
    { url: 'https://randomuser.me/api/portraits/men/32.jpg', title: 'Retrato · hombre', category: 'personas', tags: 'retrato hombre avatar perfil' },
    { url: 'https://randomuser.me/api/portraits/men/75.jpg', title: 'Retrato · hombre', category: 'personas', tags: 'retrato hombre avatar perfil' },

    // Naturaleza y viajes: escapadas, reservas, artículos.
    { url: unsplash('photo-1441974231531-c6227db76b6e'), title: 'Bosque con niebla', category: 'naturaleza', tags: 'bosque niebla naturaleza' },
    { url: unsplash('photo-1470770841072-f978cf4d019e'), title: 'Cabaña junto al lago', category: 'naturaleza', tags: 'cabaña lago viaje escapada' },
    { url: unsplash('photo-1518780664697-55e3ad937233'), title: 'Casa en el bosque', category: 'naturaleza', tags: 'casa bosque lago viaje' },

    // Tecnología: setups, apps, showcases.
    { url: unsplash('photo-1499951360447-b19be8fe80f5'), title: 'Escritorio de trabajo', category: 'tecnologia', tags: 'escritorio laptop trabajo setup' },
    { url: unsplash('photo-1511707171634-5f897ff02aa9'), title: 'Smartphone', category: 'tecnologia', tags: 'smartphone móvil teléfono' },

    // Interiores: inmobiliarias, reservas, catálogos.
    { url: unsplash('photo-1484154218962-a197022b5858'), title: 'Apartamento luminoso', category: 'interiores', tags: 'apartamento interior salón' },
    { url: unsplash('photo-1493809842364-78817add7ffb'), title: 'Salón acogedor', category: 'interiores', tags: 'salón interior casa' },
    { url: unsplash('photo-1505693416388-ac5ce068fe85'), title: 'Dormitorio', category: 'interiores', tags: 'dormitorio cama hotel' },

    // Abstracto y gaming: fondos creativos y de ocio.
    { url: unsplash('photo-1541701494587-cb58502866ab'), title: 'Pintura abstracta', category: 'abstracto', tags: 'abstracto pintura color fondo' },
    { url: unsplash('photo-1550745165-9bc0b252726f'), title: 'Neón retro gaming', category: 'abstracto', tags: 'retro gaming neón arcade' },

    // Pokémon: artwork oficial (sprites de PokeAPI) para demos temáticas.
    { url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png', title: 'Pikachu', category: 'pokemon', tags: 'pokemon pikachu demo artwork' },
    { url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/1.png', title: 'Bulbasaur', category: 'pokemon', tags: 'pokemon bulbasaur demo artwork' },
    { url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/4.png', title: 'Charmander', category: 'pokemon', tags: 'pokemon charmander demo artwork' },
    { url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/7.png', title: 'Squirtle', category: 'pokemon', tags: 'pokemon squirtle demo artwork' },
    { url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/39.png', title: 'Jigglypuff', category: 'pokemon', tags: 'pokemon jigglypuff demo artwork' },

    // Gaming: fotografía real de setups, mandos y arenas para demos de juegos.
    { url: unsplash('photo-1542751371-adc38448a05e'), title: 'Arena esports', category: 'games', tags: 'esports torneo arena gaming' },
    { url: unsplash('photo-1511512578047-dfb367046420'), title: 'Sala arcade neón', category: 'games', tags: 'arcade neón retro gaming sala' },
    { url: unsplash('photo-1538481199705-c710c4e965fc'), title: 'Mando en la oscuridad', category: 'games', tags: 'mando controller oscuro gaming' },
    { url: unsplash('photo-1606813907291-d86efa9b94db'), title: 'Mando de nueva generación', category: 'games', tags: 'mando playstation controller producto' },
    { url: unsplash('photo-1593305841991-05c297ba4575'), title: 'Realidad virtual', category: 'games', tags: 'vr realidad virtual headset gaming' },
    { url: unsplash('photo-1560253023-3ec5d502959f'), title: 'PC gaming RGB', category: 'games', tags: 'pc gaming rgb setup torre' },
    { url: unsplash('photo-1551103782-8ab07afd45c1'), title: 'Teclado mecánico RGB', category: 'games', tags: 'teclado mecánico rgb gaming' },
    { url: unsplash('photo-1614294148960-9aa740632a87'), title: 'Setup de jugador', category: 'games', tags: 'setup jugador streamer gaming' },

    // Abstracto: refuerzo para fondos creativos.
    { url: unsplash('photo-1550684376-efcbd6e3f031'), title: 'Olas abstractas oscuras', category: 'abstracto', tags: 'abstracto oscuro ondas fondo' },
    { url: unsplash('photo-1618005182384-a83a8bd57fbe'), title: 'Render 3D abstracto', category: 'abstracto', tags: 'abstracto 3d render fondo' },

    // Tecnología: setups, código y pantallas de producto.
    { url: unsplash('photo-1531297484001-80022131f5a1'), title: 'Escritorio oscuro', category: 'tecnologia', tags: 'escritorio laptop oscuro setup' },
    { url: unsplash('photo-1551650975-87deedd944c3'), title: 'Pantallas de app', category: 'tecnologia', tags: 'app móvil pantallas diseño' },
    { url: unsplash('photo-1677442136019-21780ecad995'), title: 'Inteligencia artificial', category: 'tecnologia', tags: 'ia ai robot futuro' },
    { url: unsplash('photo-1522542550221-31fd19575a2d'), title: 'Diseño de producto', category: 'tecnologia', tags: 'diseño ux wireframe escritorio' },
    { url: unsplash('photo-1551288049-bebda4e38f71'), title: 'Panel de analíticas', category: 'tecnologia', tags: 'dashboard analíticas métricas gráficos' },

    // Negocios: reuniones, equipos y retratos ejecutivos.
    { url: unsplash('photo-1486312338219-ce68d2c6f44d'), title: 'Reunión con portátil', category: 'negocios', tags: 'reunión negocio laptop gráficos' },
    { url: unsplash('photo-1507679799987-c73779587ccf'), title: 'Ejecutivo', category: 'negocios', tags: 'ejecutivo traje negocio retrato' },
    { url: unsplash('photo-1522071820081-009f0129c71c'), title: 'Equipo trabajando', category: 'negocios', tags: 'equipo oficina colaboración' },

    // Personas: más retratos para avatares y deporte en acción.
    { url: 'https://randomuser.me/api/portraits/women/26.jpg', title: 'Retrato · mujer', category: 'personas', tags: 'retrato mujer avatar perfil' },
    { url: 'https://randomuser.me/api/portraits/women/33.jpg', title: 'Retrato · mujer', category: 'personas', tags: 'retrato mujer avatar perfil' },
    { url: 'https://randomuser.me/api/portraits/men/45.jpg', title: 'Retrato · hombre', category: 'personas', tags: 'retrato hombre avatar perfil' },
    { url: 'https://randomuser.me/api/portraits/men/52.jpg', title: 'Retrato · hombre', category: 'personas', tags: 'retrato hombre avatar perfil' },
    { url: unsplash('photo-1571019613454-1cb2f99b2d8b'), title: 'Entrenamiento en casa', category: 'personas', tags: 'fitness entrenamiento deporte mujer' },
    { url: unsplash('photo-1461896836934-ffe607ba8211'), title: 'Carrera popular', category: 'personas', tags: 'carrera running deporte multitud' },

    // Naturaleza: océano, ruta y mascotas con personalidad.
    { url: unsplash('photo-1439405326854-014607f694d7'), title: 'Ola del océano', category: 'naturaleza', tags: 'océano ola playa mar' },
    { url: unsplash('photo-1505118380757-91f5f5632de0'), title: 'Luz bajo el agua', category: 'naturaleza', tags: 'agua submarino luz azul' },
    { url: unsplash('photo-1469854523086-cc02fe5d8800'), title: 'Ruta en furgoneta', category: 'naturaleza', tags: 'ruta viaje carretera furgoneta' },
    { url: unsplash('photo-1543466835-00a7907e9de1'), title: 'Perro sonriendo', category: 'naturaleza', tags: 'perro mascota sonrisa' },
    { url: unsplash('photo-1514888286974-6c03e2ca1dba'), title: 'Gato curioso', category: 'naturaleza', tags: 'gato mascota primer plano' },

    // Pokémon: clásicos del artwork oficial para demos temáticas.
    { url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/150.png', title: 'Mewtwo', category: 'pokemon', tags: 'pokemon mewtwo demo artwork' },
    { url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/94.png', title: 'Gengar', category: 'pokemon', tags: 'pokemon gengar demo artwork' },
    { url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/133.png', title: 'Eevee', category: 'pokemon', tags: 'pokemon eevee demo artwork' }
];
