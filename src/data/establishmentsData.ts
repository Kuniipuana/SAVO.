import { ExpenseCategory } from './budgetData';

export type EstablishmentType = 'chain' | 'branch' | 'independent' | 'online';

export type EstablishmentCategory =
  | 'Supermercados'
  | 'Tiendas de barrio y minimercados'
  | 'Restaurantes y cafeterías'
  | 'Farmacias'
  | 'Centros comerciales'
  | 'Transporte y movilidad'
  | 'Tecnología y electrónica'
  | 'Moda y ropa'
  | 'Entretenimiento'
  | 'Hogar y construcción'
  | 'Servicios públicos y telecomunicaciones'
  | 'Comercio electrónico';

export interface CommercialEstablishment {
  id: string;
  name: string;
  category: EstablishmentCategory;
  suggestedExpenseCategory: ExpenseCategory;
  country: string;
  city?: string;
  address?: string;
  logoUrl?: string;
  type: EstablishmentType;
  isColombian: boolean;
  isCustom?: boolean;
  tags?: string[];
}

export const ESTABLISHMENT_CATEGORIES: EstablishmentCategory[] = [
  'Supermercados',
  'Tiendas de barrio y minimercados',
  'Restaurantes y cafeterías',
  'Farmacias',
  'Centros comerciales',
  'Transporte y movilidad',
  'Tecnología y electrónica',
  'Moda y ropa',
  'Entretenimiento',
  'Hogar y construcción',
  'Servicios públicos y telecomunicaciones',
  'Comercio electrónico',
];

export const ESTABLISHMENT_CAT_TO_EXPENSE: Record<EstablishmentCategory, ExpenseCategory> = {
  'Supermercados': ExpenseCategory.Alimentacion,
  'Tiendas de barrio y minimercados': ExpenseCategory.Alimentacion,
  'Restaurantes y cafeterías': ExpenseCategory.Alimentacion,
  'Farmacias': ExpenseCategory.Salud,
  'Centros comerciales': ExpenseCategory.RopaCompras,
  'Transporte y movilidad': ExpenseCategory.Transporte,
  'Tecnología y electrónica': ExpenseCategory.RopaCompras,
  'Moda y ropa': ExpenseCategory.RopaCompras,
  'Entretenimiento': ExpenseCategory.Entretenimiento,
  'Hogar y construcción': ExpenseCategory.Vivienda,
  'Servicios públicos y telecomunicaciones': ExpenseCategory.ServiciosPublicos,
  'Comercio electrónico': ExpenseCategory.Otros,
};

export const INITIAL_ESTABLISHMENTS: CommercialEstablishment[] = [
  // --- COLOMBIA: Supermercados y Descuento ---
  {
    id: 'co-d1',
    name: 'Tiendas D1',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['d1', 'descuento', 'mercado', 'viveres', 'canasta'],
  },
  {
    id: 'co-ara',
    name: 'Tiendas Ara',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['ara', 'jeronimo martins', 'descuento', 'mercado'],
  },
  {
    id: 'co-exito',
    name: 'Éxito',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['exito', 'hipermercado', 'mercado', 'electrodomesticos', 'ropa'],
  },
  {
    id: 'co-carulla',
    name: 'Carulla',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['carulla', 'premium', 'panaderia', 'vinos', 'mercado fresco'],
  },
  {
    id: 'co-olimpica',
    name: 'Olímpica',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional (Costa y Central)',
    type: 'chain',
    isColombian: true,
    tags: ['olimpica', 'supertienda', 'drogueria olimpica'],
  },
  {
    id: 'co-jumbo',
    name: 'Jumbo',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['jumbo', 'cencosud', 'hipermercado'],
  },
  {
    id: 'co-metro',
    name: 'Metro Supermercados',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['metro', 'cencosud', 'ahorro'],
  },
  {
    id: 'co-alkosto',
    name: 'Alkosto',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['alkosto', 'hiperahorro', 'tecnologia', 'mercado mayorista'],
  },
  {
    id: 'co-makro',
    name: 'Makro',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['makro', 'por mayor', 'viveres'],
  },
  {
    id: 'co-euro',
    name: 'Euro Supermercados',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Medellín / Eje Cafetero',
    type: 'chain',
    isColombian: true,
    tags: ['euro', 'medellin', 'antioquia', 'mercado'],
  },
  {
    id: 'co-surtimax',
    name: 'Surtimax',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['surtimax', 'exito', 'descuento'],
  },

  // --- COLOMBIA: Tiendas de barrio y Minimercados ---
  {
    id: 'co-oxxo',
    name: 'OXXO',
    category: 'Tiendas de barrio y minimercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['oxxo', 'conveniencia', 'bebidas', 'snacks', '24 horas'],
  },
  {
    id: 'co-isimo',
    name: 'Ísimo',
    category: 'Tiendas de barrio y minimercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['isimo', 'gilinski', 'descuento', 'barrio'],
  },
  {
    id: 'co-tienda-barrio',
    name: 'Tienda de barrio / Minimercado local',
    category: 'Tiendas de barrio y minimercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Todas las ciudades',
    type: 'independent',
    isColombian: true,
    tags: ['tienda', 'panaderia', 'abarrotes', 'leche', 'vecino', 'barrio'],
  },

  // --- COLOMBIA: Farmacias y Salud ---
  {
    id: 'co-farmatodo',
    name: 'Farmatodo',
    category: 'Farmacias',
    suggestedExpenseCategory: ExpenseCategory.Salud,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['farmatodo', 'drogueria', 'medicamentos', 'cuidado personal', 'belleza'],
  },
  {
    id: 'co-cruz-verde',
    name: 'Droguerías Cruz Verde',
    category: 'Farmacias',
    suggestedExpenseCategory: ExpenseCategory.Salud,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['cruz verde', 'farmacia', 'medicinas', 'eps'],
  },
  {
    id: 'co-la-rebaja',
    name: 'Drogas La Rebaja',
    category: 'Farmacias',
    suggestedExpenseCategory: ExpenseCategory.Salud,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['la rebaja', 'copservir', 'medicamentos', 'farmacia'],
  },
  {
    id: 'co-pasteur',
    name: 'Droguerías Pasteur',
    category: 'Farmacias',
    suggestedExpenseCategory: ExpenseCategory.Salud,
    country: 'Colombia',
    city: 'Medellín y Antioquia',
    type: 'chain',
    isColombian: true,
    tags: ['pasteur', 'medellin', 'drogueria'],
  },
  {
    id: 'co-la-economia',
    name: 'Drogas La Economía',
    category: 'Farmacias',
    suggestedExpenseCategory: ExpenseCategory.Salud,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['la economia', 'farmacia', 'medicamentos'],
  },
  {
    id: 'co-cafam-drogueria',
    name: 'Droguerías Cafam',
    category: 'Farmacias',
    suggestedExpenseCategory: ExpenseCategory.Salud,
    country: 'Colombia',
    city: 'Bogotá y Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['cafam', 'drogueria', 'medicinas'],
  },

  // --- COLOMBIA: Restaurantes y Cafeterías ---
  {
    id: 'co-frisby',
    name: 'Frisby',
    category: 'Restaurantes y cafeterías',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['frisby', 'pollo apanado', 'almuerzo', 'comida rapida'],
  },
  {
    id: 'co-crepes',
    name: 'Crepes & Waffles',
    category: 'Restaurantes y cafeterías',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['crepes and waffles', 'helados', 'restaurante', 'ensaladas'],
  },
  {
    id: 'co-el-corral',
    name: 'El Corral',
    category: 'Restaurantes y cafeterías',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['el corral', 'hamburguesas', 'vaquero', 'malteadas'],
  },
  {
    id: 'co-juan-valdez',
    name: 'Juan Valdez Café',
    category: 'Restaurantes y cafeterías',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional e Internacional',
    type: 'chain',
    isColombian: true,
    tags: ['juan valdez', 'cafe', 'nevados', 'pasteleria', 'desayuno'],
  },
  {
    id: 'co-tostao',
    name: "Tostao' Café & Pan",
    category: 'Restaurantes y cafeterías',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['tostao', 'panaderia', 'cafe', 'desayuno'],
  },
  {
    id: 'co-kokoriko',
    name: 'Kokoriko',
    category: 'Restaurantes y cafeterías',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['kokoriko', 'pollo asado', 'almuerzo'],
  },
  {
    id: 'co-qbano',
    name: 'Sandwich Qbano',
    category: 'Restaurantes y cafeterías',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['qbano', 'sandwich', 'cali', 'comida rapida'],
  },
  {
    id: 'co-andres',
    name: 'Andrés Carne de Res',
    category: 'Restaurantes y cafeterías',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Chía / Bogotá / Medellín',
    type: 'chain',
    isColombian: true,
    tags: ['andres carne de res', 'andres d.c.', 'parrilla', 'rumba'],
  },
  {
    id: 'co-sierra-nevada',
    name: 'Sierra Nevada Hamburguesas',
    category: 'Restaurantes y cafeterías',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Bogotá',
    type: 'chain',
    isColombian: true,
    tags: ['sierra nevada', 'hamburguesas', 'malteadas'],
  },

  // --- COLOMBIA: Hogar, Construcción y Tecnología ---
  {
    id: 'co-homecenter',
    name: 'Homecenter / Constructor',
    category: 'Hogar y construcción',
    suggestedExpenseCategory: ExpenseCategory.Vivienda,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['homecenter', 'sodimac', 'herramientas', 'muebles', 'pintura', 'construccion'],
  },
  {
    id: 'co-ktronix',
    name: 'Ktronix',
    category: 'Tecnología y electrónica',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['ktronix', 'tecnologia', 'computadores', 'celulares', 'televisores'],
  },
  {
    id: 'co-falabella',
    name: 'Falabella',
    category: 'Moda y ropa',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['falabella', 'tienda por departamentos', 'ropa', 'hogar', 'calzado'],
  },
  {
    id: 'co-panamericana',
    name: 'Panamericana Librería y Papelería',
    category: 'Tecnología y electrónica',
    suggestedExpenseCategory: ExpenseCategory.Educacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['panamericana', 'libros', 'papeleria', 'tecnologia', 'oficina'],
  },
  {
    id: 'co-tugo',
    name: 'Tugó Muebles y Decoración',
    category: 'Hogar y construcción',
    suggestedExpenseCategory: ExpenseCategory.Vivienda,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['tugo', 'muebles', 'decoracion', 'sala', 'comedor'],
  },
  {
    id: 'co-corona',
    name: 'Tiendas Corona',
    category: 'Hogar y construcción',
    suggestedExpenseCategory: ExpenseCategory.Vivienda,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['corona', 'banos', 'ceramica', 'pisos', 'griferia'],
  },

  // --- COLOMBIA: Moda y Ropa ---
  {
    id: 'co-arturo-calle',
    name: 'Arturo Calle',
    category: 'Moda y ropa',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['arturo calle', 'moda masculina', 'trajes', 'camisas', 'calzado'],
  },
  {
    id: 'co-studio-f',
    name: 'Studio F',
    category: 'Moda y ropa',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['studio f', 'moda femenina', 'vestidos', 'jeans'],
  },
  {
    id: 'co-velez',
    name: 'Cueros Vélez',
    category: 'Moda y ropa',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['velez', 'cuero', 'calzado', 'chaquetas', 'bolsos', 'billeteras'],
  },
  {
    id: 'co-totto',
    name: 'Totto',
    category: 'Moda y ropa',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['totto', 'morrales', 'mochilas', 'maletas', 'ropa'],
  },
  {
    id: 'co-koaj',
    name: 'KOAJ',
    category: 'Moda y ropa',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['koaj', 'moda juvenil', 'jeans', 'camisetas'],
  },
  {
    id: 'co-gef',
    name: 'GEF / Punto Blanco',
    category: 'Moda y ropa',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['gef', 'punto blanco', 'ropa interior', 'medias', 'basicos'],
  },

  // --- COLOMBIA: Entretenimiento y Cines ---
  {
    id: 'co-cine-colombia',
    name: 'Cine Colombia',
    category: 'Entretenimiento',
    suggestedExpenseCategory: ExpenseCategory.Entretenimiento,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['cine colombia', 'peliculas', 'crispetas', 'entradas'],
  },
  {
    id: 'co-cinemark',
    name: 'Cinemark',
    category: 'Entretenimiento',
    suggestedExpenseCategory: ExpenseCategory.Entretenimiento,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['cinemark', 'cine', 'estrenos'],
  },
  {
    id: 'co-procinal',
    name: 'Procinal',
    category: 'Entretenimiento',
    suggestedExpenseCategory: ExpenseCategory.Entretenimiento,
    country: 'Colombia',
    city: 'Medellín / Bogotá / Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['procinal', 'cine', 'salas'],
  },

  // --- COLOMBIA: Transporte y Movilidad ---
  {
    id: 'co-transmilenio',
    name: 'TransMilenio / SITP',
    category: 'Transporte y movilidad',
    suggestedExpenseCategory: ExpenseCategory.Transporte,
    country: 'Colombia',
    city: 'Bogotá',
    type: 'chain',
    isColombian: true,
    tags: ['transmilenio', 'sitp', 'tarjeta tullave', 'pasajes', 'bogota'],
  },
  {
    id: 'co-metro-medellin',
    name: 'Metro de Medellín',
    category: 'Transporte y movilidad',
    suggestedExpenseCategory: ExpenseCategory.Transporte,
    country: 'Colombia',
    city: 'Medellín',
    type: 'chain',
    isColombian: true,
    tags: ['metro', 'medellin', 'civica', 'metrocable', 'tranvia'],
  },
  {
    id: 'co-terpel',
    name: 'Estaciones Terpel',
    category: 'Transporte y movilidad',
    suggestedExpenseCategory: ExpenseCategory.Transporte,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['terpel', 'gasolina', 'combustible', 'altoque'],
  },
  {
    id: 'co-primax',
    name: 'Primax Colombia',
    category: 'Transporte y movilidad',
    suggestedExpenseCategory: ExpenseCategory.Transporte,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['primax', 'gasolina', 'estacion de servicio'],
  },
  {
    id: 'co-cabify',
    name: 'Cabify',
    category: 'Transporte y movilidad',
    suggestedExpenseCategory: ExpenseCategory.Transporte,
    country: 'Colombia',
    city: 'Bogotá / Medellín / Cali / Barranquilla',
    type: 'online',
    isColombian: true,
    tags: ['cabify', 'taxi', 'transporte privado'],
  },
  {
    id: 'co-avianca',
    name: 'Avianca',
    category: 'Transporte y movilidad',
    suggestedExpenseCategory: ExpenseCategory.Transporte,
    country: 'Colombia',
    city: 'Nacional e Internacional',
    type: 'chain',
    isColombian: true,
    tags: ['avianca', 'vuelos', 'tiquetes aereos', 'aerolinea'],
  },

  // --- COLOMBIA: Servicios Públicos y Telecomunicaciones ---
  {
    id: 'co-claro',
    name: 'Claro Colombia',
    category: 'Servicios públicos y telecomunicaciones',
    suggestedExpenseCategory: ExpenseCategory.ServiciosPublicos,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['claro', 'telefonia', 'internet hogar', 'celular', 'plan'],
  },
  {
    id: 'co-movistar',
    name: 'Movistar Colombia',
    category: 'Servicios públicos y telecomunicaciones',
    suggestedExpenseCategory: ExpenseCategory.ServiciosPublicos,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['movistar', 'fibra optica', 'celular', 'telecomunicaciones'],
  },
  {
    id: 'co-tigo',
    name: 'Tigo Colombia',
    category: 'Servicios públicos y telecomunicaciones',
    suggestedExpenseCategory: ExpenseCategory.ServiciosPublicos,
    country: 'Colombia',
    city: 'Nacional',
    type: 'chain',
    isColombian: true,
    tags: ['tigo', 'millicom', 'internet', 'celular'],
  },
  {
    id: 'co-epm',
    name: 'EPM - Empresas Públicas de Medellín',
    category: 'Servicios públicos y telecomunicaciones',
    suggestedExpenseCategory: ExpenseCategory.ServiciosPublicos,
    country: 'Colombia',
    city: 'Medellín y Antioquia',
    type: 'chain',
    isColombian: true,
    tags: ['epm', 'energia', 'agua', 'gas medellin'],
  },
  {
    id: 'co-enel',
    name: 'Enel Colombia',
    category: 'Servicios públicos y telecomunicaciones',
    suggestedExpenseCategory: ExpenseCategory.ServiciosPublicos,
    country: 'Colombia',
    city: 'Bogotá y Cundinamarca',
    type: 'chain',
    isColombian: true,
    tags: ['enel', 'codensa', 'factura de energia', 'luz'],
  },
  {
    id: 'co-vanti',
    name: 'Vanti Gas Natural',
    category: 'Servicios públicos y telecomunicaciones',
    suggestedExpenseCategory: ExpenseCategory.ServiciosPublicos,
    country: 'Colombia',
    city: 'Bogotá y Boyacá',
    type: 'chain',
    isColombian: true,
    tags: ['vanti', 'gas natural', 'gas domiciliario'],
  },

  // --- COLOMBIA / DIGITAL: Comercio Electrónico y Apps ---
  {
    id: 'co-rappi',
    name: 'Rappi',
    category: 'Comercio electrónico',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Colombia',
    city: 'Nacional',
    type: 'online',
    isColombian: true,
    tags: ['rappi', 'domicilios', 'restaurantes', 'turbo', 'farmacia'],
  },
  {
    id: 'co-nequi',
    name: 'Nequi',
    category: 'Comercio electrónico',
    suggestedExpenseCategory: ExpenseCategory.Otros,
    country: 'Colombia',
    city: 'Nacional',
    type: 'online',
    isColombian: true,
    tags: ['nequi', 'bancolombia', 'transferencia', 'pagos', 'servicios'],
  },
  {
    id: 'co-mercadolibre',
    name: 'Mercado Libre Colombia',
    category: 'Comercio electrónico',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Colombia',
    city: 'Nacional',
    type: 'online',
    isColombian: true,
    tags: ['mercadolibre', 'compras online', 'envios', 'mercado pago'],
  },

  // --- ESTABLECIMIENTOS INTERNACIONALES ---
  {
    id: 'int-amazon',
    name: 'Amazon',
    category: 'Comercio electrónico',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Estados Unidos / Global',
    type: 'online',
    isColombian: false,
    tags: ['amazon', 'compras online', 'prime', 'libros', 'electronica'],
  },
  {
    id: 'int-walmart',
    name: 'Walmart',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Estados Unidos / Internacional',
    type: 'chain',
    isColombian: false,
    tags: ['walmart', 'supercenter', 'groceries'],
  },
  {
    id: 'int-target',
    name: 'Target',
    category: 'Centros comerciales',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Estados Unidos',
    type: 'chain',
    isColombian: false,
    tags: ['target', 'department store', 'home', 'clothing'],
  },
  {
    id: 'int-ikea',
    name: 'IKEA',
    category: 'Hogar y construcción',
    suggestedExpenseCategory: ExpenseCategory.Vivienda,
    country: 'Suecia / Colombia / Global',
    city: 'Bogotá / Cali / Medellín / Global',
    type: 'chain',
    isColombian: false,
    tags: ['ikea', 'muebles', 'decoracion', 'hogar'],
  },
  {
    id: 'int-carrefour',
    name: 'Carrefour',
    category: 'Supermercados',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Francia / Internacional',
    type: 'chain',
    isColombian: false,
    tags: ['carrefour', 'hypermarche', 'supermercado'],
  },
  {
    id: 'int-mcdonalds',
    name: "McDonald's",
    category: 'Restaurantes y cafeterías',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Global',
    type: 'chain',
    isColombian: false,
    tags: ['mcdonalds', 'hamburguesas', 'cajita feliz', 'papas'],
  },
  {
    id: 'int-starbucks',
    name: 'Starbucks',
    category: 'Restaurantes y cafeterías',
    suggestedExpenseCategory: ExpenseCategory.Alimentacion,
    country: 'Global',
    type: 'chain',
    isColombian: false,
    tags: ['starbucks', 'cafe', 'frappuccino', 'espresso'],
  },
  {
    id: 'int-zara',
    name: 'Zara',
    category: 'Moda y ropa',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'España / Global',
    type: 'chain',
    isColombian: false,
    tags: ['zara', 'inditex', 'moda', 'ropa', 'vestidos'],
  },
  {
    id: 'int-hm',
    name: 'H&M',
    category: 'Moda y ropa',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Suecia / Global',
    type: 'chain',
    isColombian: false,
    tags: ['h&m', 'moda', 'ropa juvenil', 'basicos'],
  },
  {
    id: 'int-nike',
    name: 'Nike Store',
    category: 'Moda y ropa',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Estados Unidos / Global',
    type: 'chain',
    isColombian: false,
    tags: ['nike', 'tenis', 'zapatillas', 'deporte', 'sneakers'],
  },
  {
    id: 'int-apple',
    name: 'Apple Store',
    category: 'Tecnología y electrónica',
    suggestedExpenseCategory: ExpenseCategory.RopaCompras,
    country: 'Estados Unidos / Global',
    type: 'chain',
    isColombian: false,
    tags: ['apple', 'iphone', 'macbook', 'ipad', 'airpods'],
  },
  {
    id: 'int-spotify',
    name: 'Spotify',
    category: 'Comercio electrónico',
    suggestedExpenseCategory: ExpenseCategory.Entretenimiento,
    country: 'Suecia / Global',
    type: 'online',
    isColombian: false,
    tags: ['spotify', 'musica', 'suscripcion', 'podcast'],
  },
  {
    id: 'int-netflix',
    name: 'Netflix',
    category: 'Comercio electrónico',
    suggestedExpenseCategory: ExpenseCategory.Entretenimiento,
    country: 'Estados Unidos / Global',
    type: 'online',
    isColombian: false,
    tags: ['netflix', 'series', 'peliculas', 'streaming'],
  },
];

const LOCAL_STORAGE_CUSTOM_ESTABLISHMENTS_KEY = 'savo_custom_establishments_v1';

export function getStoredCustomEstablishments(): CommercialEstablishment[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_CUSTOM_ESTABLISHMENTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error loading custom establishments:', err);
    return [];
  }
}

export function saveCustomEstablishmentToLocal(
  establishment: CommercialEstablishment
): CommercialEstablishment[] {
  const current = getStoredCustomEstablishments();
  const existingIdx = current.findIndex(
    (e) => e.id === establishment.id || e.name.toLowerCase() === establishment.name.toLowerCase()
  );

  let updated: CommercialEstablishment[];
  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = establishment;
  } else {
    updated = [establishment, ...current];
  }

  try {
    localStorage.setItem(LOCAL_STORAGE_CUSTOM_ESTABLISHMENTS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Error saving custom establishment:', err);
  }

  return updated;
}

export async function searchOpenStreetMapPlaces(
  query: string,
  countryHint = 'Colombia'
): Promise<CommercialEstablishment[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const searchQuery = `${trimmed}, ${countryHint}`;
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    searchQuery
  )}&format=json&addressdetails=1&limit=5`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept-Language': 'es',
      },
    });
    clearTimeout(timeoutId);

    if (!response.ok) return [];
    const results = await response.json();

    if (!Array.isArray(results)) return [];

    return results.map((item: any) => {
      const address = item.address || {};
      const cityName =
        address.city || address.town || address.village || address.municipality || address.state || '';
      const countryName = address.country || countryHint;
      const cleanName = item.name || item.display_name.split(',')[0];

      return {
        id: `osm-${item.place_id || Math.random().toString(36).slice(2, 8)}`,
        name: cleanName,
        category: 'Tiendas de barrio y minimercados',
        suggestedExpenseCategory: ExpenseCategory.Alimentacion,
        country: countryName,
        city: cityName,
        address: item.display_name,
        type: 'independent',
        isColombian: countryName.toLowerCase().includes('colombia'),
      };
    });
  } catch (err) {
    clearTimeout(timeoutId);
    return [];
  }
}
