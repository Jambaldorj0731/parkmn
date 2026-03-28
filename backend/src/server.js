import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth.js';
import { appRouter } from './routes/app.js';

const app = express();

app.use(cors({ origin: ['http://127.0.0.1:5500','http://localhost:5500','http://localhost:8000','http://127.0.0.1:8000', null], credentials: false }));
app.use(express.json());

app.get('/health', (_req,res)=> res.json({ ok: true, service: 'parkgo-structured-backend' }));
app.use('/api/auth', authRouter);
app.use('/api', appRouter);

app.listen(3000, ()=> console.log('ParkGo structured backend running on http://localhost:3000'));
