import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { User } from '../models/User';
import { Report, generateTrackingId } from '../models/Report';
import { Alert, Area, Assignment, Notification, StatusHistory, Verification } from '../models/others';

export const KARACHI_AREAS = [
  { name: 'North Nazimabad', slug: 'north-nazimabad', lat: 24.9425, lng: 67.0385, district: 'Karachi Central' },
  { name: 'Gulshan-e-Iqbal', slug: 'gulshan-e-iqbal', lat: 24.9215, lng: 67.0925, district: 'Karachi East' },
  { name: 'Federal B Area', slug: 'federal-b-area', lat: 24.9280, lng: 67.0620, district: 'Karachi Central' },
  { name: 'Saddar', slug: 'saddar', lat: 24.8568, lng: 67.0104, district: 'Karachi South' },
  { name: 'Clifton', slug: 'clifton', lat: 24.8138, lng: 67.0300, district: 'Karachi South' },
  { name: 'Korangi', slug: 'korangi', lat: 24.8450, lng: 67.1350, district: 'Korangi' },
  { name: 'Malir', slug: 'malir', lat: 24.8930, lng: 67.2050, district: 'Malir' },
  { name: 'Orangi Town', slug: 'orangi-town', lat: 24.9580, lng: 66.9850, district: 'Karachi West' },
];

export const DEMO_PASSWORD = 'RainRoute123!';

const DEMO_USERS = [
  { name: 'Muhammad Huzaifa', email: 'citizen@rainroute.pk', role: 'citizen', area: 'North Nazimabad', phone: '0300-1234567' },
  { name: 'Bilal Ahmed', email: 'volunteer@rainroute.pk', role: 'volunteer', area: 'Gulshan-e-Iqbal', phone: '0301-2345678' },
  { name: 'Inspector Raza', email: 'officer@rainroute.pk', role: 'field-officer', area: 'Federal B Area', phone: '0302-3456789' },
  { name: 'Muhammad Huzaifa', email: 'admin@rainroute.pk', role: 'admin', area: 'Saddar', phone: '0303-4567890' },
  { name: 'Huzaifa Admin', email: 'super@rainroute.pk', role: 'super-admin', area: 'Clifton', phone: '0304-5678901' },
] as const;

interface SeedReport {
  title: string; description: string; category: string; severity: string; roadCondition: string;
  area: string; address: string; lat: number; lng: number; status: string; img: string;
  reporter: number; hoursAgo: number; verifications: number;
}

const SEED_REPORTS: SeedReport[] = [
  { title: 'Severe waterlogging near Hyderi Market', description: 'Hyderi market ke samne pani bhara hua hai, ghutno tak pani hai aur choti gaariyan phans rahi hain. Please avoid this road.', category: 'waterlogging', severity: 'high', roadCondition: 'difficult', area: 'North Nazimabad', address: 'Hyderi Market, Block H', lat: 24.9432, lng: 67.0398, status: 'verified', img: 'waterlogging', reporter: 0, hoursAgo: 5, verifications: 4 },
  { title: 'Flooded underpass approach at NIPA', description: 'Water has accumulated near NIPA Chowrangi, traffic is crawling and motorcycles are stalling in deep water.', category: 'flooded-road', severity: 'critical', roadCondition: 'impassable', area: 'Gulshan-e-Iqbal', address: 'NIPA Chowrangi, University Road', lat: 24.9187, lng: 67.0955, status: 'assigned', img: 'flooded-road', reporter: 1, hoursAgo: 8, verifications: 6 },
  { title: 'Blocked drain causing street flooding', description: 'Block 13 mein nala band hai, barish ka pani galiyon mein khara hai aur gharon ke samne tak aa gaya hai.', category: 'blocked-drain', severity: 'moderate', roadCondition: 'slow', area: 'Federal B Area', address: 'Block 13, near Tahir Villa', lat: 24.9301, lng: 67.0642, status: 'in-progress', img: 'blocked-drain', reporter: 0, hoursAgo: 26, verifications: 3 },
  { title: 'Overflowing manhole on MA Jinnah Road', description: 'Khulla gatar overflow kar raha hai Saddar mein, ganda pani road par beh raha hai, badbu bhi bohat hai.', category: 'overflowing-manhole', severity: 'high', roadCondition: 'difficult', area: 'Saddar', address: 'MA Jinnah Road, near Empress Market', lat: 24.8575, lng: 67.0128, status: 'verified', img: 'sewerage', reporter: 1, hoursAgo: 12, verifications: 5 },
  { title: 'Standing water near Clifton Block 5', description: 'Moderate waterlogging after rain near Boat Basin, one lane is slow but passable for larger vehicles.', category: 'waterlogging', severity: 'moderate', roadCondition: 'slow', area: 'Clifton', address: 'Boat Basin, Block 5', lat: 24.8155, lng: 67.0320, status: 'pending', img: 'waterlogging', reporter: 0, hoursAgo: 3, verifications: 1 },
  { title: 'Sewerage overflow in Korangi Industrial Area', description: 'Sewerage line overflow near Sector 7-A, contaminated water on the road, workers crossing with difficulty.', category: 'sewerage-overflow', severity: 'high', roadCondition: 'difficult', area: 'Korangi', address: 'Sector 7-A, Korangi Industrial Area', lat: 24.8472, lng: 67.1375, status: 'verified', img: 'sewerage', reporter: 1, hoursAgo: 30, verifications: 4 },
  { title: 'Damaged drainage channel near Malir Halt', description: 'Drainage channel wall is broken and debris is blocking flow; water is spilling onto the service road.', category: 'damaged-drainage', severity: 'moderate', roadCondition: 'slow', area: 'Malir', address: 'Malir Halt, Shahrah-e-Faisal service road', lat: 24.8915, lng: 67.2025, status: 'pending', img: 'blocked-drain', reporter: 0, hoursAgo: 50, verifications: 2 },
  { title: 'Road submerged near Orangi Town Sector 11', description: 'Sector 11 ki main road par pani itna bhara hai ke rickshaw band ho rahe hain, log paidal bhi mushkil se guzar rahe hain.', category: 'flooded-road', severity: 'critical', roadCondition: 'impassable', area: 'Orangi Town', address: 'Sector 11, near Orangi Town office', lat: 24.9565, lng: 66.9872, status: 'verified', img: 'flooded-road', reporter: 1, hoursAgo: 7, verifications: 7 },
  { title: 'Water supply pipeline leakage', description: 'Pipeline leakage near Five Star Chowrangi wasting clean water and making the road slippery.', category: 'water-supply', severity: 'low', roadCondition: 'passable', area: 'North Nazimabad', address: 'Five Star Chowrangi', lat: 24.9388, lng: 67.0345, status: 'resolved', img: 'waterlogging', reporter: 0, hoursAgo: 96, verifications: 3 },
  { title: 'Choked drain at Gulshan Block 7', description: 'Nalay mein kachra phansa hua hai, pani road par aa raha hai. Drain needs urgent cleaning before more rain.', category: 'blocked-drain', severity: 'moderate', roadCondition: 'slow', area: 'Gulshan-e-Iqbal', address: 'Block 7, near Disco Bakery', lat: 24.9250, lng: 67.0900, status: 'pending', img: 'blocked-drain', reporter: 1, hoursAgo: 18, verifications: 2 },
  { title: 'Deep water at Sharae Pakistan underpass', description: 'Underpass ke neeche gehra pani khara hai, ek gaari phansi hui hai. Avoid completely until cleared.', category: 'flooded-road', severity: 'critical', roadCondition: 'impassable', area: 'Federal B Area', address: 'Sharae Pakistan underpass', lat: 24.9245, lng: 67.0580, status: 'assigned', img: 'flooded-road', reporter: 0, hoursAgo: 10, verifications: 8 },
  { title: 'Manhole cover missing near Regal Chowk', description: 'Open manhole without cover in standing water — extremely dangerous for motorcyclists, especially at night.', category: 'overflowing-manhole', severity: 'critical', roadCondition: 'difficult', area: 'Saddar', address: 'Regal Chowk', lat: 24.8540, lng: 67.0080, status: 'in-progress', img: 'sewerage', reporter: 1, hoursAgo: 40, verifications: 6 },
  { title: 'Minor waterlogging cleared at Sea View', description: 'Earlier standing water near Sea View has drained; road is now mostly clear with wet patches.', category: 'waterlogging', severity: 'low', roadCondition: 'passable', area: 'Clifton', address: 'Sea View Road', lat: 24.8080, lng: 67.0380, status: 'resolved', img: 'waterlogging', reporter: 0, hoursAgo: 140, verifications: 4 },
  { title: 'Old report: water near Malir City station', description: 'Reported two days ago; no recent confirmation, conditions may have changed. Treat as outdated until re-verified.', category: 'waterlogging', severity: 'moderate', roadCondition: 'unknown', area: 'Malir', address: 'Malir City station road', lat: 24.8955, lng: 67.2085, status: 'outdated', img: 'waterlogging', reporter: 1, hoursAgo: 180, verifications: 1 },
];

/** Seeds demo data if the DB is empty (or always upserts areas/demo users when SEED_DEMO=true). */
export const seedDemoData = async (force = false): Promise<{ seeded: boolean; reason: string }> => {
  // Keep the owner's demo accounts named correctly even on existing DBs.
  // Non-fatal: a read-only DB user must not take the whole API down.
  try {
    await User.updateMany(
      { email: { $in: ['citizen@rainroute.pk', 'admin@rainroute.pk'] } },
      { $set: { name: 'Muhammad Huzaifa' } },
    );
  } catch (err) {
    console.warn('[RainRoute] Demo user name sync skipped:', (err as Error).message);
  }
  const [userCount, reportCount] = await Promise.all([User.countDocuments(), Report.countDocuments()]);
  if (!force && userCount > 0 && reportCount > 0) {
    return { seeded: false, reason: 'database already has data' };
  }

  const base = env.publicBaseUrl || `http://localhost:${env.port}`;

  for (const a of KARACHI_AREAS) {
    await Area.updateOne(
      { slug: a.slug },
      { $set: { name: a.name, slug: a.slug, district: a.district, center: { type: 'Point', coordinates: [a.lng, a.lat] } } },
      { upsert: true },
    );
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users: InstanceType<typeof User>[] = [];
  for (const u of DEMO_USERS) {
    const user = await User.findOneAndUpdate(
      { email: u.email },
      { $setOnInsert: { ...u, passwordHash } },
      { upsert: true, new: true },
    );
    users.push(user);
  }
  const [citizen, volunteer, officer, admin] = users;
  const reporters = [citizen, volunteer];

  if (reportCount > 0 && !force) return { seeded: true, reason: 'areas/users ensured; reports already present' };
  if (force) {
    // Re-seeding demo content: remove only simulated reports and their traces.
    const simReports = await Report.find({ simulated: true }).select('_id').lean();
    const ids = simReports.map((r) => r._id);
    await Promise.all([
      Verification.deleteMany({ report: { $in: ids } }),
      Assignment.deleteMany({ report: { $in: ids } }),
      StatusHistory.deleteMany({ report: { $in: ids } }),
      Report.deleteMany({ simulated: true }),
      Alert.deleteMany({ simulated: true }),
    ]);
  }

  const created: InstanceType<typeof Report>[] = [];
  for (const s of SEED_REPORTS) {
    const createdAt = new Date(Date.now() - s.hoursAgo * 3600 * 1000);
    let trackingId = generateTrackingId();
    while (await Report.exists({ trackingId })) trackingId = generateTrackingId();
    const report = await Report.create({
      trackingId,
      user: reporters[s.reporter]._id,
      title: s.title,
      description: s.description,
      category: s.category,
      location: { type: 'Point', coordinates: [s.lng, s.lat] },
      address: s.address,
      area: s.area,
      imageUrl: `${base}/placeholders/${s.img}.svg`,
      severity: s.severity,
      roadCondition: s.roadCondition,
      verificationCount: 0,
      status: s.status,
      simulated: true,
      assignedOfficer: ['assigned', 'in-progress'].includes(s.status) ? officer._id : undefined,
      resolvedAt: s.status === 'resolved' ? new Date(createdAt.getTime() + 18 * 3600 * 1000) : undefined,
      createdAt,
      updatedAt: createdAt,
    });
    created.push(report);
    await StatusHistory.create({
      report: report._id, toStatus: 'pending', changedBy: reporters[s.reporter]._id,
      note: 'Simulated demo report created.', createdAt, updatedAt: createdAt,
    });
    if (s.status !== 'pending') {
      await StatusHistory.create({
        report: report._id, fromStatus: 'pending', toStatus: s.status, changedBy: admin._id,
        note: 'Simulated demo status.', createdAt: new Date(createdAt.getTime() + 3600 * 1000),
      });
    }
  }

  // Verifications: distribute confirm votes from demo users (unique per user+report).
  const voters = users;
  for (let i = 0; i < created.length; i++) {
    const report = created[i];
    const wanted = Math.min(SEED_REPORTS[i].verifications, voters.length);
    let confirms = 0;
    for (let v = 0; v < wanted; v++) {
      const voter = voters[(i + v) % voters.length];
      if (String(voter._id) === String(report.user)) continue;
      await Verification.updateOne(
        { user: voter._id, report: report._id },
        { $set: { decision: 'confirm', note: 'Simulated demo confirmation.' } },
        { upsert: true },
      );
      confirms++;
    }
    report.verificationCount = confirms;
    await report.save();
  }

  // Assignments for assigned / in-progress reports.
  for (const report of created) {
    if (['assigned', 'in-progress'].includes(report.status)) {
      await Assignment.create({
        report: report._id,
        officer: officer._id,
        assignedBy: admin._id,
        status: report.status === 'in-progress' ? 'in-progress' : 'assigned',
        note: 'Simulated demo assignment. Inspect and update status.',
        acceptedAt: report.status === 'in-progress' ? new Date() : undefined,
        startedAt: report.status === 'in-progress' ? new Date() : undefined,
      });
    }
  }

  await Alert.create([
    {
      title: 'Heavy rain advisory — North Nazimabad & Federal B Area',
      message: 'Simulated demo alert: multiple verified waterlogging reports. Avoid underpasses and low-lying roads; unreported areas are not automatically safe.',
      area: 'North Nazimabad', severity: 'high', isActive: true, simulated: true,
      createdBy: admin._id, expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
    },
    {
      title: 'Flooded road warning — Orangi Town',
      message: 'Simulated demo alert: Sector 11 main road reported impassable. Use alternative routes and check live reports before travelling.',
      area: 'Orangi Town', severity: 'critical', isActive: true, simulated: true,
      createdBy: admin._id, expiresAt: new Date(Date.now() + 12 * 3600 * 1000),
    },
  ]);

  await Notification.create([
    {
      user: citizen._id, type: 'report-verified', title: 'Your report was verified',
      message: `Report ${created[0].trackingId} (${created[0].title}) is now verified. (Simulated demo)`,
      report: created[0]._id,
    },
    {
      user: officer._id, type: 'assignment', title: 'New assignment',
      message: `You were assigned to ${created[1].trackingId}: ${created[1].title}. (Simulated demo)`,
      report: created[1]._id,
    },
    {
      user: admin._id, type: 'system', title: 'Demo data loaded',
      message: 'RainRoute Karachi demo data is simulated and clearly labeled. It is not real verified incident data.',
    },
  ]);

  return { seeded: true, reason: `seeded ${created.length} simulated reports, ${users.length} demo users, ${KARACHI_AREAS.length} areas` };
};
