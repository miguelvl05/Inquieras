// Prendas de ejemplo del diseño original (las usa semilla.js).
export const PRENDAS_DISENO = [
  {
    id: 'p001',
    ref: 'INQ-G001',
    name: 'Vestido Floral Primavera',
    category: 'Vestidos',
    gender: 'niña',
    price: 89900,
    sizes: ['2', '3', '4', '5', '6'],
    ageRange: '2-6 años',
    colors: [
      {
        name: 'Rosa',
        hex: '#F9C4D2',
      },
      {
        name: 'Blanco',
        hex: '#F8F8F8',
      },
      {
        name: 'Amarillo',
        hex: '#FFF3AA',
      },
    ],
    status: 'disponible',
    description:
      'Vestido con estampado floral delicado, perfecto para ocasiones especiales o el día a día. Tela suave 100% algodón, con lazo en la espalda y detalles bordados en el escote.',
    isNew: true,
    isBestSeller: true,
  },
  {
    id: 'p002',
    ref: 'INQ-G002',
    name: 'Conjunto Rayado Dulce',
    category: 'Conjuntos',
    gender: 'niña',
    price: 115000,
    sizes: ['2', '3', '4', '5', '6', '7', '8'],
    ageRange: '2-8 años',
    colors: [
      {
        name: 'Rosa-Blanco',
        hex: '#E8A0B4',
      },
      {
        name: 'Azul-Blanco',
        hex: '#A8C8E8',
      },
    ],
    status: 'disponible',
    description:
      'Conjunto de camiseta rayada y leggings a tono. Diseño cómodo y versátil, ideal para jugar y explorar. Tejido suave que permite libre movimiento.',
    isBestSeller: true,
  },
  {
    id: 'p003',
    ref: 'INQ-G003',
    name: 'Falda Tul Mariposa',
    category: 'Faldas',
    gender: 'niña',
    price: 72000,
    originalPrice: 95000,
    sizes: ['3', '4', '5', '6'],
    ageRange: '3-6 años',
    colors: [
      {
        name: 'Lila',
        hex: '#C4B0E8',
      },
      {
        name: 'Rosa',
        hex: '#F9C4D2',
      },
    ],
    status: 'pocas-unidades',
    description:
      'Hermosa falda de tul con detalles de mariposas bordadas. Con elástico en la cintura para mayor comodidad. Perfecta para fiestas y momentos especiales.',
    isOnSale: true,
  },
  {
    id: 'p004',
    ref: 'INQ-G004',
    name: 'Blusa Bordada Primavera',
    category: 'Blusas',
    gender: 'niña',
    price: 62000,
    sizes: ['4', '5', '6', '7', '8'],
    ageRange: '4-8 años',
    colors: [
      {
        name: 'Blanco',
        hex: '#F8F8F8',
      },
      {
        name: 'Celeste',
        hex: '#D4ECFF',
      },
    ],
    status: 'disponible',
    description:
      'Blusa de algodón con bordados florales a mano en el pecho y mangas. Diseño fresco y elegante, perfecta para combinar con cualquier pantalón o falda.',
    isNew: true,
  },
  {
    id: 'p005',
    ref: 'INQ-G005',
    name: 'Short Jean Lavado',
    category: 'Shorts',
    gender: 'niña',
    price: 68000,
    sizes: ['2', '3', '4', '5', '6', '7', '8'],
    ageRange: '2-8 años',
    colors: [
      {
        name: 'Azul Lavado',
        hex: '#7BADD4',
      },
      {
        name: 'Azul Oscuro',
        hex: '#4A7BA8',
      },
    ],
    status: 'disponible',
    description:
      'Short de jean con lavado suave y acabados delicados. Cintura elástica interior para ajuste perfecto. Durable y cómodo para toda la jornada.',
  },
  {
    id: 'p006',
    ref: 'INQ-G006',
    name: 'Camiseta Flores Acuarela',
    category: 'Camisetas',
    gender: 'niña',
    price: 48000,
    sizes: ['2', '3', '4', '5', '6', '7', '8'],
    ageRange: '2-8 años',
    colors: [
      {
        name: 'Blanco',
        hex: '#F8F8F8',
      },
      {
        name: 'Rosa Suave',
        hex: '#FFE4EE',
      },
    ],
    status: 'disponible',
    description:
      'Camiseta de algodón peinado con estampado de flores en técnica acuarela. Suave al tacto, perfecta para el clima cálido colombiano.',
    isNew: true,
  },
  {
    id: 'p007',
    ref: 'INQ-G007',
    name: 'Pantalón Lino Verano',
    category: 'Pantalones',
    gender: 'niña',
    price: 79000,
    sizes: ['3', '4', '5', '6', '7', '8'],
    ageRange: '3-8 años',
    colors: [
      {
        name: 'Crema',
        hex: '#FFF3DC',
      },
      {
        name: 'Verde Menta',
        hex: '#C8E8D4',
      },
      {
        name: 'Rosa Palo',
        hex: '#F0CCCC',
      },
    ],
    status: 'disponible',
    description:
      'Pantalón de lino liviano, ideal para el calor. Con cintura elástica ajustable y bolsillos funcionales. Combina perfecto con cualquier blusa o camiseta.',
  },
  {
    id: 'p008',
    ref: 'INQ-B001',
    name: 'Conjunto Marinero Clásico',
    category: 'Conjuntos',
    gender: 'niño',
    price: 125000,
    sizes: ['2', '3', '4', '5', '6', '7', '8'],
    ageRange: '2-8 años',
    colors: [
      {
        name: 'Azul-Blanco',
        hex: '#1E5FA8',
      },
      {
        name: 'Rojo-Blanco',
        hex: '#C94040',
      },
    ],
    status: 'disponible',
    description:
      'Clásico conjunto marinero con camiseta de rayas y bermuda. Tela 100% algodón, resistente al uso diario. Diseño clásico que nunca pasa de moda.',
    isBestSeller: true,
  },
  {
    id: 'p009',
    ref: 'INQ-B002',
    name: 'Camiseta Estampada Adventure',
    category: 'Camisetas',
    gender: 'niño',
    price: 52000,
    sizes: ['2', '3', '4', '5', '6', '7', '8'],
    ageRange: '2-8 años',
    colors: [
      {
        name: 'Azul Cielo',
        hex: '#A8C8E8',
      },
      {
        name: 'Verde Bosque',
        hex: '#7DAA8C',
      },
      {
        name: 'Naranja',
        hex: '#F4A060',
      },
    ],
    status: 'disponible',
    description:
      'Camiseta de algodón con gráfico de aventura. Resistente al lavado, mantiene el color y la forma. Perfecta para el colegio y el juego al aire libre.',
    isNew: true,
  },
  {
    id: 'p010',
    ref: 'INQ-B003',
    name: 'Pantalón Cargo Explorador',
    category: 'Pantalones',
    gender: 'niño',
    price: 95000,
    sizes: ['3', '4', '5', '6', '7', '8'],
    ageRange: '3-8 años',
    colors: [
      {
        name: 'Kaki',
        hex: '#C4B090',
      },
      {
        name: 'Verde Oliva',
        hex: '#8A9A6A',
      },
      {
        name: 'Azul Naval',
        hex: '#3A5A80',
      },
    ],
    status: 'disponible',
    description:
      'Pantalón cargo con múltiples bolsillos funcionales. Tela resistente con elasticidad para máxima libertad de movimiento. Ideal para aventuras al aire libre.',
  },
  {
    id: 'p011',
    ref: 'INQ-B004',
    name: 'Camisa Oxford Escolar',
    category: 'Camisas',
    gender: 'niño',
    price: 74000,
    sizes: ['4', '5', '6', '7', '8'],
    ageRange: '4-8 años',
    colors: [
      {
        name: 'Blanco',
        hex: '#F8F8F8',
      },
      {
        name: 'Celeste',
        hex: '#C4DCFF',
      },
      {
        name: 'Rosa',
        hex: '#FFCCE0',
      },
    ],
    status: 'disponible',
    description:
      'Camisa oxford clásica, perfecta para el colegio o eventos especiales. Tela de alta calidad con corte cómodo. Puños ajustables y cuello estructurado.',
    isBestSeller: true,
  },
  {
    id: 'p012',
    ref: 'INQ-B005',
    name: 'Short Deportivo Flex',
    category: 'Shorts',
    gender: 'niño',
    price: 58000,
    originalPrice: 72000,
    sizes: ['2', '3', '4', '5', '6', '7', '8'],
    ageRange: '2-8 años',
    colors: [
      {
        name: 'Azul Deportivo',
        hex: '#2C78C8',
      },
      {
        name: 'Negro',
        hex: '#333333',
      },
      {
        name: 'Gris',
        hex: '#8C8C8C',
      },
    ],
    status: 'disponible',
    description:
      'Short deportivo de secado rápido con cintura elástica y cordón ajustable. Material transpirable, ideal para deporte y actividades al aire libre.',
    isOnSale: true,
  },
  {
    id: 'p013',
    ref: 'INQ-U001',
    name: 'Conjunto Tie-Dye Alegría',
    category: 'Conjuntos',
    gender: 'unisex',
    price: 105000,
    sizes: ['2', '3', '4', '5', '6', '7', '8'],
    ageRange: '2-8 años',
    colors: [
      {
        name: 'Multicolor',
        hex: '#E8A0B4',
      },
    ],
    status: 'pocas-unidades',
    description:
      'Conjunto tie-dye artesanal, cada pieza es única. Camiseta y pantalón corto con efecto de color degradado. 100% algodón orgánico, colores fijados sin químicos dañinos.',
    isNew: true,
  },
  {
    id: 'p014',
    ref: 'INQ-G008',
    name: 'Vestido Fiesta Princesa',
    category: 'Vestidos',
    gender: 'niña',
    price: 138000,
    sizes: ['2', '3', '4', '5', '6'],
    ageRange: '2-6 años',
    colors: [
      {
        name: 'Rosa Fucsia',
        hex: '#FF6B9D',
      },
      {
        name: 'Azul Royal',
        hex: '#4A90E2',
      },
      {
        name: 'Lila',
        hex: '#B497E8',
      },
    ],
    status: 'disponible',
    description:
      'Vestido de fiesta con falda voluminosa de tul y cuerpo satinado. Lazo en la cintura, cierre invisible en la espalda. Perfecto para cumpleaños y eventos especiales.',
    isBestSeller: true,
  },
  {
    id: 'p015',
    ref: 'INQ-B006',
    name: 'Bermuda Jean Casual',
    category: 'Shorts',
    gender: 'niño',
    price: 76000,
    sizes: ['3', '4', '5', '6', '7', '8'],
    ageRange: '3-8 años',
    colors: [
      {
        name: 'Azul Medio',
        hex: '#5A90D0',
      },
      {
        name: 'Negro',
        hex: '#333333',
      },
    ],
    status: 'agotado',
    description:
      'Bermuda de jean con lavado suave, bolsillos laterales y traseros. Cintura con ojales y botón. Corte relajado que permite libre movimiento.',
  },
  {
    id: 'p016',
    ref: 'INQ-G009',
    name: 'Pantalón Jogger Rosa',
    category: 'Pantalones',
    gender: 'niña',
    price: 82000,
    sizes: ['2', '3', '4', '5', '6', '7', '8'],
    ageRange: '2-8 años',
    colors: [
      {
        name: 'Rosa Candy',
        hex: '#FFB3CC',
      },
      {
        name: 'Lila Pastel',
        hex: '#D4C0FF',
      },
      {
        name: 'Menta',
        hex: '#C0F0D8',
      },
    ],
    status: 'disponible',
    description:
      'Pantalón jogger de felpa suave con cintura elástica y puños. Cómodo para casa, paseos y el colegio. Resistente al lavado frecuente.',
    isNew: true,
  },
]
export const ART = {
  p001: {
    kind: 'dress',
    pattern: 'floral',
  },
  p002: {
    kind: 'set-tee-leggings',
    pattern: 'stripes',
  },
  p003: {
    kind: 'skirt-tulle',
    pattern: 'solid',
  },
  p004: {
    kind: 'blouse',
    pattern: 'solid',
  },
  p005: {
    kind: 'denim-shorts',
    pattern: 'denim',
  },
  p006: {
    kind: 'tshirt',
    pattern: 'watercolor',
  },
  p007: {
    kind: 'pants',
    pattern: 'linen',
  },
  p008: {
    kind: 'set-sailor',
    pattern: 'stripes',
  },
  p009: {
    kind: 'tshirt',
    pattern: 'jersey',
    graphic: 'adventure',
  },
  p010: {
    kind: 'cargo',
    pattern: 'twill',
  },
  p011: {
    kind: 'shirt',
    pattern: 'oxford',
  },
  p012: {
    kind: 'sport-shorts',
    pattern: 'mesh',
  },
  p013: {
    kind: 'set-tiedye',
    pattern: 'tiedye',
  },
  p014: {
    kind: 'party-dress',
    pattern: 'satin',
  },
  p015: {
    kind: 'bermuda',
    pattern: 'denim',
  },
  p016: {
    kind: 'jogger',
    pattern: 'fleece',
  },
}
