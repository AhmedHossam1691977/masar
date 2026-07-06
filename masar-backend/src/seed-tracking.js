import { User, Route, RoutePoint, DelegateLocation } from "../database/models/index.js";
import { sequelize } from "../database/config/database.js";

async function main() {
  await sequelize.authenticate();
  console.log("Database connected.");
  const user = await User.findOne({ where: { email: "ah1691977@gmail.com" } });
  if (!user) {
    console.error("User ah1691977@gmail.com not found!");
    process.exit(1);
  }
  console.log(`Found user: ${user.name} (ID: ${user.id})`);

  // Clear existing tracking history for this user to make it clean
  await DelegateLocation.destroy({ where: { delegateId: user.id } });
  await Route.destroy({ where: { delegateId: user.id } });

  // Coordinates representing a Cairo route: Citadel -> Tahrir -> Khan el-Khalili -> Cairo Tower
  const coords = [
    { lat: 30.0299, lng: 31.2611 },
    { lat: 30.0444, lng: 31.2357 },
    { lat: 30.0478, lng: 31.2622 },
    { lat: 30.0459, lng: 31.2243 },
  ];

  const points = [];
  const delegateLocations = [];
  let seq = 1;
  const now = new Date();

  for (let i = 0; i < coords.length - 1; i++) {
    const start = coords[i];
    const end = coords[i + 1];
    const steps = 30; // 30 points between key points to draw a clean smooth path

    for (let s = 0; s <= steps; s++) {
      const fraction = s / steps;
      const lat = start.lat + (end.lat - start.lat) * fraction;
      const lng = start.lng + (end.lng - start.lng) * fraction;
      const recordedAt = new Date(now.getTime() - (coords.length - 1 - i) * 3600000 + s * 60000);

      points.push({
        latitude: lat,
        longitude: lng,
        accuracy: 10,
        speed: 15,
        batteryLevel: 85,
        sequence: seq,
        sequenceNo: seq,
        recordedAt
      });

      delegateLocations.push({
        delegateId: user.id,
        latitude: lat,
        longitude: lng,
        accuracy: 10,
        speed: 15,
        batteryLevel: 85,
        recordedAt
      });

      seq++;
    }
  }

  // Create Route
  const route = await Route.create({
    delegateId: user.id,
    userId: user.id,
    vehicleId: 1, // associate with dummy vehicle
    startedAt: points[0].recordedAt,
    startTime: points[0].recordedAt,
    endedAt: points[points.length - 1].recordedAt,
    endTime: points[points.length - 1].recordedAt,
    startLat: coords[0].lat,
    startLng: coords[0].lng,
    endLat: coords[coords.length - 1].lat,
    endLng: coords[coords.length - 1].lng,
    distanceKm: 12.50,
    totalDistanceKm: 12.50,
    status: "completed"
  });

  // Create RoutePoints
  const pointsPayload = points.map(p => ({
    ...p,
    routeId: route.id
  }));
  await RoutePoint.bulkCreate(pointsPayload);
  console.log(`Created route ID: ${route.id} with ${pointsPayload.length} points.`);

  // Create DelegateLocations (for current day history)
  await DelegateLocation.bulkCreate(delegateLocations);
  console.log(`Created ${delegateLocations.length} delegate location points for day map.`);

  console.log("Seeding tracking history completed successfully!");
  process.exit(0);
}

main().catch(err => {
  console.error("Seeding error:", err);
  process.exit(1);
});
