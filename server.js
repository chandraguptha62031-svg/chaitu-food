require('dotenv').config();
const path = require('path');
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const { connectDB } = require('./config/db');
const { seedDatabase } = require('./config/seed');
const User = require('./models/User');

const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const orderRoutes = require('./routes/orders');
const adminRoutes = require('./routes/admin');

const app = express();
const server = http.createServer(app);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true,
  },
});

app.set('io', io);

// Authenticate Socket.IO connections for private admin room vs public order tracking rooms
io.on('connection', async (socket) => {
  const token = socket.handshake.auth?.token;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('role name');
      if (user && user.role === 'admin') {
        socket.join('admin');
        socket.emit('admin:connected', { status: 'connected', admin: user.name });
      }
    } catch (err) {
      // Invalid token simply stays out of admin room
    }
  }

  socket.on('track:join', (orderCode) => {
    if (orderCode && typeof orderCode === 'string') {
      const normalized = orderCode.trim().toUpperCase();
      const code = normalized.startsWith('#') ? normalized : `#${normalized}`;
      socket.join(`order:${code}`);
    }
  });

  socket.on('track:leave', (orderCode) => {
    if (orderCode && typeof orderCode === 'string') {
      const normalized = orderCode.trim().toUpperCase();
      const code = normalized.startsWith('#') ? normalized : `#${normalized}`;
      socket.leave(`order:${code}`);
    }
  });
});

// Security & middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      return cb(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again shortly.' },
});

app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'CHAITU FOODS API', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api', publicRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  await connectDB();
  await seedDatabase();
  server.listen(PORT, () => {
    console.log(`CHAITU FOODS server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
