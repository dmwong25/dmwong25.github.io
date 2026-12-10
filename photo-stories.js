// Stable archive IDs, display numbers and track IDs are checked against the source catalogs.
export const songs = [
  { id: "1u46ILAiprkFcGkGkMcGOz", title: "surf.", artist: "wave to earth" },
  { id: "0SpkyS1Q4MD8GaVcP5YjT4", title: "Sunsetz", artist: "Cigarettes After Sex" },
  { id: "4Vv4m1pgKgbtxcbG3yQg5E", title: "Silver Lining", artist: "Laufey" },
  { id: "19Hg1UCZaCdpHB37L7x63X", title: "EVERYTHING", artist: "The Black Skirts" },
  { id: "3WfJO9VcW0lYhpmKc29fKF", title: "Endless Night", artist: "Beck" },
  { id: "4jW4IURFIhRDqUwpMgjOAf", title: "light", artist: "wave to earth" },
];

export const stories = [
  {
    id: "south", title: "Iguazú to the Andes", period: "July 2026", song: songs[0],
    intro: "Five photographs from July. The wet path and the falls came first, then the salt pools and the stonework at Machu Picchu.",
    frames: [
      { id: "55", width: 1800, number: "03", date: "July 2026",
        alt: "A wet stone path curving through a dense bamboo grove",
        text: "The first photograph from Iguazú has almost no water in it. Just the wet stones under the bamboo." },
      { id: "28", width: 1200, number: "56", date: "July 2026",
        alt: "A boat below a sweeping wall of tropical waterfalls",
        text: "From the river, the boat is the only thing that gives away the height of the falls." },
      { id: "45", width: 1800, number: "22", date: "July 2026",
        alt: "A rainbow above a walkway across misty waterfalls",
        text: "The view from the walkway. There’s a rainbow in the spray and a line of people almost hidden behind it." },
      { id: "47", width: 1800, number: "24", date: "July 2026",
        alt: "Pale terraced salt pools descending through a mountain valley",
        text: "A few days later, in Peru. From above, the paths between the salt pools look thinner than the railings at the falls." },
      { id: "65", width: 1200, number: "13", date: "July 2026",
        alt: "Mountain peaks and stone ruins framed by a dark stone window",
        text: "The last frame is from Machu Picchu. Through one opening in the stone, the mountains fill the whole window." }
    ],
  },
  {
    id: "winter", title: "Seoul to Jiufen", period: "November and December 2023", song: songs[3],
    intro: "A station in Seoul, the lake at Hakone and two photographs from the same day on Taiwan’s northeast coast.",
    frames: [
      { id: "71", width: 1350, number: "19", date: "November 2023",
        alt: "Trains and passengers beneath repeating beams of a glass station roof",
        text: "Seoul in November. All those beams above the tracks come down to a single point at the end of the platform." },
      { id: "70", width: 1350, number: "18", date: "December 2023",
        alt: "A person standing beneath a red torii gate at the edge of a lake",
        text: "Nine days later, at the lake in Hakone. The torii is so large that the person under it almost disappears." },
      { id: "68", width: 1800, number: "16", date: "December 2023",
        alt: "Temple roof dragons and a decorative tower above a hazy coast",
        text: "In the hills near Jiufen, the roofline is sharp enough to make out each dragon. The coastline behind it fades into the haze." },
      { id: "69", width: 1350, number: "17", date: "December 2023",
        alt: "Rows of red lanterns hanging above a night market",
        text: "Jiufen that evening. The red from the gate in Hakone turns up again, this time in row after row of lanterns." }
    ],
  },
  {
    id: "north", title: "Fairbanks after dark", period: "January 2025", song: songs[2],
    intro: "Three frames of the northern lights in Fairbanks. Watch what happens to the sense of scale when the foreground drops out.",
    frames: [
      { id: "01", width: 1350, number: "30", date: "January 2025",
        alt: "Aurora ribbons above a silhouetted figure and trees",
        text: "There’s a person at the bottom of this one. I like having someone in the frame to look up with." },
      { id: "10", width: 1800, number: "39", date: "January 2025",
        alt: "Vivid green aurora sweeping across a starry sky",
        text: "Point the camera higher and the horizon is gone. There’s just the bend in the green light and a scattering of stars." },
      { id: "11", width: 1800, number: "40", date: "January 2025",
        alt: "Green and violet aurora above a snowy horizon",
        text: "Back at the horizon, you can see the snow picking up some of the color from the sky." }
    ],
  },
  {
    id: "pacific", title: "A week in June", period: "June 2025", song: songs[5],
    intro: "Tokyo, Singapore and Hong Kong, all in the space of six days. I’m in the first photograph if you look closely.",
    frames: [
      { id: "58", width: 1200, number: "06", date: "June 2025",
        alt: "A photographer reflected among glowing glass spheres",
        text: "Tokyo, June 2. There are a few versions of me in the glass. The easiest way to find one is to look for the camera." },
      { id: "59", width: 1200, number: "07", date: "June 2025",
        alt: "A curved pink building rising against a pale blue sky",
        text: "Singapore, June 6. Outside, the curve of a pink building cuts the sky in two." },
      { id: "67", width: 1800, number: "15", date: "June 2025",
        alt: "Turquoise stained-glass lamps above a warmly lit bar and bartender",
        text: "The same day, indoors. The lamps are the brightest things in the room, but look just underneath them for the bartender." },
      { id: "15", width: 1800, number: "44", date: "June 2025",
        alt: "A red-sailed boat crossing Hong Kong harbour",
        text: "Hong Kong, June 7. The boat is small enough to get lost against the buildings across the harbour. The red sail gives it away." }
    ],
  },
  {
    id: "california", title: "Southern California", period: "2024 to 2026", song: songs[1],
    intro: "Two evenings in Los Angeles, almost two years apart, with a trip out to the desert in between.",
    frames: [
      { id: "05", width: 1800, number: "34", date: "June 2024",
        alt: "Downtown Los Angeles under a soft pink and blue evening sky",
        text: "Downtown Los Angeles in June 2024. The buildings are just beginning to lose their color against the pink sky." },
      { id: "56", width: 1200, number: "04", date: "March 2025",
        alt: "A person sitting on a broad rock arch against a deep blue sky",
        text: "Out by Joshua Tree the following March, looking up at the arch. The person on top gives you an idea of how big it is." },
      { id: "60", width: 1800, number: "08", date: "March 2026",
        alt: "A baseball stadium beneath pink twilight clouds",
        text: "Back in Los Angeles at Dodger Stadium, the sky is that same pink. This time the lights are already on." }
    ],
  },
  {
    id: "bay", title: "Around the Bay", period: "February to September 2026", song: songs[5],
    intro: "Four days out with a camera. A walk to the lighthouse at Point Reyes, two afternoons on the coast and a night at Bill Graham.",
    frames: [
      { id: "22", width: 1800, number: "51", date: "February 2026",
        alt: "A coastal lighthouse below a long descending path",
        text: "Point Reyes in February. You can see the whole walk down to the lighthouse from the top of the stairs." },
      { id: "66", width: 1800, number: "14", date: "June 2026",
        alt: "A turquoise lifeguard tower on an empty beach beside breaking waves",
        text: "Half Moon Bay in June. Just the lifeguard tower, the break in the waves and a long stretch of empty sand." },
      { id: "63", width: 1800, number: "11", date: "August 2026",
        alt: "Green and blue chairlift seats suspended against a clear blue sky",
        text: "On the Santa Cruz coast, looking straight up at the chairlift. From this angle there’s no sign of the boardwalk below." },
      { id: "49", width: 1280, number: "25", date: "September 2026",
        alt: "Confetti above the stage and audience at a wave to earth concert",
        text: "San Francisco in September. That’s wave to earth on stage at Bill Graham Civic Auditorium, just behind the confetti." }
    ],
  },
  {
    id: "new-york", title: "New York, three visits", period: "September 2025 to June 2026", song: songs[4],
    intro: "A September weekend on Long Island, Thanksgiving week in the city and a rainy night back in Manhattan the following June.",
    frames: [
      { id: "18", width: 1800, number: "47", date: "September 2025",
        alt: "A golf fairway lined with spectators beneath a wide blue sky",
        text: "At Bethpage, the gallery lines both sides of the fairway. All that open sky makes the crowd look like a single thin line." },
      { id: "62", width: 1800, number: "10", date: "November 2025",
        alt: "Amber arches and rows of seats facing a closed theater curtain",
        text: "Before the curtain goes up, the arches and the rows of seats echo each other all the way to the stage." },
      { id: "61", width: 1200, number: "09", date: "November 2025",
        alt: "A lit skyscraper disappearing into fog behind bare branches",
        text: "Three days later, outside. The windows are lit in neat rows, but the top of the building is lost in the fog." },
      { id: "53", width: 1200, number: "01", date: "June 2026",
        alt: "Bright billboards reflected in a narrow pavement puddle at night",
        text: "Back in Manhattan in June. This time, the best view of the lights was down by my shoes." }
    ],
  },
  {
    id: "river", title: "Across the Río de la Plata", period: "June 2026", song: songs[2],
    intro: "The same stretch of water separates Buenos Aires and Colonia del Sacramento. These two frames are a day apart.",
    frames: [
      { id: "25", width: 1200, number: "53", date: "June 2026",
        alt: "A broad city avenue leading toward a distant obelisk",
        text: "Buenos Aires. The avenue stretches so far into the distance that the Obelisco looks almost as narrow as a flagpole." },
      { id: "26", width: 1800, number: "54", date: "June 2026",
        alt: "A person waving Uruguay's flag beside a quiet harbour",
        text: "Colonia del Sacramento, the next day. The buildings give way to an open waterfront and the blue and white of Uruguay’s flag." }
    ],
  },
];

// Public city or region centers only. Story frames link to the gallery.
// Map-only photographs are keyed by place ID in atlas-covers.js.
export const places = [
  { id: "hakone", name: "Hakone", region: "Japan", lat: 35.2, lon: 139, years: [2023], frames: ["70"] },
  { id: "seoul", name: "Seoul", region: "South Korea", lat: 37.6, lon: 127, years: [2023,2025], frames: ["71"] },
  { id: "jeju", name: "Jeju Island", region: "South Korea", lat: 33.4, lon: 126.5, years: [2023,2025], frames: [], album: true },
  { id: "gapyeong", name: "Gapyeong", region: "South Korea", lat: 37.8, lon: 127.5, years: [2023], frames: [], album: true },
  { id: "jeonju", name: "Jeonju", region: "South Korea", lat: 35.8, lon: 127.1, years: [2023], frames: [], album: true },
  { id: "seongnam", name: "Seongnam", region: "South Korea", lat: 37.4, lon: 127.1, years: [2023,2025], frames: [], album: true },
  { id: "jiufen", name: "Jiufen", region: "Taiwan", lat: 25.1, lon: 121.8, years: [2023], frames: ["68", "69"] },
  { id: "hong-kong", name: "Hong Kong", region: "Hong Kong", lat: 22.3, lon: 114.2, years: [2025], frames: ["15"] },
  { id: "singapore", name: "Singapore", region: "Southeast Asia", lat: 1.3, lon: 103.8, years: [2022,2025], frames: ["59","67"] },
  { id: "fairbanks", name: "Fairbanks", region: "Alaska, US", lat: 64.8, lon: -147.7, years: [2024,2025], frames: ["01", "10", "11"] },
  { id: "san-francisco", name: "San Francisco", region: "California, US", lat: 37.8, lon: -122.4, years: [2019,2021,2024,2025,2026], frames: ["49"] },
  { id: "los-angeles", name: "Los Angeles", region: "California, US", lat: 34.1, lon: -118.2, years: [2015,2016,2017,2018,2019,2020,2021,2022,2023,2024,2025,2026], frames: ["05", "60"] },
  { id: "walla-walla", name: "Walla Walla", region: "Washington, US", lat: 46.1, lon: -118.3, years: [2022], frames: [], album: true },
  { id: "mammoth", name: "Mammoth Lakes", region: "California, US", lat: 37.6, lon: -119, years: [2022], frames: [], album: true },
  { id: "san-diego", name: "San Diego coast", region: "California, US", lat: 32.9, lon: -117.2, years: [2016,2017,2018,2019,2020,2021,2022,2023], frames: [], album: true },
  { id: "carlsbad", name: "Carlsbad", region: "California, US", lat: 33.2, lon: -117.3, years: [2017,2018,2021,2022], frames: [], album: true },
  { id: "phoenix", name: "Greater Phoenix", region: "Arizona, US", lat: 33.5, lon: -112.1, years: [2019,2021,2022], frames: [], album: true },
  { id: "palm-springs", name: "Palm Springs area", region: "California, US", lat: 33.8, lon: -116.5, years: [2020], frames: [], album: true },
  { id: "ventura", name: "Ventura", region: "California, US", lat: 34.3, lon: -119.3, years: [2020], frames: [], album: true },
  { id: "pittsburgh", name: "Pittsburgh area", region: "Pennsylvania, US", lat: 40.4, lon: -80, years: [2020], frames: [], album: true },
  { id: "greenwood", name: "Greenwood area", region: "South Carolina, US", lat: 34.2, lon: -82.2, years: [2020], frames: [], album: true },
  { id: "dallas", name: "Dallas area", region: "Texas, US", lat: 32.8, lon: -96.8, years: [2021], frames: [], album: true },
  { id: "half-moon-bay", name: "Half Moon Bay", region: "California, US", lat: 37.5, lon: -122.4, years: [2026], frames: ["66"] },
  { id: "santa-cruz", name: "Santa Cruz coast", region: "California, US", lat: 36.97, lon: -122, years: [2024,2026], frames: ["63"] },
  { id: "joshua-tree", name: "Joshua Tree area", region: "California, US", lat: 34.1, lon: -116.3, years: [2025], frames: ["56"] },
  { id: "peru", name: "Machu Picchu", region: "Peru", lat: -13.2, lon: -72.5, years: [2026], frames: ["65"] },
  { id: "maras", name: "Maras", region: "Peru", lat: -13.3, lon: -72.2, years: [2026], frames: ["47"] },
  { id: "iguazu", name: "Iguazú Falls", region: "Argentina / Brazil", lat: -25.7, lon: -54.4, years: [2026], frames: ["55", "28", "45"] },
  { id: "tokyo", name: "Tokyo", region: "Japan", lat: 35.7, lon: 139.7, years: [2023,2025], frames: ["58"] },
  { id: "osaka", name: "Osaka", region: "Japan", lat: 34.7, lon: 135.5, years: [2023,2025], frames: [], album: true },
  { id: "busan", name: "Busan", region: "South Korea", lat: 35.2, lon: 129.1, years: [2023], frames: [], album: true },
  { id: "taipei", name: "Taipei", region: "Taiwan", lat: 25, lon: 121.5, years: [2023], frames: [], album: true },
  { id: "hsinchu", name: "Hsinchu", region: "Taiwan", lat: 24.8, lon: 121, years: [2023], frames: [], album: true },
  { id: "bangkok", name: "Bangkok", region: "Thailand", lat: 13.8, lon: 100.5, years: [2022], frames: [], album: true },
  { id: "chiang-mai", name: "Chiang Mai", region: "Thailand", lat: 18.8, lon: 99, years: [2022], frames: [], album: true },
  { id: "mae-taeng", name: "Mae Taeng", region: "Thailand", lat: 19.1, lon: 98.9, years: [2022], frames: [], album: true },
  { id: "phuket", name: "Phuket and nearby islands", region: "Thailand", lat: 7.9, lon: 98.4, years: [2022], frames: [], album: true },
  { id: "phi-phi", name: "Phi Phi Islands", region: "Thailand", lat: 7.7, lon: 98.8, years: [2022], frames: [], album: true },
  { id: "fuji", name: "Fuji area", region: "Japan", lat: 35.2, lon: 138.7, years: [2023], frames: [], album: true },
  { id: "las-vegas", name: "Las Vegas", region: "Nevada, US", lat: 36.2, lon: -115.1, years: [2018,2022,2025,2026], frames: [], album: true },
  { id: "new-york", name: "New York City", region: "New York, US", lat: 40.7, lon: -74, years: [2016,2023,2025,2026], frames: ["62","61","53"] },
  { id: "uruguay", name: "Colonia del Sacramento", region: "Uruguay", lat: -34.5, lon: -57.8, years: [2026], frames: ["26"] },
  { id: "argentina", name: "Buenos Aires", region: "Argentina", lat: -34.6, lon: -58.4, years: [2026], frames: ["25"] },
  { id: "brazil", name: "Rio de Janeiro", region: "Brazil", lat: -22.9, lon: -43.2, years: [2026], frames: [], album: true },
  { id: "cusco", name: "Cusco", region: "Peru", lat: -13.5, lon: -72, years: [2026], frames: [], album: true },
  { id: "anchorage", name: "Anchorage area", region: "Alaska, US", lat: 61.2, lon: -149.9, years: [2023,2024,2025,2026], frames: [], album: true },
  { id: "portland", name: "Portland area", region: "Oregon, US", lat: 45.5, lon: -122.7, years: [2022,2026], frames: [], album: true },
  { id: "new-orleans", name: "New Orleans", region: "Louisiana, US", lat: 30, lon: -90.1, years: [2026], frames: [], album: true },
  { id: "pinecrest", name: "Pinecrest", region: "California, US", lat: 38.2, lon: -120, years: [2026], frames: [], album: true },
  { id: "long-island", name: "Long Island", region: "New York, US", lat: 40.8, lon: -73.2, years: [2025,2026], frames: ["18"] },
  { id: "chicago", name: "Chicago", region: "Illinois, US", lat: 41.9, lon: -87.6, years: [2017,2025], frames: [], album: true },
  { id: "orlando", name: "Greater Orlando", region: "Florida, US", lat: 28.5, lon: -81.4, years: [2024,2025], frames: [], album: true },
  { id: "kingman", name: "Kingman", region: "Arizona, US", lat: 35.2, lon: -114.1, years: [2025], frames: [], album: true },
  { id: "oceanside", name: "Oceanside", region: "California, US", lat: 33.2, lon: -117.4, years: [2024], frames: [], album: true },
  { id: "ollantaytambo", name: "Ollantaytambo", region: "Peru", lat: -13.3, lon: -72.3, years: [2026], frames: [], album: true },
  { id: "girdwood", name: "Girdwood and Portage", region: "Alaska, US", lat: 60.9, lon: -149, years: [2021,2023,2024,2025,2026], frames: [], album: true },
  { id: "denali", name: "Denali area", region: "Alaska, US", lat: 63.7, lon: -149, years: [2025], frames: [], album: true },
  { id: "seward", name: "Seward", region: "Alaska, US", lat: 60.1, lon: -149.4, years: [2021,2025], frames: [], album: true },
  { id: "juneau", name: "Juneau", region: "Alaska, US", lat: 58.3, lon: -134.4, years: [2019], frames: [], album: true },
  { id: "skagway", name: "Skagway", region: "Alaska, US", lat: 59.5, lon: -135.3, years: [2019], frames: [], album: true },
  { id: "haines", name: "Haines", region: "Alaska, US", lat: 59.2, lon: -135.4, years: [2019], frames: [], album: true },
  { id: "ketchikan", name: "Ketchikan", region: "Alaska, US", lat: 55.3, lon: -131.6, years: [2019], frames: [], album: true },
  { id: "monterey", name: "Monterey Peninsula", region: "California, US", lat: 36.6, lon: -121.9, years: [2017,2019], frames: [], album: true },
  { id: "santa-barbara", name: "Santa Barbara area", region: "California, US", lat: 34.4, lon: -119.7, years: [2018], frames: [], album: true },
  { id: "quincy", name: "Quincy", region: "Illinois, US", lat: 39.9, lon: -91.4, years: [2017], frames: [], album: true },
  { id: "grand-canyon", name: "Grand Canyon", region: "Arizona, US", lat: 36.1, lon: -112.1, years: [2018,2025], frames: [], album: true },
  { id: "williams", name: "Williams", region: "Arizona, US", lat: 35.2, lon: -112.2, years: [2025], frames: [], album: true },
  { id: "boulder-city", name: "Boulder City", region: "Nevada, US", lat: 36, lon: -114.8, years: [2025], frames: [], album: true },
  { id: "big-sur", name: "Big Sur", region: "California, US", lat: 36.3, lon: -121.8, years: [2024], frames: [], album: true },
  { id: "huntington", name: "Huntington Beach", region: "California, US", lat: 33.7, lon: -118, years: [2022,2024], frames: [], album: true },
  { id: "point-reyes", name: "Point Reyes", region: "California, US", lat: 38.1, lon: -122.9, years: [2026], frames: ["22"] },
  { id: "volcano", name: "Volcano", region: "Hawaiʻi Island, US", lat: 19.4, lon: -155.2, years: [2024], frames: [], album: true },
  { id: "kohala", name: "Kohala Coast", region: "Hawaiʻi Island, US", lat: 20, lon: -155.8, years: [2024], frames: [], album: true },
  { id: "honokaa", name: "Honokaʻa", region: "Hawaiʻi Island, US", lat: 20.1, lon: -155.5, years: [2024], frames: [], album: true },
  { id: "talkeetna", name: "Talkeetna", region: "Alaska, US", lat: 62.3, lon: -150.1, years: [2024,2025], frames: [], album: true },
  { id: "triangle", name: "Raleigh–Durham", region: "North Carolina, US", lat: 35.9, lon: -78.8, years: [2026], frames: [], album: true },
  { id: "boston", name: "Boston", region: "Massachusetts, US", lat: 42.4, lon: -71.1, years: [2023], frames: [], album: true },
  { id: "springfield", name: "Springfield", region: "Massachusetts, US", lat: 42.1, lon: -72.6, years: [2023], frames: [], album: true },
  { id: "normal", name: "Bloomington and Normal", region: "Illinois, US", lat: 40.5, lon: -89, years: [2023], frames: [], album: true },
  { id: "maui", name: "Maui", region: "Hawaiʻi, US", lat: 20.8, lon: -156.4, years: [2015,2018,2021,2022], frames: [], album: true },
  { id: "honolulu", name: "Honolulu", region: "Oʻahu, Hawaiʻi, US", lat: 21.3, lon: -157.9, years: [2021,2022], frames: [], album: true },
  { id: "british-columbia", name: "British Columbia", region: "Canada", lat: 54.7, lon: -124.7, years: [2019], frames: [], album: true },
  { id: "baja-california", name: "Baja California", region: "Mexico", lat: 30.5, lon: -115.5, years: [2023], frames: [], album: true },
  { id: "vienna", name: "Vienna", region: "Austria", lat: 48.2, lon: 16.4, years: [2019], frames: [], album: true },
  { id: "colorado", name: "Colorado", region: "United States", lat: 39, lon: -105.5, years: [2019], frames: [], album: true },
  { id: "kentucky", name: "Kentucky", region: "United States", lat: 37.4, lon: -85.6, years: [2020], frames: [], album: true },
  { id: "ohio", name: "Ohio", region: "United States", lat: 40.1, lon: -82.7, years: [2019], frames: [], album: true },
  { id: "tennessee", name: "Tennessee", region: "United States", lat: 35.8, lon: -86.3, years: [2019], frames: [], album: true },
  { id: "homer", name: "Homer", region: "Alaska, US", lat: 59.6, lon: -151.5, years: [2021], frames: [], album: true },
  { id: "kenai", name: "Kenai area", region: "Alaska, US", lat: 60.6, lon: -151.3, years: [2021], frames: [], album: true },
  { id: "porterville", name: "Springville foothills", region: "California, US", lat: 36.1, lon: -118.8, years: [2025], frames: [], album: true },
  { id: "hana", name: "Hāna", region: "Maui, Hawaiʻi, US", lat: 20.8, lon: -156, years: [2021,2022], frames: [], album: true },
  { id: "windward-oahu", name: "Windward Oʻahu", region: "Hawaiʻi, US", lat: 21.5, lon: -157.8, years: [2021], frames: [], album: true },
  { id: "pinehurst", name: "Pinehurst", region: "North Carolina, US", lat: 35.2, lon: -79.5, years: [2018,2019,2020], frames: [], album: true },
  { id: "kauai", name: "Kauaʻi", region: "Hawaiʻi, US", lat: 22.1, lon: -159.5, years: [2016], frames: [], album: true },
  { id: "santa-monica", name: "Santa Monica", region: "California, US", lat: 34, lon: -118.5, years: [2024], frames: [], album: true },
  { id: "claremont", name: "Claremont", region: "California, US", lat: 34.1, lon: -117.7, years: [2018,2020,2021,2022,2023,2024,2025], frames: [], album: true },
  { id: "capitola", name: "Capitola", region: "California, US", lat: 36.98, lon: -121.95, years: [2026], frames: [], album: true },
  { id: "berkeley", name: "Berkeley", region: "California, US", lat: 37.9, lon: -122.3, years: [2024], frames: [], album: true },
  { id: "urubamba", name: "Urubamba", region: "Peru", lat: -13.3, lon: -72.1, years: [2026], frames: [], album: true },
  { id: "la-jolla", name: "La Jolla", region: "California, US", lat: 32.85, lon: -117.27, years: [2016,2017,2018,2019,2020,2021,2022], frames: [], album: true },
  { id: "lahaina", name: "Lahaina", region: "Maui, Hawaiʻi, US", lat: 20.9, lon: -156.7, years: [2015,2018,2021,2022], frames: [], album: true },
  { id: "seogwipo", name: "Seogwipo", region: "South Korea", lat: 33.3, lon: 126.6, years: [2023], frames: [], album: true },
];

// Confirmed visits without a dated stop. Bounds frame the map (west, south, east, north)
// and do not identify a specific town or photo location.
export const visitedRegions = [
  { name: "New Jersey", region: "United States", bounds: [-75.6, 38.9, -73.9, 41.4] },
  { name: "Virginia", region: "United States", bounds: [-83.7, 36.5, -75.2, 39.5] },
  { name: "Washington, DC", region: "United States", district: "District of Columbia", bounds: [-77.13, 38.8, -76.92, 39.02] },
  { name: "Australia", bounds: [112.9, -43.7, 153.7, -10.6] },
  { name: "Cayman Islands", bounds: [-81.5, 19.2, -79.7, 19.8] },
  { name: "China", bounds: [73.5, 18, 135.1, 53.6] },
  { name: "France", bounds: [-5.2, 41.3, 9.6, 51.2] },
  { name: "Germany", bounds: [5.8, 47.2, 15.1, 55.1] },
  { name: "Italy", bounds: [6.6, 35.4, 18.6, 47.1] },
  { name: "Netherlands", bounds: [3.3, 50.7, 7.3, 53.6] },
  { name: "New Zealand", bounds: [166.4, -47.4, 178.6, -34.3] },
  { name: "Switzerland", bounds: [5.9, 45.8, 10.5, 47.9] },
  { name: "United Kingdom", alias: "UK", bounds: [-8.2, 49.9, 1.8, 60.9] },
];

// Each stop can cover more than one country. State-level pins use the state as their name.
export function regionsOf({ name, region = name, id, district }) {
  if (district) return { district: name, countries: [region] };
  if (region === "United States") return { state: name, countries: [region] };
  if (region.endsWith(", US")) {
    const state = region.includes("Hawaiʻi") ? "Hawaiʻi" : region.slice(0, -4);
    return { state, countries: ["United States"] };
  }
  return { countries: id === "singapore" ? ["Singapore"] : region.split(" / ") };
}

export function coverage(locations) {
  const states = new Set(), countries = new Set(), districts = new Set();
  for (const place of locations) {
    const region = regionsOf(place);
    if (region.state) states.add(region.state);
    if (region.district) districts.add(region.district);
    for (const country of region.countries) countries.add(country);
  }
  return { states: [...states].sort(), countries: [...countries].sort(), districts: [...districts].sort() };
}

export function project({ lat, lon }) {
  return [((lon + 180) % 360) / 3.6, (90 - lat) / 1.8];
}

export function findFrame(id) {
  for (const story of stories) {
    const photo = story.frames.find(frame => frame.id === id);
    if (photo) return { photo, story };
  }
}

// Distances are between public place centers. Related photos retain their actual city and date.
export function closestStories(place) {
  const rad = Math.PI/180;
  const options = places.filter(item => item.frames.length).map(location => {
    const lat = (location.lat-place.lat)*rad, lon = (location.lon-place.lon)*rad;
    const a = Math.sin(lat/2)**2 + Math.cos(place.lat*rad)*Math.cos(location.lat*rad)*Math.sin(lon/2)**2;
    const distance = 12742*Math.asin(Math.sqrt(Math.min(1,a)));
    return { location, distance, ...findFrame(location.frames[0]) };
  }).sort((a,b) => a.distance-b.distance);
  return options.slice(0,3);
}

export function postcardLink(photo, song) {
  return "./archive.html?postcard=frame-" + photo.id + "&song=" + song.id + "#postcard";
}

export function trackLink(song) {
  return "https://open.spotify.com/track/" + song.id;
}
