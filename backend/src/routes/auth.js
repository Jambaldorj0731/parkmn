import express from 'express';
import { findUserByEmail, readDb, writeDb, nextId } from '../lib/store.js';

export const authRouter = express.Router();

authRouter.post('/login', (req,res)=>{
  const { email, password } = req.body || {};
  const user = findUserByEmail(email);
  if(!user || user.password !== password){
    return res.status(401).json({ message: 'Имэйл эсвэл нууц үг буруу байна.' });
  }
  res.json({
    token: 'demo|' + user.email,
    user: { name: user.name, email: user.email }
  });
});

authRouter.post('/signup', (req,res)=>{
  const { name, email, phone, password } = req.body || {};
  if(!name || !email || !phone || !password){
    return res.status(400).json({ message: 'Бүх талбарыг бөглөнө үү.' });
  }
  if(findUserByEmail(email)){
    return res.status(409).json({ message: 'Энэ имэйл бүртгэлтэй байна.' });
  }
  const db = readDb();
  const userId = nextId(db.users);
  db.users.push({
    id: userId, name, email, phone, password, badge: '⭐ Premium гишүүн',
    isDark: true, mapLayer: 'std', unreadCount: 3, selectedPayMethod: 1, selectedTopupAmount: 5000, selectedTopupMethod: 1
  });
  db.wallets.push({ userId, balance: 10000 });
  db.vehicles.push({ id: nextId(db.vehicles), userId, plate: '0000 АА', name: 'Шинэ машин', isDefault: true });
  writeDb(db);
  res.status(201).json({
    token: 'demo|' + email,
    user: { name, email }
  });
});

authRouter.post('/forgot-password', (req,res)=>{
  const { email } = req.body || {};
  if(!email) return res.status(400).json({ message: 'Имэйл шаардлагатай.' });
  res.json({ message: `${email} рүү reset хүсэлт илгээгдсэн гэж үзлээ.` });
});
