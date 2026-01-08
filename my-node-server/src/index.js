const Koa = require('koa');
const app = new Koa();
const server = require('http').createServer(app.callback());
const WebSocket = require('ws');
const wss = new WebSocket.Server({ server });
const Router = require('koa-router');
const cors = require('koa-cors');
const bodyparser = require('koa-bodyparser');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs-extra');
const serve = require('koa-static');
const multer = require('@koa/multer');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
fs.ensureDirSync(uploadsDir);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `car-${req.params.id}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
});

// Serve uploaded photos (before bodyparser to avoid conflicts)
app.use(serve(uploadsDir));
app.use(cors());
// Bodyparser should not parse multipart/form-data (multer handles it)
app.use(bodyparser({
  multipart: false
}));

// Logging middleware
app.use(async (ctx, next) => {
  const start = new Date();
  await next();
  const ms = new Date() - start;
  console.log(`${ctx.method} ${ctx.url} ${ctx.response.status} - ${ms}ms`);
});

// Simulated delay middleware
app.use(async (ctx, next) => {
  await new Promise(resolve => setTimeout(resolve, 200));
  await next();
});

// Error handling middleware
app.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    ctx.response.body = { issue: [{ error: err.message || 'Unexpected error' }] };
    ctx.response.status = err.status || 500;
  }
});

// JWT Secret
const JWT_SECRET = 'your-secret-key-change-in-production';

// User class
class User {
  constructor({ id, username, password }) {
    this.id = id;
    this.username = username;
    this.password = password;
  }
}

// Car class
class Car {
  constructor({ id, brand, model, year, price, mileage, fuelType, transmission, color, date, sold, userId, version, synced, photoPath, location }) {
    this.id = id;
    this.brand = brand;
    this.model = model;
    this.year = year;
    this.price = price;
    this.mileage = mileage;
    this.fuelType = fuelType;
    this.transmission = transmission;
    this.color = color;
    this.date = date;
    this.sold = sold;
    this.userId = userId;
    this.version = version || 1;
    this.synced = synced !== undefined ? synced : true;
    this.photoPath = photoPath;
    this.location = location;
  }
}

// In-memory storage
const users = [];
const items = [];

// Create demo users with hashed passwords
const initUsers = async () => {
  const password1 = await bcrypt.hash('user1', 10);
  const password2 = await bcrypt.hash('user2', 10);
  
  users.push(new User({ id: '1', username: 'user1', password: password1 }));
  users.push(new User({ id: '2', username: 'user2', password: password2 }));
};

initUsers();

// Create demo cars for user1
items.push(new Car({ 
  id: '1', 
  brand: 'BMW', 
  model: 'X5', 
  year: 2020, 
  price: 45000, 
  mileage: 50000, 
  fuelType: 'Benzină', 
  transmission: 'Automată', 
  color: 'Negru', 
  date: new Date(Date.now()), 
  sold: false,
  userId: '1',
  version: 1
}));

items.push(new Car({ 
  id: '2', 
  brand: 'Audi', 
  model: 'A4', 
  year: 2019, 
  price: 35000, 
  mileage: 60000, 
  fuelType: 'Motorină', 
  transmission: 'Manuală', 
  color: 'Alb', 
  date: new Date(Date.now()), 
  sold: false,
  userId: '1',
  version: 1
}));

items.push(new Car({ 
  id: '3', 
  brand: 'Mercedes', 
  model: 'C-Class', 
  year: 2021, 
  price: 40000, 
  mileage: 30000, 
  fuelType: 'Hibrid', 
  transmission: 'Automată', 
  color: 'Gri', 
  date: new Date(Date.now()), 
  sold: false,
  userId: '1',
  version: 1
}));

items.push(new Car({ 
  id: '4', 
  brand: 'Tesla', 
  model: 'Model 3', 
  year: 2022, 
  price: 50000, 
  mileage: 10000, 
  fuelType: 'Electric', 
  transmission: 'Automată', 
  color: 'Roșu', 
  date: new Date(Date.now()), 
  sold: false,
  userId: '2',
  version: 1
}));

// Add more demo cars for pagination testing
for (let i = 5; i <= 25; i++) {
  items.push(new Car({
    id: `${i}`,
    brand: ['BMW', 'Audi', 'Mercedes', 'Tesla', 'Ford'][Math.floor(Math.random() * 5)],
    model: `Model ${i}`,
    year: 2018 + (i % 5),
    price: 20000 + (i * 1000),
    mileage: 10000 + (i * 5000),
    fuelType: ['Benzină', 'Motorină', 'Hibrid', 'Electric'][Math.floor(Math.random() * 4)],
    transmission: i % 2 === 0 ? 'Automată' : 'Manuală',
    color: ['Negru', 'Alb', 'Gri', 'Roșu', 'Albastru'][Math.floor(Math.random() * 5)],
    date: new Date(Date.now() - (i * 86400000)),
    sold: i % 7 === 0,
    userId: i % 2 === 0 ? '1' : '2',
    version: 1
  }));
}

let lastId = items.length;
const pageSize = 10;

// Store WebSocket connections with user info
const wsConnections = new Map();

// Broadcast to specific user
const broadcastToUser = (userId, data) => {
  wsConnections.forEach((connectionInfo, ws) => {
    if (connectionInfo.userId === userId && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  });
};

// JWT Authentication Middleware
const jwtMiddleware = async (ctx, next) => {
  const authHeader = ctx.request.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    ctx.throw(401, 'No token provided');
  }
  
  const token = authHeader.substring(7);
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    ctx.state.user = decoded;
    await next();
  } catch (err) {
    ctx.throw(401, 'Invalid token');
  }
};

const router = new Router();

// Authentication routes
router.post('/auth/login', async (ctx) => {
  const { username, password } = ctx.request.body;
  
  if (!username || !password) {
    ctx.response.body = { error: 'Username and password are required' };
    ctx.response.status = 400;
    return;
  }
  
  const user = users.find(u => u.username === username);
  
  if (!user) {
    ctx.response.body = { error: 'Invalid credentials' };
    ctx.response.status = 401;
    return;
  }
  
  const validPassword = await bcrypt.compare(password, user.password);
  
  if (!validPassword) {
    ctx.response.body = { error: 'Invalid credentials' };
    ctx.response.status = 401;
    return;
  }
  
  const token = jwt.sign(
    { userId: user.id, username: user.username },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
  
  ctx.response.body = { token, user: { id: user.id, username: user.username } };
  ctx.response.status = 200;
});

router.post('/auth/register', async (ctx) => {
  const { username, password } = ctx.request.body;
  
  if (!username || !password) {
    ctx.response.body = { error: 'Username and password are required' };
    ctx.response.status = 400;
    return;
  }
  
  const existingUser = users.find(u => u.username === username);
  
  if (existingUser) {
    ctx.response.body = { error: 'Username already exists' };
    ctx.response.status = 400;
    return;
  }
  
  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = new User({
    id: `${users.length + 1}`,
    username,
    password: hashedPassword
  });
  
  users.push(newUser);
  
  const token = jwt.sign(
    { userId: newUser.id, username: newUser.username },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
  
  ctx.response.body = { token, user: { id: newUser.id, username: newUser.username } };
  ctx.response.status = 201;
});

// Protected car routes
router.get('/car', jwtMiddleware, async (ctx) => {
  const userId = ctx.state.user.userId;
  const page = parseInt(ctx.query.page) || 0;
  const size = parseInt(ctx.query.size) || pageSize;
  const search = ctx.query.search || '';
  const filter = ctx.query.filter || '';
  
  // Get user's cars
  let userItems = items.filter(item => item.userId === userId);
  
  // Apply search
  if (search) {
    const searchLower = search.toLowerCase();
    userItems = userItems.filter(item => 
      item.brand.toLowerCase().includes(searchLower) ||
      item.model.toLowerCase().includes(searchLower) ||
      item.color.toLowerCase().includes(searchLower)
    );
  }
  
  // Apply filter
  if (filter) {
    if (filter === 'sold') {
      userItems = userItems.filter(item => item.sold);
    } else if (filter === 'available') {
      userItems = userItems.filter(item => !item.sold);
    } else {
      // Filter by fuel type
      userItems = userItems.filter(item => item.fuelType === filter);
    }
  }
  
  // Sort by date (newest first)
  userItems.sort((a, b) => new Date(b.date) - new Date(a.date));
  
  // Paginate
  const start = page * size;
  const end = start + size;
  const paginatedItems = userItems.slice(start, end);
  const hasMore = end < userItems.length;
  
  ctx.response.body = {
    items: paginatedItems,
    page,
    size,
    total: userItems.length,
    hasMore
  };
  ctx.response.status = 200;
});

router.get('/car/:id', jwtMiddleware, async (ctx) => {
  const userId = ctx.state.user.userId;
  const itemId = ctx.request.params.id;
  const item = items.find(item => itemId === item.id && item.userId === userId);
  
  if (item) {
    ctx.response.body = item;
    ctx.response.status = 200;
  } else {
    ctx.response.body = { message: `Car with id ${itemId} not found` };
    ctx.response.status = 404;
  }
});

const createItem = async (ctx) => {
  const userId = ctx.state.user.userId;
  const item = ctx.request.body;
  
  if (!item.brand || !item.model) {
    ctx.response.body = { message: 'Brand and model are required' };
    ctx.response.status = 400;
    return;
  }
  
  item.id = item.id || `${++lastId}`;
  item.userId = userId;
  item.date = new Date();
  item.year = item.year || 2020;
  item.price = item.price || 10000;
  item.mileage = item.mileage || 0;
  item.fuelType = item.fuelType || 'Benzină';
  item.transmission = item.transmission || 'Manuală';
  item.color = item.color || 'Alb';
  item.sold = item.sold || false;
  item.version = 1;
  item.synced = true;
  item.photoPath = item.photoPath || undefined;
  item.location = item.location || undefined;
  
  // Check if item already exists (for offline sync)
  const existingIndex = items.findIndex(i => i.id === item.id && i.userId === userId);
  if (existingIndex !== -1) {
    items[existingIndex] = new Car(item);
    ctx.response.body = items[existingIndex];
  } else {
    const newCar = new Car(item);
    items.push(newCar);
    ctx.response.body = newCar;
  }
  
  ctx.response.status = 201;
  const savedCar = items.find(i => i.id === item.id && i.userId === userId);
  broadcastToUser(userId, { event: 'created', payload: { car: savedCar } });
};

router.post('/car', jwtMiddleware, async (ctx) => {
  await createItem(ctx);
});

router.put('/car/:id', jwtMiddleware, async (ctx) => {
  const userId = ctx.state.user.userId;
  const id = ctx.params.id;
  const item = ctx.request.body;
  item.date = new Date();
  const itemId = item.id;
  
  if (itemId && id !== item.id) {
    ctx.response.body = { message: 'Param id and body id should be the same' };
    ctx.response.status = 400;
    return;
  }
  
  if (!itemId) {
    await createItem(ctx);
    return;
  }
  
  const index = items.findIndex(item => item.id === id && item.userId === userId);
  
  if (index === -1) {
    ctx.response.body = { issue: [{ error: `Item with id ${id} not found` }] };
    ctx.response.status = 404;
    return;
  }
  
  const itemVersion = parseInt(ctx.request.get('ETag')) || item.version;
  
  if (itemVersion && itemVersion < items[index].version) {
    ctx.response.body = { issue: [{ error: 'Version conflict' }] };
    ctx.response.status = 409;
    return;
  }
  
  item.version = items[index].version + 1;
  item.userId = userId;
  item.synced = true;
  // Preserve photoPath and location if not provided
  if (!item.photoPath && items[index].photoPath) {
    item.photoPath = items[index].photoPath;
  }
  if (!item.location && items[index].location) {
    item.location = items[index].location;
  }
  items[index] = new Car(item);
  
  ctx.response.body = items[index];
  ctx.response.status = 200;
  broadcastToUser(userId, { event: 'updated', payload: { car: items[index] } });
});

router.del('/car/:id', jwtMiddleware, async (ctx) => {
  const userId = ctx.state.user.userId;
  const id = ctx.params.id;
  const index = items.findIndex(item => id === item.id && item.userId === userId);
  
  if (index !== -1) {
    const item = items[index];
    items.splice(index, 1);
    broadcastToUser(userId, { event: 'deleted', payload: { car: item } });
  }
  
  ctx.response.status = 204;
});

// Photo upload endpoint
router.post('/car/:id/photo', jwtMiddleware, async (ctx, next) => {
  // Multer middleware
  await upload.single('photo')(ctx, next);
}, async (ctx) => {
  const userId = ctx.state.user.userId;
  const id = ctx.params.id;
  const item = items.find(item => id === item.id && item.userId === userId);
  
  if (!item) {
    ctx.response.body = { error: 'Car not found' };
    ctx.response.status = 404;
    return;
  }
  
  if (!ctx.file) {
    ctx.response.body = { error: 'No photo uploaded' };
    ctx.response.status = 400;
    return;
  }
  
  // Set photo path relative to uploads directory
  const photoPath = `/uploads/${ctx.file.filename}`;
  item.photoPath = photoPath;
  
  // Update item in array
  const index = items.findIndex(i => i.id === id && i.userId === userId);
  if (index !== -1) {
    items[index] = item;
  }
  
  ctx.response.body = { photoPath };
  ctx.response.status = 200;
  broadcastToUser(userId, { event: 'updated', payload: { car: item } });
});

app.use(router.routes());
app.use(router.allowedMethods());

// WebSocket connection handling
wss.on('connection', (ws) => {
  console.log('WebSocket client connected');
  
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      
      // Handle authentication
      if (data.type === 'auth' && data.token) {
        try {
          const decoded = jwt.verify(data.token, JWT_SECRET);
          wsConnections.set(ws, { userId: decoded.userId, username: decoded.username });
          ws.send(JSON.stringify({ type: 'auth', status: 'success' }));
          console.log(`WebSocket authenticated for user: ${decoded.username}`);
        } catch (err) {
          ws.send(JSON.stringify({ type: 'auth', status: 'failed', error: 'Invalid token' }));
          ws.close();
        }
      }
    } catch (err) {
      console.error('WebSocket message error:', err);
    }
  });
  
  ws.on('close', () => {
    wsConnections.delete(ws);
    console.log('WebSocket client disconnected');
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`WebSocket server is running on ws://localhost:${PORT}`);
  console.log('\nDemo users:');
  console.log('  Username: user1, Password: user1');
  console.log('  Username: user2, Password: user2');
});
