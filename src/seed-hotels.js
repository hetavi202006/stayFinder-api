const db = require('./db');

// Clearly labelled sample inventory for demonstrating city and budget search.
// The NOT EXISTS check makes this safe to run on every deployment/restart.
const SAMPLE_HOTELS = [
  // Kanpur
  ['Demo Ganga View Hotel', 'Kanpur', 1800, 8, 4.1],
  ['Demo Mall Road Residency', 'Kanpur', 2400, 6, 4.3],
  ['Demo Blue World Suites', 'Kanpur', 3200, 5, 4.5],
  ['Demo Civil Lines Stay', 'Kanpur', 1500, 10, 3.9],
  ['Demo Riverside Inn', 'Kanpur', 2800, 4, 4.2],
  // Lucknow
  ['Demo Nawab Heritage Stay', 'Lucknow', 2200, 7, 4.4],
  ['Demo Gomti View Residency', 'Lucknow', 3000, 5, 4.5],
  ['Demo Hazratganj Comfort', 'Lucknow', 1600, 9, 4.0],
  ['Demo Awadh Palace Inn', 'Lucknow', 3800, 4, 4.7],
  ['Demo Phoenix City Rooms', 'Lucknow', 1900, 8, 4.1],
  // Delhi
  ['Demo Connaught Garden Hotel', 'Delhi', 4200, 6, 4.4],
  ['Demo Metro Park Residency', 'Delhi', 2600, 10, 4.1],
  ['Demo Old Delhi Haveli', 'Delhi', 1800, 5, 4.0],
  ['Demo Aerocity Business Stay', 'Delhi', 5200, 7, 4.6],
  ['Demo South City Suites', 'Delhi', 3400, 8, 4.3],
  // Mumbai
  ['Demo Marine Drive Rooms', 'Mumbai', 5500, 5, 4.6],
  ['Demo Bandra Bay Stay', 'Mumbai', 4200, 7, 4.4],
  ['Demo Andheri Comfort Inn', 'Mumbai', 2800, 10, 4.0],
  ['Demo Colaba Heritage House', 'Mumbai', 3600, 4, 4.3],
  ['Demo Powai Lake Residency', 'Mumbai', 4800, 6, 4.5],
  // Bengaluru
  ['Demo Garden City Suites', 'Bengaluru', 3200, 8, 4.3],
  ['Demo Indiranagar Stay', 'Bengaluru', 2700, 6, 4.2],
  ['Demo Whitefield Business Hotel', 'Bengaluru', 4500, 9, 4.5],
  ['Demo Cubbon Park Inn', 'Bengaluru', 2100, 5, 4.0],
  ['Demo Tech Park Residency', 'Bengaluru', 3800, 7, 4.4],
  // Hyderabad
  ['Demo Charminar Heritage Stay', 'Hyderabad', 1900, 5, 4.1],
  ['Demo Hitech City Suites', 'Hyderabad', 3600, 10, 4.5],
  ['Demo Hussain Sagar View', 'Hyderabad', 2900, 6, 4.3],
  ['Demo Banjara Comfort Hotel', 'Hyderabad', 4300, 7, 4.6],
  ['Demo Golconda Residency', 'Hyderabad', 2300, 8, 4.0],
  // Pune
  ['Demo Koregaon Park Rooms', 'Pune', 2800, 7, 4.3],
  ['Demo Deccan Residency', 'Pune', 1900, 8, 4.0],
  ['Demo Hinjewadi Suites', 'Pune', 3400, 9, 4.4],
  ['Demo Riverside Pune Inn', 'Pune', 2200, 5, 4.1],
  ['Demo Heritage Hill Stay', 'Pune', 4100, 4, 4.6],
  // Jaipur
  ['Demo Pink City Haveli', 'Jaipur', 2400, 7, 4.5],
  ['Demo Amber View Hotel', 'Jaipur', 3200, 6, 4.6],
  ['Demo Hawa Mahal Residency', 'Jaipur', 1700, 9, 4.1],
  ['Demo Royal Courtyard Inn', 'Jaipur', 4500, 5, 4.8],
  ['Demo Jal Mahal Comfort', 'Jaipur', 2100, 8, 4.2],
  // Goa
  ['Demo Palm Beach Resort', 'Goa', 3600, 8, 4.5],
  ['Demo Calangute Coast Stay', 'Goa', 2400, 10, 4.2],
  ['Demo Anjuna Garden Rooms', 'Goa', 1900, 6, 4.1],
  ['Demo Candolim Bay Suites', 'Goa', 5200, 5, 4.7],
  ['Demo Baga Sunset Inn', 'Goa', 2900, 7, 4.3],
  // Manali
  ['Demo Pine Valley Lodge', 'Manali', 2600, 6, 4.5],
  ['Demo Snow Peak Residency', 'Manali', 3800, 5, 4.7],
  ['Demo Old Manali Retreat', 'Manali', 1800, 8, 4.2],
  ['Demo Riverbend Mountain Stay', 'Manali', 3200, 4, 4.6],
  ['Demo Cedar Woods Inn', 'Manali', 2200, 7, 4.3],
  // Varanasi
  ['Demo Ghat View Homestay', 'Varanasi', 1500, 7, 4.4],
  ['Demo Kashi Heritage Inn', 'Varanasi', 2300, 6, 4.5],
  ['Demo Assi Riverside Rooms', 'Varanasi', 1800, 8, 4.2],
  ['Demo Temple Town Residency', 'Varanasi', 2800, 5, 4.6],
  ['Demo Sarnath Garden Stay', 'Varanasi', 1300, 9, 4.0],
  // Agra
  ['Demo Taj View Residency', 'Agra', 2600, 7, 4.5],
  ['Demo Mughal Courtyard Hotel', 'Agra', 3400, 5, 4.6],
  ['Demo Fatehabad Road Inn', 'Agra', 1900, 9, 4.1],
  ['Demo Yamuna Garden Stay', 'Agra', 1600, 6, 4.0],
  ['Demo Marble Arch Suites', 'Agra', 4200, 4, 4.7],
  // Noida
  ['Demo Sector 18 Business Stay', 'Noida', 2800, 8, 4.2],
  ['Demo Noida City Suites', 'Noida', 3600, 7, 4.4],
  ['Demo Botanical Garden Inn', 'Noida', 2100, 6, 4.1],
  ['Demo Expressway Residency', 'Noida', 3200, 9, 4.3],
  ['Demo Film City Rooms', 'Noida', 2400, 5, 4.0],
  // Chennai
  ['Demo Marina Bay Hotel', 'Chennai', 3000, 8, 4.3],
  ['Demo T Nagar Residency', 'Chennai', 2200, 7, 4.1],
  ['Demo OMR Business Suites', 'Chennai', 3800, 9, 4.5],
  ['Demo Mahabalipuram Road Inn', 'Chennai', 1900, 5, 4.0],
  ['Demo ECR Coastal Stay', 'Chennai', 4500, 6, 4.6],
  // Kolkata
  ['Demo Victoria Garden Hotel', 'Kolkata', 2600, 7, 4.4],
  ['Demo Park Street Residency', 'Kolkata', 3400, 8, 4.5],
  ['Demo Howrah Riverside Inn', 'Kolkata', 1700, 6, 4.0],
  ['Demo Salt Lake Comfort Stay', 'Kolkata', 2300, 9, 4.2],
  ['Demo New Town Suites', 'Kolkata', 3900, 5, 4.6],
];

async function seedDemoHotels() {
  const client = await db.getClient();
  let inserted = 0;

  try {
    await client.query('BEGIN');
    for (const [name, city, price, rooms, rating] of SAMPLE_HOTELS) {
      const result = await client.query(
        `INSERT INTO hotels (name, city, price_per_night, total_rooms, rating)
         SELECT $1, $2, $3, $4, $5
         WHERE NOT EXISTS (
           SELECT 1 FROM hotels
           WHERE LOWER(BTRIM(name)) = LOWER($1)
             AND LOWER(BTRIM(city)) = LOWER($2)
         )`,
        [name, city, price, rooms, rating]
      );
      inserted += result.rowCount;
    }
    await client.query('COMMIT');
    console.log(`Sample hotel seed complete: ${inserted} new listings added; existing listings preserved.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = seedDemoHotels;
