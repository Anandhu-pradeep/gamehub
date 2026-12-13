export interface ImposterWordEntry {
  word: string;
  topic: string;
}

const WORD_GROUPS: Record<string, string[]> = {
  "Food & Drinks": [
    "Pizza", "Burger", "Sushi", "Pasta", "Tacos", "Sandwich", "Pancakes", "Waffles",
    "Omelette", "Steak", "Biryani", "Ramen", "Dumplings", "Noodles", "Croissant", "Donut",
    "Cupcake", "Cheesecake", "Brownie", "Ice Cream", "Milkshake", "Smoothie", "Espresso", "Cappuccino",
    "Lemonade", "Orange Juice", "Green Tea", "Hot Chocolate", "Popcorn", "French Fries", "Nachos", "Pretzel",
    "Bagel", "Muffin", "Cookies", "Chocolate", "Strawberry", "Watermelon", "Pineapple", "Mango",
    "Banana", "Apple", "Grapes", "Avocado", "Coconut", "Blueberry", "Cherry", "Peach",
    "Tomato", "Potato", "Onion", "Garlic", "Broccoli", "Carrot", "Cucumber", "Spinach",
    "Cheese", "Butter", "Yogurt", "Honey", "Peanut Butter", "Ketchup", "Mustard", "Soy Sauce",
  ],
  "Vehicles & Transport": [
    "Sports Car", "Sedan", "SUV", "Pickup Truck", "Motorcycle", "Scooter", "Bicycle", "Skateboard",
    "Rollerblades", "Electric Bike", "Bus", "School Bus", "Train", "Subway", "Tram", "Bullet Train",
    "Airplane", "Helicopter", "Private Jet", "Hot Air Balloon", "Glider", "Rocket", "Space Shuttle", "Drone",
    "Sailboat", "Yacht", "Speedboat", "Cruise Ship", "Submarine", "Ferry", "Kayak", "Canoe",
    "Ambulance", "Fire Truck", "Police Car", "Taxi", "Forklift", "Tractor", "Bulldozer", "Crane",
    "Snowmobile", "Golf Cart", "Limousine", "Camper Van", "Jet Ski", "Paraglider", "Hovercraft", "Cable Car",
    "Rickshaw", "Monorail", "Cargo Ship", "Tanker", "Tow Truck", "Dump Truck", "Racing Car", "Go Kart",
  ],
  "Technology & Gadgets": [
    "Laptop", "Smartphone", "Tablet", "Smartwatch", "Desktop PC", "Monitor", "Keyboard", "Mouse",
    "Headphones", "Earbuds", "Bluetooth Speaker", "Microphone", "Webcam", "Camera", "Tripod", "Projector",
    "Television", "Remote Control", "Game Console", "Controller", "VR Headset", "Router", "Modem", "USB Drive",
    "Hard Drive", "Power Bank", "Charger", "Printer", "Scanner", "E-Reader", "Smart Ring", "Fitness Tracker",
    "Thermostat", "Smart Lock", "Doorbell Camera", "Robot Vacuum", "Air Purifier", "Espresso Machine", "Microwave", "Blender",
    "Toaster", "Dishwasher", "Washing Machine", "Dryer", "Refrigerator", "Air Conditioner", "Electric Kettle", "Hair Dryer",
    "Calculator", "GPS Navigator", "Walkie Talkie", "Flashlight", "Solar Panel", "3D Printer", "Graphics Card", "Motherboard",
  ],
  "Animals & Wildlife": [
    "Lion", "Tiger", "Leopard", "Cheetah", "Elephant", "Giraffe", "Zebra", "Hippopotamus",
    "Rhinoceros", "Gorilla", "Chimpanzee", "Kangaroo", "Koala", "Panda", "Polar Bear", "Grizzly Bear",
    "Wolf", "Fox", "Deer", "Moose", "Bison", "Camel", "Horse", "Donkey",
    "Cow", "Sheep", "Goat", "Pig", "Chicken", "Duck", "Goose", "Turkey",
    "Dog", "Cat", "Rabbit", "Hamster", "Guinea Pig", "Parrot", "Eagle", "Falcon",
    "Owl", "Penguin", "Flamingo", "Peacock", "Swan", "Dolphin", "Whale", "Shark",
    "Octopus", "Jellyfish", "Sea Turtle", "Crocodile", "Alligator", "Frog", "Chameleon", "Butterfly",
  ],
  "Places & Landmarks": [
    "Beach", "Desert", "Rainforest", "Mountain", "Volcano", "Waterfall", "Canyon", "Island",
    "Glacier", "Cave", "Lake", "River", "Ocean", "Park", "Botanical Garden", "Zoo",
    "Aquarium", "Museum", "Library", "University", "Hospital", "Airport", "Train Station", "Harbor",
    "Lighthouse", "Castle", "Palace", "Temple", "Cathedral", "Skyscraper", "Bridge", "Tunnel",
    "Stadium", "Cinema", "Theater", "Restaurant", "Coffee Shop", "Bakery", "Supermarket", "Shopping Mall",
    "Hotel", "Resort", "Campsite", "Amusement Park", "Water Park", "Ski Resort", "Gym", "Bowling Alley",
    "Art Gallery", "Observatory", "Space Station", "Subway Station", "Bookstore", "Pharmacy", "Post Office", "Fire Station",
  ],
  "Sports & Games": [
    "Football", "Soccer", "Basketball", "Baseball", "Cricket", "Tennis", "Badminton", "Table Tennis",
    "Volleyball", "Golf", "Rugby", "Hockey", "Ice Hockey", "Boxing", "Wrestling", "Karate",
    "Judo", "Swimming", "Diving", "Surfing", "Skateboarding", "Snowboarding", "Skiing", "Cycling",
    "Marathon", "Sprint", "High Jump", "Long Jump", "Archery", "Fencing", "Gymnastics", "Weightlifting",
    "Bowling", "Billiards", "Darts", "Chess", "Checkers", "Monopoly", "Scrabble", "Uno",
    "Poker", "Dominoes", "Jenga", "Sudoku", "Crossword", "Hide and Seek", "Dodgeball", "Paintball",
    "Laser Tag", "Esports", "Rowing", "Sailing", "Rock Climbing", "Table Football", "Pickleball", "Squash",
  ],
  "Everyday Objects": [
    "Backpack", "Suitcase", "Wallet", "Umbrella", "Sunglasses", "Wristwatch", "Keychain", "Padlock",
    "Notebook", "Pen", "Pencil", "Eraser", "Scissors", "Stapler", "Tape", "Ruler",
    "Mirror", "Comb", "Toothbrush", "Toothpaste", "Soap", "Towel", "Pillow", "Blanket",
    "Mattress", "Alarm Clock", "Lamp", "Candle", "Lighter", "Matches", "Water Bottle", "Thermos",
    "Coffee Mug", "Plate", "Bowl", "Spoon", "Fork", "Knife", "Cutting Board", "Frying Pan",
    "Teapot", "Trash Can", "Broom", "Mop", "Bucket", "Hanger", "Iron", "Sewing Needle",
    "Safety Pin", "Battery", "Extension Cord", "Compass", "Binoculars", "Magnifying Glass", "Envelope", "Stamp",
  ],
  "Professions & Roles": [
    "Doctor", "Surgeon", "Nurse", "Dentist", "Pharmacist", "Paramedic", "Veterinarian", "Teacher",
    "Professor", "Librarian", "Scientist", "Astronomer", "Chemist", "Biologist", "Engineer", "Architect",
    "Software Developer", "Web Designer", "Data Analyst", "Pilot", "Flight Attendant", "Astronaut", "Captain", "Sailor",
    "Chef", "Baker", "Barista", "Waiter", "Farmer", "Gardener", "Carpenter", "Electrician",
    "Plumber", "Mechanic", "Firefighter", "Police Officer", "Detective", "Lawyer", "Judge", "Accountant",
    "Journalist", "Photographer", "Videographer", "Actor", "Director", "Musician", "Singer", "Dancer",
    "Painter", "Sculptor", "Tailor", "Barber", "Coach", "Referee", "Tour Guide", "Magician",
  ],
  "Music & Entertainment": [
    "Guitar", "Electric Guitar", "Piano", "Violin", "Drums", "Flute", "Saxophone", "Trumpet",
    "Cello", "Harp", "Ukulele", "Accordion", "Harmonica", "Tambourine", "Synthesizer", "Turntable",
    "Concert", "Festival", "Orchestra", "Choir", "Opera", "Ballet", "Stand-up Comedy", "Magic Show",
    "Podcast", "Radio", "Vinyl Record", "Cassette Tape", "Soundtrack", "Karaoke", "Anime", "Cartoon",
    "Documentary", "Action Movie", "Comedy Movie", "Horror Movie", "Sci-Fi Movie", "Thriller", "Musical", "Sitcom",
    "Comic Book", "Manga", "Novel", "Poetry", "Board Game", "Card Game", "Puzzle Box", "Escape Room",
    "Arcade Machine", "Pinball", "Circus", "Puppet Show", "Stage Play", "Music Video", "Audiobook", "Quiz Show",
  ],
  "Nature & Weather": [
    "Sunrise", "Sunset", "Rainbow", "Thunderstorm", "Lightning", "Tornado", "Hurricane", "Blizzard",
    "Snowflake", "Hailstorm", "Drizzle", "Fog", "Mist", "Breeze", "Whirlwind", "Eclipse",
    "Full Moon", "Crescent Moon", "Shooting Star", "Constellation", "Aurora", "Milky Way", "Comet", "Meteor",
    "Oak Tree", "Pine Tree", "Palm Tree", "Bamboo", "Cactus", "Sunflower", "Rose", "Tulip",
    "Lotus", "Orchid", "Dandelion", "Fern", "Moss", "Mushroom", "Coral Reef", "Seaweed",
    "Sand Dune", "Pebble", "Boulder", "Crystal", "Diamond", "Amber", "Fossil", "Glacier",
    "Meadow", "Valley", "Cliff", "Marsh", "Oasis", "Geyser", "Hot Spring", "Tide",
  ],
};

export const IMPOSTER_WORDS: ImposterWordEntry[] = Object.entries(WORD_GROUPS).flatMap(
  ([topic, words]) => words.map((word) => ({ word, topic }))
);

export function pickRandomImposterWord(): ImposterWordEntry {
  const index = Math.floor(Math.random() * IMPOSTER_WORDS.length);
  return IMPOSTER_WORDS[index];
}
