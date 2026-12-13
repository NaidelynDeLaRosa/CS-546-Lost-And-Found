import express from 'express';
import exphbs from 'express-handlebars';
import session from 'express-session';
import configRoutes from './routes/index.js';
import {
  logRequests,
  redirectIfLoggedIn,
  requireLogin
} from './middlewares.js';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/public', express.static('public'));

app.use(
  session({
    name: 'LostAndFoundSession',
    secret: 'cs546 lost and found secret',
    resave: false,
    saveUninitialized: false
  })
);

app.use((req, res, next) => {
  res.locals.currentUser = req.session.user;
  next();
});

app.engine('handlebars', exphbs.engine({ defaultLayout: 'main' }));
app.set('view engine', 'handlebars');

app.use(logRequests);
app.use('/login', redirectIfLoggedIn);
app.use('/register', redirectIfLoggedIn);
app.use('/profile', requireLogin);
app.use('/logout', requireLogin);

configRoutes(app);

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});