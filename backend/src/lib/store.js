import fs from 'fs';
import path from 'path';

const dbPath = path.resolve(process.cwd(), '../data/db.json');

const defaultDb = {
  users: [
    {
      id: 1,
      name: 'Болд-Эрдэнэ Д.',
      email: 'bold@example.mn',
      phone: '99112233',
      password: '123456',
      badge: '⭐ Premium гишүүн',
      isDark: true,
      mapLayer: 'std',
      unreadCount: 3,
      selectedPayMethod: 1,
      selectedTopupAmount: 5000,
      selectedTopupMethod: 1
    }
  ],
  wallets: [{ userId: 1, balance: 12500 }],
  vehicles: [
    { id: 1, userId: 1, plate: '1234 АА', name: 'Toyota Camry 2020 · Цагаан', isDefault: true },
    { id: 2, userId: 1, plate: '5678 ВВ', name: 'Lexus RX 2019 · Хар', isDefault: false }
  ],
  sessions: [],
  history: [
    { id: 1, userId: 1, name: 'Сансар Plaza', date: '2025-03-15  14:30', duration: '2ц 30мин', amount: '₮1,250', status: 'paid' },
    { id: 2, userId: 1, name: 'Цэнтрал тауэр', date: '2025-03-14  09:00', duration: '1ц 15мин', amount: '₮750', status: 'paid' },
    { id: 3, userId: 1, name: 'Гандан авто', date: '2025-03-12  18:45', duration: '45 мин', amount: '₮225', status: 'paid' },
    { id: 4, userId: 1, name: 'Сансар Plaza', date: '2025-03-10  11:00', duration: '3ц', amount: '₮1,800', status: 'paid' },
    { id: 5, userId: 1, name: 'State Dept.', date: '2025-03-08  16:20', duration: '—', amount: '₮0', status: 'cancelled' }
  ]
};

function ensureDb(){
  const dir = path.dirname(dbPath);
  if(!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if(!fs.existsSync(dbPath)) fs.writeFileSync(dbPath, JSON.stringify(defaultDb, null, 2), 'utf-8');
}
export function readDb(){
  ensureDb();
  return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
}
export function writeDb(db){
  ensureDb();
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
}
export function nextId(items){
  return items.length ? Math.max(...items.map(i => Number(i.id) || 0)) + 1 : 1;
}
export function findUserByEmail(email){
  const db = readDb();
  return db.users.find(u => u.email.toLowerCase() === String(email).toLowerCase()) || null;
}
export function userFromToken(authHeader){
  const token = String(authHeader || '').replace(/^Bearer\s+/i,'');
  if(!token.startsWith('demo|')) return null;
  const email = token.slice(5);
  return findUserByEmail(email);
}
export function money(n){ return '₮' + Number(n || 0).toLocaleString('en-US'); }
export function formatDuration(totalSeconds){
  const hrs=Math.floor(totalSeconds/3600);
  const mins=Math.floor((totalSeconds%3600)/60);
  if(hrs>0 && mins>0) return `${hrs}ц ${mins}мин`;
  if(hrs>0) return `${hrs}ц`;
  return `${mins||0} мин`;
}
export function baseAmount(totalSeconds, pricePerHour){
  const minutes = Math.max(15, Math.ceil(totalSeconds/60));
  return Math.ceil((Number(pricePerHour || 500) / 60) * minutes);
}
export function buildAppState(userId){
  const db = readDb();
  const user = db.users.find(u => u.id === userId);
  const wallet = db.wallets.find(w => w.userId === userId);
  const vehicles = db.vehicles.filter(v => v.userId === userId);
  const activeSession = db.sessions.find(s => s.userId === userId) || null;
  const historyData = db.history.filter(h => h.userId === userId).sort((a,b) => Number(b.id)-Number(a.id));
  const selectedVehicle = vehicles.find(v => v.isDefault) || vehicles[0] || null;

  return {
    walletBalance: wallet?.balance || 0,
    selectedPayMethod: user?.selectedPayMethod || 1,
    isDark: !!user?.isDark,
    selectedTopupAmount: user?.selectedTopupAmount || 5000,
    selectedTopupMethod: user?.selectedTopupMethod || 1,
    mapLayer: user?.mapLayer || 'std',
    unreadCount: user?.unreadCount || 0,
    selectedVehicleId: selectedVehicle?.id || null,
    userProfile: {
      name: user?.name || 'Хэрэглэгч',
      email: user?.email || 'email@example.mn',
      badge: user?.badge || '⭐ Premium гишүүн'
    },
    vehicles,
    historyData,
    activeSession
  };
}
