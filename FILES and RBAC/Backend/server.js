const express = require('express');
const session = require('express-session');
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const app = express();
app.use(express.json());
app.use(cookieParser());


app.use(cors({
  origin: 'http://localhost:3001', 
  credentials: true
}));


app.use(session({
  secret: 'password!',
  resave: false,
  saveUninitialized: false
}));

app.use(passport.initialize());
app.use(passport.session());


const users = [
  { id: 1, username: 'admin', password: 'password', role: 'admin' },
  { id: 2, username: 'student', password: 'password', role: 'student' }
];


passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser((id, done) => {
  const user = users.find(u => u.id === id);
  done(null, user);
});

passport.use(new LocalStrategy((username, password, done) => {
  const user = users.find(u => u.username === username);
  if (!user) return done(null, false, { message: 'Incorrect username.' });
  if (user.password !== password) return done(null, false, { message: 'Incorrect password.' });
  return done(null, user);
}));


app.post('/login', passport.authenticate('local'), (req, res) => {
  res.json({ message: 'Login successful', user: req.user });
});


function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ message: 'Unauthorized' });
}

function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (roles.includes(req.user.role)) return next();
    res.status(403).json({ message: 'Forbidden: Insufficient role' });
  };
}


const storage = multer.diskStorage({
  destination: './uploads',
  filename: (req, file, cb) => cb(null, file.originalname)
});
const upload = multer({ storage });


app.post('/api/upload',
  ensureAuthenticated,
  authorizeRoles('admin'),
  upload.single('file'),
  (req, res) => {
    res.json({ message: 'File uploaded successfully', filename: req.file.originalname });
  }
);


app.get('/api/uploads', ensureAuthenticated, authorizeRoles('admin', 'student'), (req, res) => {
  const filename = req.query.filename;
  const filepath = path.join(__dirname, 'uploads', filename);

  if (!fs.existsSync(filepath)) {
    return res.status(404).json({ message: 'File not found' });
  }

  res.download(filepath);
});


app.listen(3000, () => console.log('Server running on http://localhost:3000'));
