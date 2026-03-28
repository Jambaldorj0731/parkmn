import express from 'express';
import { userFromToken, buildAppState, readDb, writeDb, nextId, money, baseAmount, formatDuration } from '../lib/store.js';

export const appRouter = express.Router();

appRouter.use((req,res,next)=>{
  const user = userFromToken(req.headers.authorization);
  if(!user) return res.status(401).json({ message: 'Unauthorized' });
  req.user = user;
  next();
});

appRouter.get('/app-state', (req,res)=>{
  res.json(buildAppState(req.user.id));
});

appRouter.put('/settings', (req,res)=>{
  const db = readDb();
  const user = db.users.find(u => u.id === req.user.id);
  if(!user) return res.status(404).json({ message: 'User not found' });
  const { isDark, mapLayer, selectedPayMethod, selectedTopupAmount, selectedTopupMethod } = req.body || {};
  if(typeof isDark === 'boolean') user.isDark = isDark;
  if(typeof mapLayer === 'string') user.mapLayer = mapLayer;
  if(typeof selectedPayMethod === 'number') user.selectedPayMethod = selectedPayMethod;
  if(typeof selectedTopupAmount === 'number') user.selectedTopupAmount = selectedTopupAmount;
  if(typeof selectedTopupMethod === 'number') user.selectedTopupMethod = selectedTopupMethod;
  writeDb(db);
  res.json({ ok: true });
});

appRouter.put('/profile', (req,res)=>{
  const db = readDb();
  const user = db.users.find(u => u.id === req.user.id);
  if(!user) return res.status(404).json({ message: 'User not found' });
  const { name, email, badge } = req.body || {};
  if(!name || !email) return res.status(400).json({ message: 'Нэр ба имэйл шаардлагатай.' });
  user.name = name;
  user.email = email;
  if(badge) user.badge = badge;
  writeDb(db);
  res.json({ userProfile: { name: user.name, email: user.email, badge: user.badge } });
});

appRouter.post('/vehicles', (req,res)=>{
  const db = readDb();
  const { plate, name } = req.body || {};
  if(!plate || !name) return res.status(400).json({ message: 'Дугаар ба нэр шаардлагатай.' });
  const userVehicles = db.vehicles.filter(v => v.userId === req.user.id);
  const vehicle = { id: nextId(db.vehicles), userId: req.user.id, plate, name, isDefault: userVehicles.length === 0 };
  db.vehicles.unshift(vehicle);
  writeDb(db);
  const vehicles = db.vehicles.filter(v => v.userId === req.user.id);
  const selectedVehicleId = (vehicles.find(v => v.isDefault) || vehicles[0] || {}).id || null;
  res.status(201).json({ vehicles, selectedVehicleId });
});

appRouter.put('/vehicles/default', (req,res)=>{
  const db = readDb();
  const { id } = req.body || {};
  const target = db.vehicles.find(v => v.userId === req.user.id && Number(v.id) === Number(id));
  if(!target) return res.status(404).json({ message: 'Машин олдсонгүй.' });
  db.vehicles.forEach(v => {
    if(v.userId === req.user.id) v.isDefault = Number(v.id) === Number(id);
  });
  writeDb(db);
  const vehicles = db.vehicles.filter(v => v.userId === req.user.id);
  res.json({ vehicles, selectedVehicleId: Number(id) });
});

appRouter.post('/wallet/topup', (req,res)=>{
  const db = readDb();
  const wallet = db.wallets.find(w => w.userId === req.user.id);
  const { amount, method } = req.body || {};
  if(!wallet) return res.status(404).json({ message: 'Wallet not found' });
  const topup = Number(amount || 0);
  if(topup <= 0) return res.status(400).json({ message: 'Дүн буруу байна.' });
  wallet.balance += topup;
  const user = db.users.find(u => u.id === req.user.id);
  if(user) user.selectedTopupMethod = Number(method || user.selectedTopupMethod || 1);
  writeDb(db);
  res.json({ walletBalance: wallet.balance });
});

appRouter.post('/session/start', (req,res)=>{
  const db = readDb();
  const existing = db.sessions.find(s => s.userId === req.user.id);
  if(existing) return res.status(400).json({ message: 'Идэвхтэй зогсоол аль хэдийн байна.' });

  const { name, addr, pricePerHour, slot, vehicleId } = req.body || {};
  const vehicles = db.vehicles.filter(v => v.userId === req.user.id);
  const vehicle = vehicles.find(v => Number(v.id) === Number(vehicleId)) || vehicles.find(v => v.isDefault) || vehicles[0];
  const activeSession = {
    name: name || 'Parking',
    addr: addr || 'УБ',
    pricePerHour: Number(pricePerHour || 500),
    slot: slot || 'A-01',
    startTime: new Date().toISOString(),
    vehicleId: vehicle?.id || null,
    vehiclePlate: vehicle?.plate || '—',
    userId: req.user.id
  };
  db.sessions.push(activeSession);
  db.history.unshift({
    id: nextId(db.history),
    userId: req.user.id,
    name: activeSession.name,
    date: new Date().toLocaleString('mn-MN'),
    duration: 'Явж байна',
    amount: '₮0',
    status: 'active'
  });
  writeDb(db);
  res.status(201).json({ activeSession, historyData: db.history.filter(h => h.userId === req.user.id) });
});

appRouter.post('/session/stop', (req,res)=>{
  const db = readDb();
  const sessionIdx = db.sessions.findIndex(s => s.userId === req.user.id);
  if(sessionIdx < 0) return res.status(400).json({ message: 'Идэвхтэй зогсоол байхгүй.' });
  const session = db.sessions[sessionIdx];
  const wallet = db.wallets.find(w => w.userId === req.user.id);
  const totalSeconds = Math.max(0, Math.floor((Date.now() - new Date(session.startTime).getTime())/1000));
  const base = baseAmount(totalSeconds, session.pricePerHour);
  const total = base + 150 + Math.floor(base * 0.1);
  if(!wallet || wallet.balance < total) return res.status(400).json({ message: 'Хэтэвчний үлдэгдэл хүрэлцэхгүй байна!' });

  wallet.balance -= total;
  const activeHist = db.history.find(h => h.userId === req.user.id && h.status === 'active');
  if(activeHist){
    activeHist.status = 'paid';
    activeHist.amount = money(total);
    activeHist.duration = formatDuration(totalSeconds);
    activeHist.date = new Date().toLocaleString('mn-MN');
  }
  db.sessions.splice(sessionIdx,1);
  writeDb(db);
  res.json({ walletBalance: wallet.balance, historyData: db.history.filter(h => h.userId === req.user.id) });
});

appRouter.post('/session/cancel', (req,res)=>{
  const db = readDb();
  const sessionIdx = db.sessions.findIndex(s => s.userId === req.user.id);
  if(sessionIdx < 0) return res.status(400).json({ message: 'Идэвхтэй зогсоол байхгүй.' });
  db.sessions.splice(sessionIdx,1);
  const activeHist = db.history.find(h => h.userId === req.user.id && h.status === 'active');
  if(activeHist){
    activeHist.status = 'cancelled';
    activeHist.amount = '₮0';
    activeHist.duration = '—';
  }
  writeDb(db);
  res.json({ historyData: db.history.filter(h => h.userId === req.user.id) });
});

appRouter.post('/notifications/read-all', (req,res)=>{
  const db = readDb();
  const user = db.users.find(u => u.id === req.user.id);
  if(user) user.unreadCount = 0;
  writeDb(db);
  res.json({ ok: true });
});
