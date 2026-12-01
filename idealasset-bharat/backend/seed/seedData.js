require("../config/loadEnv")();
const { connectDatabase, closeDatabase } = require("../config/db");
const User = require("../models/User");
const Institution = require("../models/Institution");
const Asset = require("../models/Asset");
const Booking = require("../models/Booking");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

const SEED_PASSWORD = process.env.SEED_DEMO_PASSWORD || "DemoPass@123";

const SAMPLE_ASSETS = [
  {
    title: "CBSE Model School Classroom",
    category: "Classroom",
    description:
      "Spacious smart classroom equipped with whiteboard, projector, air conditioning, and seating for up to 45 learners. Ideal for workshops, coaching batches, and community seminars.",
    facilities: ["Projector", "AC", "Whiteboard", "Wi-Fi", "45 Seats"],
    capacity: 45,
    location: {
      address: "Plot 18, Sector 45",
      area: "Sector 45",
      city: "Gurgaon",
      state: "Haryana",
      pincode: "122003",
      displayLocation: "Sector 45, Gurgaon",
    },
    pricing: { amount: 400, unit: "hour", serviceFee: 50, discount: 0 },
    bookingConditions: {
      minDuration: 1,
      maxDuration: 12,
      operatingHours: "2:00 PM - 9:00 PM",
      rules: ["No food inside classroom", "Leave desks arranged after use"],
    },
    images: ["/classroom.jpg"],
    availabilityStatus: "Available Now",
    rating: 4.7,
    reviewCount: 64,
  },
  {
    title: "Delhi Urban Public Library Hall",
    category: "Library",
    description:
      "Quiet institutional reading hall with study desks, high-speed internet, power outlets at every seat, and reference archive access.",
    facilities: ["High-Speed Wi-Fi", "Power Backup", "AC", "Reading Desks"],
    capacity: 60,
    location: {
      address: "14 Institutional Block, Sector 14",
      area: "Sector 14",
      city: "Gurgaon",
      state: "Haryana",
      pincode: "122001",
      displayLocation: "Sector 14, Gurgaon",
    },
    pricing: { amount: 600, unit: "hour", serviceFee: 50, discount: 0 },
    bookingConditions: {
      minDuration: 1,
      maxDuration: 8,
      operatingHours: "8:00 AM - 8:00 PM",
      rules: ["Maintain silence in reading zones"],
    },
    images: ["/library.jpg"],
    availabilityStatus: "Available Now",
    rating: 4.8,
    reviewCount: 92,
  },
  {
    title: "AID Delhi Science Lab",
    category: "Science Lab",
    description:
      "Fully equipped physics, chemistry, and biology practical laboratory with safety hoods, lab benches, microscopes, and certified lab assistant support.",
    facilities: ["Lab Benches", "Fume Hood", "Microscopes", "First Aid", "Safety Gear"],
    capacity: 35,
    location: {
      address: "Sohna Road Campus",
      area: "Sohna Road",
      city: "Gurgaon",
      state: "Haryana",
      pincode: "122018",
      displayLocation: "Sohna Road, Gurgaon",
    },
    pricing: { amount: 500, unit: "hour", serviceFee: 100, discount: 0 },
    bookingConditions: {
      minDuration: 2,
      maxDuration: 8,
      operatingHours: "9:00 AM - 6:00 PM",
      rules: ["Lab coats required", "Instructor supervision mandatory"],
    },
    images: ["/science-lab.jpg"],
    availabilityStatus: "Available Now",
    rating: 4.9,
    reviewCount: 112,
  },
  {
    title: "DU North Campus College Auditorium",
    category: "Auditorium",
    description:
      "200-seat institutional auditorium featuring acoustic paneling, stage lighting, 4K projection, and full PA microphone setup.",
    facilities: ["200 Seats", "PA System", "Stage Lighting", "4K Projector", "Green Room"],
    capacity: 200,
    location: {
      address: "University Enclave, North Campus",
      area: "North Campus",
      city: "Delhi",
      state: "Delhi",
      pincode: "110007",
      displayLocation: "North Campus, Delhi",
    },
    pricing: { amount: 8000, unit: "day", serviceFee: 500, discount: 400 },
    bookingConditions: {
      minDuration: 1,
      maxDuration: 5,
      operatingHours: "8:00 AM - 9:00 PM",
      rules: ["Submit event schedule 24h in advance"],
    },
    images: ["/auditorium.jpg"],
    availabilityStatus: "Available Now",
    rating: 4.8,
    reviewCount: 128,
  },
  {
    title: "Ideal Sports Ground",
    category: "Sports Ground",
    description:
      "Maintained multi-sport turf and athletics ground with floodlights, changing rooms, and drinking water stations for tournaments and evening coaching.",
    facilities: ["Floodlights", "Changing Rooms", "Drinking Water", "Parking"],
    capacity: 150,
    location: {
      address: "MG Road Institutional Complex",
      area: "MG Road",
      city: "Gurgaon",
      state: "Haryana",
      pincode: "122002",
      displayLocation: "MG Road, Gurgaon",
    },
    pricing: { amount: 800, unit: "hour", serviceFee: 100, discount: 0 },
    bookingConditions: {
      minDuration: 1,
      maxDuration: 10,
      operatingHours: "6:00 AM - 10:00 PM",
      rules: ["Non-marking sports footwear only"],
    },
    images: ["/sports-ground.jpg"],
    availabilityStatus: "Available Now",
    rating: 4.6,
    reviewCount: 74,
  },
  {
    title: "Rajendra Nagar Conference Hall",
    category: "Conference Hall",
    description:
      "Executive institutional seminar and boardroom hall with video conferencing hardware, podium, and high-speed fiber internet.",
    facilities: ["Video Conferencing", "AC", "Podium", "Wi-Fi", "50 Seats"],
    capacity: 50,
    location: {
      address: "Sector 10 Institutional Area",
      area: "Sector 10",
      city: "Gurgaon",
      state: "Haryana",
      pincode: "122001",
      displayLocation: "Sector 10, Gurgaon",
    },
    pricing: { amount: 4500, unit: "day", serviceFee: 300, discount: 200 },
    bookingConditions: {
      minDuration: 1,
      maxDuration: 7,
      operatingHours: "8:00 AM - 8:00 PM",
      rules: ["Catering restricted to designated lobby"],
    },
    images: ["/conference-hall.jpg"],
    availabilityStatus: "Available Now",
    rating: 4.8,
    reviewCount: 53,
  },
  {
    title: "Jawahar Navodaya Vidyalaya Community Hall",
    category: "Community Hall",
    description:
      "Large multi-purpose community hall suited for civic town halls, skill workshops, cultural programs, and NGO gatherings.",
    facilities: ["Stage", "Sound System", "Seating for 120", "Parking"],
    capacity: 120,
    location: {
      address: "Sector 62 Institutional Zone",
      area: "Sector 62",
      city: "Noida",
      state: "Uttar Pradesh",
      pincode: "201309",
      displayLocation: "Sector 62, Noida",
    },
    pricing: { amount: 5500, unit: "day", serviceFee: 400, discount: 300 },
    bookingConditions: {
      minDuration: 1,
      maxDuration: 5,
      operatingHours: "8:00 AM - 9:00 PM",
      rules: ["Prior identity verification required"],
    },
    images: ["https://images.unsplash.com/photo-1562774053-701939374585?w=800&q=80&fit=crop"],
    availabilityStatus: "Available Now",
    rating: 4.7,
    reviewCount: 41,
  },
  {
    title: "Honda EU2200i Portable Generator",
    category: "Generators",
    description:
      "Quiet inverter backup power unit maintained by our technical institute depot for outdoor events and field operations.",
    facilities: ["2200W Output", "Inverter Clean Power", "Low Noise"],
    capacity: 1,
    location: {
      address: "Tech District Depot",
      area: "Tech District",
      city: "Delhi",
      state: "Delhi",
      pincode: "110020",
      displayLocation: "Tech District, Delhi",
    },
    pricing: { amount: 1800, unit: "day", serviceFee: 200, discount: 100 },
    bookingConditions: {
      minDuration: 1,
      maxDuration: 14,
      operatingHours: "8:00 AM - 8:00 PM",
      rules: ["Return with full fuel tank"],
    },
    images: ["/conference-hall.jpg"],
    availabilityStatus: "Available Now",
    rating: 4.9,
    reviewCount: 38,
  },
];

async function runSeed() {
  await connectDatabase();

  let institutionUser = await User.findOne({ email: "institution@idealasset.in" });
  if (!institutionUser) {
    institutionUser = await User.create({
      name: "Ramesh Kumar Sharma",
      email: "institution@idealasset.in",
      phone: "9810000001",
      password: SEED_PASSWORD,
      role: "institution",
      verified: true,
    });
  }

  let demoUser = await User.findOne({ email: "user@idealasset.in" });
  if (!demoUser) {
    demoUser = await User.create({
      name: "Anshika Rathi",
      email: "user@idealasset.in",
      phone: "9810000002",
      password: SEED_PASSWORD,
      role: "user",
      verified: true,
      savedLocations: [
        { name: "Gurgaon Sector 14", image: "/library.jpg" },
        { name: "DU North Campus", image: "/auditorium.jpg" },
      ],
    });
  }

  let institution = await Institution.findOne({ owner: institutionUser._id });
  if (!institution) {
    institution = await Institution.create({
      owner: institutionUser._id,
      name: "Bharat Institutional Commons",
      type: "College",
      email: "institution@idealasset.in",
      phone: "9810000001",
      address: {
        street: "Institutional Area",
        area: "Sector 14",
        city: "Gurgaon",
        state: "Haryana",
        pincode: "122001",
      },
      description:
        "Verified educational and civic institution sharing underutilized classrooms, labs, auditoriums, and sports facilities.",
      verificationStatus: "verified",
      verifiedAt: new Date(),
      rating: 4.9,
      totalRentals: 42,
    });
  }

  const createdAssets = [];
  for (const item of SAMPLE_ASSETS) {
    let asset = await Asset.findOne({ title: item.title, institution: institution._id });
    if (!asset) {
      asset = await Asset.create({
        ...item,
        institution: institution._id,
        owner: institutionUser._id,
      });
    }
    createdAssets.push(asset);
  }

  const existingBookingCount = await Booking.countDocuments({ user: demoUser._id });
  if (existingBookingCount === 0 && createdAssets.length >= 3) {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const tomorrowEnd = new Date(tomorrow.getTime() + 4 * 60 * 60 * 1000);

    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const nextWeekEnd = new Date(nextWeek.getTime() + 24 * 60 * 60 * 1000);

    await Booking.create([
      {
        asset: createdAssets[0]._id,
        user: demoUser._id,
        institution: institution._id,
        startDate: tomorrow,
        endDate: tomorrowEnd,
        durationCount: 4,
        durationUnit: "hour",
        purpose: "Weekend community coding workshop",
        attendees: 30,
        pricingSnapshot: {
          unitRate: 400,
          durationCount: 4,
          subtotal: 1600,
          serviceFee: 50,
          discount: 0,
          totalAmount: 1650,
        },
        status: "pending",
        paymentStatus: "held",
      },
      {
        asset: createdAssets[3]._id,
        user: demoUser._id,
        institution: institution._id,
        startDate: nextWeek,
        endDate: nextWeekEnd,
        durationCount: 1,
        durationUnit: "day",
        purpose: "Annual student science symposium",
        attendees: 150,
        pricingSnapshot: {
          unitRate: 8000,
          durationCount: 1,
          subtotal: 8000,
          serviceFee: 500,
          discount: 400,
          totalAmount: 8100,
        },
        status: "approved",
        paymentStatus: "held",
        reviewedBy: institutionUser._id,
        reviewedAt: new Date(),
      },
    ]);
  }

  const existingConversationCount = await Conversation.countDocuments({
    participants: { $all: [demoUser._id, institutionUser._id] },
  });
  if (existingConversationCount === 0 && createdAssets.length >= 4) {
    const firstBooking = await Booking.findOne({ user: demoUser._id }).sort({ createdAt: 1 });
    const conv = await Conversation.create({
      participants: [demoUser._id, institutionUser._id],
      asset: createdAssets[3]._id,
      booking: firstBooking ? firstBooking._id : null,
      lastMessageText: "Yes, the auditorium includes the PA system and 4K projector.",
      lastMessageAt: new Date(),
      unreadCounts: [
        { user: demoUser._id, count: 1 },
        { user: institutionUser._id, count: 0 },
      ],
    });
    await Message.create([
      {
        conversation: conv._id,
        sender: demoUser._id,
        text: "Namaste! Is the projector and PA system included with the DU North Campus College Auditorium booking?",
        readBy: [demoUser._id, institutionUser._id],
      },
      {
        conversation: conv._id,
        sender: institutionUser._id,
        text: "Yes, the auditorium includes the PA system and 4K projector.",
        readBy: [institutionUser._id],
      },
    ]);
  }

  console.log(`Seed complete: ${createdAssets.length} assets available.`);
  await closeDatabase();
}

runSeed().catch(async (error) => {
  console.error("Seed failed:", error.message);
  await closeDatabase();
  process.exit(1);
});
