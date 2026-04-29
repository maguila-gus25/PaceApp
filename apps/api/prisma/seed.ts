import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "gustavo@paceapp.dev" },
    update: {},
    create: {
      email: "gustavo@paceapp.dev",
      name: "Gustavo Ramos",
      bio: "Runner em desenvolvimento.",
      totalRuns: 2,
      totalDistanceM: 12340,
    },
  });

  await prisma.run.deleteMany({
    where: { userId: user.id },
  });

  const run1 = await prisma.run.create({
    data: {
      userId: user.id,
      startedAt: new Date("2026-04-20T07:00:00.000Z"),
      finishedAt: new Date("2026-04-20T07:32:00.000Z"),
      durationSeconds: 1920,
      distanceMeters: 5500,
      avgPaceSecPerKm: 349,
      maxPaceSecPerKm: 375,
      minPaceSecPerKm: 332,
      elevationGainM: 42.5,
      routePolyline: [
        { lat: -27.5945, lng: -48.5477, timestamp: 1713596400 },
        { lat: -27.5951, lng: -48.5463, timestamp: 1713596520 },
      ],
      startLat: -27.5945,
      startLng: -48.5477,
      endLat: -27.5951,
      endLng: -48.5463,
      splits: {
        create: [
          { kmNumber: 1, paceSecPerKm: 355, durationSec: 355, elevationChange: 8 },
          { kmNumber: 2, paceSecPerKm: 352, durationSec: 352, elevationChange: 6 },
          { kmNumber: 3, paceSecPerKm: 348, durationSec: 348, elevationChange: -2 },
          { kmNumber: 4, paceSecPerKm: 345, durationSec: 345, elevationChange: -5 },
          { kmNumber: 5, paceSecPerKm: 342, durationSec: 342, elevationChange: 3 },
        ],
      },
    },
  });

  await prisma.run.create({
    data: {
      userId: user.id,
      startedAt: new Date("2026-04-24T07:10:00.000Z"),
      finishedAt: new Date("2026-04-24T07:50:40.000Z"),
      durationSeconds: 2440,
      distanceMeters: 6840,
      avgPaceSecPerKm: 356,
      maxPaceSecPerKm: 390,
      minPaceSecPerKm: 340,
      elevationGainM: 57.2,
      routePolyline: [
        { lat: -27.5961, lng: -48.5524, timestamp: 1713942600 },
        { lat: -27.5978, lng: -48.5509, timestamp: 1713942780 },
      ],
      startLat: -27.5961,
      startLng: -48.5524,
      endLat: -27.5978,
      endLng: -48.5509,
      splits: {
        create: [
          { kmNumber: 1, paceSecPerKm: 362, durationSec: 362, elevationChange: 7 },
          { kmNumber: 2, paceSecPerKm: 360, durationSec: 360, elevationChange: 9 },
          { kmNumber: 3, paceSecPerKm: 358, durationSec: 358, elevationChange: 4 },
          { kmNumber: 4, paceSecPerKm: 354, durationSec: 354, elevationChange: -1 },
          { kmNumber: 5, paceSecPerKm: 350, durationSec: 350, elevationChange: -3 },
          { kmNumber: 6, paceSecPerKm: 347, durationSec: 347, elevationChange: 2 },
        ],
      },
    },
  });

  console.log(`Seed finalizado. Usuario: ${user.email}. Corrida exemplo: ${run1.id}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
