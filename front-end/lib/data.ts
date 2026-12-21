export interface Destination {
  id: number
  name: string
  slug: string
  imageUrl: string
  imageUrl2: string
  description: string
  country: string
  lat: number
  lon: number
  currency: string
  timezone: string
  language: string
  bestTime: string
  attractions: string[]
}

// Cities the site presents itself. Any other city works too, at /city/<name>.
export const destinations: Destination[] = [
  {
    id: 1,
    name: "El Jadida",
    slug: "ElJadida",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Forteresse_Jadida_01.JPG/330px-Forteresse_Jadida_01.JPG",
    imageUrl2: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Forteresse_Jadida_01.JPG/330px-Forteresse_Jadida_01.JPG",
    description: "A port city on the Atlantic coast, 96 km south of Casablanca, with a Portuguese old town.",
    country: "Morocco",
    lat: 33.2549,
    lon: -8.506,
    currency: "Moroccan dirham (MAD)",
    timezone: "Africa/Casablanca",
    language: "Arabic, Amazigh, French",
    bestTime: "April to October",
    attractions: [
      "Portuguese Cistern",
      "Cité Portugaise",
      "Deauville Beach",
      "Moulay Abdellah"
    ]
  },
  {
    id: 2,
    name: "Casablanca",
    slug: "casablanca",
    imageUrl: "/images/casablanca.jpg",
    imageUrl2: "/images/casablanca.jpg",
    description: "Morocco's largest city with modern architecture and the stunning Hassan II Mosque.",
    country: "Morocco",
    lat: 33.5731,
    lon: -7.5898,
    currency: "Moroccan dirham (MAD)",
    timezone: "Africa/Casablanca",
    language: "Arabic, Amazigh, French",
    bestTime: "March to June, September to November",
    attractions: [
      "Hassan II Mosque",
      "Corniche of Ain Diab",
      "Quartier Habous",
      "Morocco Mall"
    ]
  },
  {
    id: 3,
    name: "Chefchaouen",
    slug: "chefchaouen",
    imageUrl: "/images/chefchaouen.jpg",
    imageUrl2: "/images/chefchaouen.jpg",
    description: "The famous blue city nestled in the Rif Mountains with its distinctive blue-washed buildings.",
    country: "Morocco",
    lat: 35.1688,
    lon: -5.2636,
    currency: "Moroccan dirham (MAD)",
    timezone: "Africa/Casablanca",
    language: "Arabic, Amazigh, Spanish",
    bestTime: "April to June, September to October",
    attractions: [
      "Blue medina",
      "Plaza Uta el-Hammam",
      "Kasbah Museum",
      "Ras El Maa"
    ]
  },
  {
    id: 4,
    name: "Fes",
    slug: "fes",
    imageUrl: "/images/fes.jpg",
    imageUrl2: "/images/fes.jpg",
    description: "Home to one of the oldest universities in the world and a huge car-free medina.",
    country: "Morocco",
    lat: 34.0331,
    lon: -5.0003,
    currency: "Moroccan dirham (MAD)",
    timezone: "Africa/Casablanca",
    language: "Arabic, Amazigh, French",
    bestTime: "March to May, September to November",
    attractions: [
      "Fes el-Bali",
      "Bou Inania Madrasa",
      "Chouara Tannery",
      "University of al-Qarawiyyin"
    ]
  },
  {
    id: 5,
    name: "Essaouira",
    slug: "essaouira",
    imageUrl: "/images/essaouira.jpg",
    imageUrl2: "/images/essaouira.jpg",
    description: "A charming coastal town known for its windy beaches, historic medina, and vibrant art scene.",
    country: "Morocco",
    lat: 31.5085,
    lon: -9.7595,
    currency: "Moroccan dirham (MAD)",
    timezone: "Africa/Casablanca",
    language: "Arabic, Amazigh, French",
    bestTime: "April to October",
    attractions: [
      "Skala de la Ville",
      "Medina",
      "Fishing port",
      "Essaouira Beach"
    ]
  },
  {
    id: 6,
    name: "Tangier",
    slug: "tangier",
    imageUrl: "/images/tangier.jpg",
    imageUrl2: "/images/tangier.jpg",
    description: "A port city where the Mediterranean meets the Atlantic, with a rich international history.",
    country: "Morocco",
    lat: 35.7595,
    lon: -5.834,
    currency: "Moroccan dirham (MAD)",
    timezone: "Africa/Casablanca",
    language: "Arabic, Amazigh, Spanish, French",
    bestTime: "April to June, September to October",
    attractions: [
      "Kasbah",
      "Caves of Hercules",
      "Cap Spartel",
      "Grand Socco"
    ]
  },
  {
    id: 7,
    name: "Marrakech",
    slug: "marrakech",
    imageUrl: "/images/marrakech.jpg",
    imageUrl2: "/images/marrakech.jpg",
    description: "Known for its vibrant souks, historic palaces, and the famous Jemaa el-Fnaa square.",
    country: "Morocco",
    lat: 31.6295,
    lon: -7.9811,
    currency: "Moroccan dirham (MAD)",
    timezone: "Africa/Casablanca",
    language: "Arabic, Amazigh, French",
    bestTime: "March to May, September to November",
    attractions: [
      "Jemaa el-Fnaa",
      "Majorelle Garden",
      "Bahia Palace",
      "Koutoubia Mosque"
    ]
  },
  {
    id: 8,
    name: "Paris",
    slug: "paris",
    imageUrl: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=75",
    imageUrl2: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=75",
    description: "The City of Light, home to the Eiffel Tower, Louvre, and world-renowned cuisine.",
    country: "France",
    lat: 48.8566,
    lon: 2.3522,
    currency: "Euro (EUR)",
    timezone: "Europe/Paris",
    language: "French",
    bestTime: "April to June, September to October",
    attractions: [
      "Eiffel Tower",
      "Louvre",
      "Notre-Dame",
      "Montmartre"
    ]
  },
  {
    id: 9,
    name: "Rome",
    slug: "rome",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/Rom_Colosseum_Sept_2021_3.jpg/250px-Rom_Colosseum_Sept_2021_3.jpg",
    imageUrl2: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/Rom_Colosseum_Sept_2021_3.jpg/250px-Rom_Colosseum_Sept_2021_3.jpg",
    description: "The Eternal City, rich in history with the Colosseum, Vatican, and Roman ruins.",
    country: "Italy",
    lat: 41.9028,
    lon: 12.4964,
    currency: "Euro (EUR)",
    timezone: "Europe/Rome",
    language: "Italian",
    bestTime: "April to June, September to October",
    attractions: [
      "Colosseum",
      "Trevi Fountain",
      "Pantheon",
      "Vatican Museums"
    ]
  },
  {
    id: 10,
    name: "Barcelona",
    slug: "barcelona",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Aerial_view_of_Barcelona%2C_Spain_%2851227309370%29_edited.jpg/330px-Aerial_view_of_Barcelona%2C_Spain_%2851227309370%29_edited.jpg",
    imageUrl2: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Aerial_view_of_Barcelona%2C_Spain_%2851227309370%29_edited.jpg/330px-Aerial_view_of_Barcelona%2C_Spain_%2851227309370%29_edited.jpg",
    description: "A vibrant city known for Gaudí's architecture, beaches, and lively culture.",
    country: "Spain",
    lat: 41.3874,
    lon: 2.1686,
    currency: "Euro (EUR)",
    timezone: "Europe/Madrid",
    language: "Catalan, Spanish",
    bestTime: "May to June, September",
    attractions: [
      "Sagrada Família",
      "Park Güell",
      "La Rambla",
      "Gothic Quarter"
    ]
  },
  {
    id: 11,
    name: "Amsterdam",
    slug: "amsterdam",
    imageUrl: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=75",
    imageUrl2: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=75",
    description: "Famous for its canals, art museums, and cycling culture.",
    country: "Netherlands",
    lat: 52.3676,
    lon: 4.9041,
    currency: "Euro (EUR)",
    timezone: "Europe/Amsterdam",
    language: "Dutch",
    bestTime: "April to September",
    attractions: [
      "Rijksmuseum",
      "Anne Frank House",
      "Vondelpark",
      "Canal ring"
    ]
  },
  {
    id: 12,
    name: "London",
    slug: "london",
    imageUrl: "https://images.unsplash.com/photo-1505761671935-60b3a7427bad?auto=format&fit=crop&w=1200&q=75",
    imageUrl2: "https://images.unsplash.com/photo-1505761671935-60b3a7427bad?auto=format&fit=crop&w=1200&q=75",
    description: "A global city with iconic landmarks like Big Ben, Buckingham Palace, and the Thames.",
    country: "United Kingdom",
    lat: 51.5074,
    lon: -0.1278,
    currency: "Pound sterling (GBP)",
    timezone: "Europe/London",
    language: "English",
    bestTime: "May to September",
    attractions: [
      "Big Ben",
      "Tower of London",
      "British Museum",
      "Buckingham Palace"
    ]
  },
  {
    id: 13,
    name: "Tokyo",
    slug: "tokyo",
    imageUrl: "https://images.unsplash.com/photo-1554797589-7241bb691973?auto=format&fit=crop&w=1200&q=75",
    imageUrl2: "https://images.unsplash.com/photo-1554797589-7241bb691973?auto=format&fit=crop&w=1200&q=75",
    description: "A mix of tradition and modernity, from temples to futuristic skyscrapers.",
    country: "Japan",
    lat: 35.6762,
    lon: 139.6503,
    currency: "Yen (JPY)",
    timezone: "Asia/Tokyo",
    language: "Japanese",
    bestTime: "March to May, October to November",
    attractions: [
      "Sensō-ji",
      "Shibuya Crossing",
      "Meiji Shrine",
      "Tokyo Skytree"
    ]
  },
  {
    id: 14,
    name: "Bangkok",
    slug: "bangkok",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/4Y1A1159_Bangkok_%2833536795515%29.jpg/250px-4Y1A1159_Bangkok_%2833536795515%29.jpg",
    imageUrl2: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/4Y1A1159_Bangkok_%2833536795515%29.jpg/250px-4Y1A1159_Bangkok_%2833536795515%29.jpg",
    description: "Thailand’s capital, famous for street life, palaces, and vibrant markets.",
    country: "Thailand",
    lat: 13.7563,
    lon: 100.5018,
    currency: "Baht (THB)",
    timezone: "Asia/Bangkok",
    language: "Thai",
    bestTime: "November to February",
    attractions: [
      "Grand Palace",
      "Wat Arun",
      "Wat Pho",
      "Chatuchak Market"
    ]
  },
  {
    id: 15,
    name: "Bali",
    slug: "bali",
    imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=75",
    imageUrl2: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=75",
    description: "Indonesia's paradise island known for beaches, temples, and rice terraces.",
    country: "Indonesia",
    lat: -8.4095,
    lon: 115.1889,
    currency: "Rupiah (IDR)",
    timezone: "Asia/Makassar",
    language: "Indonesian, Balinese",
    bestTime: "April to October",
    attractions: [
      "Uluwatu Temple",
      "Tegallalang Rice Terrace",
      "Ubud Monkey Forest",
      "Tanah Lot"
    ]
  },
  {
    id: 16,
    name: "Singapore",
    slug: "singapore",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f5/Aerial_of_Marina_Bay_Singapore_%2835925244794%29.jpg/330px-Aerial_of_Marina_Bay_Singapore_%2835925244794%29.jpg",
    imageUrl2: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f5/Aerial_of_Marina_Bay_Singapore_%2835925244794%29.jpg/330px-Aerial_of_Marina_Bay_Singapore_%2835925244794%29.jpg",
    description: "A clean, high-tech city-state with lush gardens and multicultural vibes.",
    country: "Singapore",
    lat: 1.3521,
    lon: 103.8198,
    currency: "Singapore dollar (SGD)",
    timezone: "Asia/Singapore",
    language: "English, Malay, Mandarin, Tamil",
    bestTime: "February to April",
    attractions: [
      "Gardens by the Bay",
      "Marina Bay Sands",
      "Chinatown",
      "Botanic Gardens"
    ]
  },
  {
    id: 17,
    name: "Istanbul",
    slug: "istanbul",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/Montage_of_Istanbul_2020.jpg/330px-Montage_of_Istanbul_2020.jpg",
    imageUrl2: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/Montage_of_Istanbul_2020.jpg/330px-Montage_of_Istanbul_2020.jpg",
    description: "The city on two continents, with grand mosques, bazaars and the Bosphorus.",
    country: "Turkey",
    lat: 41.0082,
    lon: 28.9784,
    currency: "Turkish lira (TRY)",
    timezone: "Europe/Istanbul",
    language: "Turkish",
    bestTime: "April to May, September to October",
    attractions: [
      "Hagia Sophia",
      "Blue Mosque",
      "Topkapı Palace",
      "Grand Bazaar"
    ]
  }
]
